import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

export type AuthEmailTemplate = 'VERIFY_EMAIL' | 'RESET_PASSWORD';

@Injectable()
export class EmailService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailService.name);
  private worker?: NodeJS.Timeout;
  private processing = false;
  private lastCleanupAt = 0;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  onModuleInit() {
    if (!this.isDeliveryEnabled()) return;
    this.worker = setInterval(() => {
      void this.processPending();
    }, 2_000);
    this.worker.unref();
  }

  onModuleDestroy() {
    if (this.worker) clearInterval(this.worker);
  }

  isDeliveryEnabled(): boolean {
    return this.config.get<string>('EMAIL_PROVIDER') === 'resend';
  }

  enqueue(
    transaction: Prisma.TransactionClient,
    input: {
      userId: string;
      recipient: string;
      template: AuthEmailTemplate;
      token: string;
    },
  ) {
    return transaction.emailOutbox.create({
      data: {
        userId: input.userId,
        recipient: input.recipient,
        template: input.template,
        tokenCiphertext: this.encrypt(input.token),
      },
    });
  }

  async processPending(): Promise<void> {
    if (this.processing) return;
    this.processing = true;
    try {
      if (Date.now() - this.lastCleanupAt >= 24 * 60 * 60 * 1000) {
        const now = new Date();
        const retention = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        await Promise.all([
          this.prisma.emailOutbox.deleteMany({
            where: {
              OR: [{ sentAt: { lt: retention } }, { failedAt: { lt: retention } }],
            },
          }),
          this.prisma.emailVerificationToken.deleteMany({
            where: {
              OR: [{ expiresAt: { lt: now } }, { usedAt: { lt: retention } }],
            },
          }),
          this.prisma.passwordResetToken.deleteMany({
            where: {
              OR: [{ expiresAt: { lt: now } }, { usedAt: { lt: retention } }],
            },
          }),
        ]);
        this.lastCleanupAt = Date.now();
      }
      for (let count = 0; count < 10; count += 1) {
        const now = new Date();
        const staleLock = new Date(now.getTime() - 5 * 60_000);
        const message = await this.prisma.emailOutbox.findFirst({
          where: {
            sentAt: null,
            failedAt: null,
            availableAt: { lte: now },
            OR: [{ lockedAt: null }, { lockedAt: { lt: staleLock } }],
          },
          orderBy: { createdAt: 'asc' },
        });
        if (!message) return;

        const claimed = await this.prisma.emailOutbox.updateMany({
          where: {
            id: message.id,
            attempts: message.attempts,
            sentAt: null,
            failedAt: null,
            availableAt: { lte: now },
            lockedAt: message.lockedAt,
          },
          data: { attempts: { increment: 1 }, lockedAt: now },
        });
        if (claimed.count !== 1) continue;

        try {
          await this.deliver(message.id, message.recipient, message.template, this.decrypt(message.tokenCiphertext));
          await this.prisma.emailOutbox.update({
            where: { id: message.id },
            data: { sentAt: new Date(), tokenCiphertext: '', lockedAt: null },
          });
        } catch (error: unknown) {
          const attempts = message.attempts + 1;
          const failed = attempts >= 5;
          const retryDelay = Math.min(60_000 * 2 ** (attempts - 1), 3_600_000);
          await this.prisma.emailOutbox.update({
            where: { id: message.id },
            data: {
              availableAt: failed
                ? now
                : new Date(now.getTime() + retryDelay),
              failedAt: failed ? now : null,
              tokenCiphertext: failed ? '' : message.tokenCiphertext,
              lockedAt: null,
            },
          });
          this.logger.error(
            `Email delivery ${failed ? 'abandoned' : 'retry scheduled'} for outbox ${message.id} (${message.template}); error type: ${error instanceof Error ? error.name : 'unknown'}`,
          );
        }
      }
    } catch (error: unknown) {
      this.logger.error(
        `Email outbox processing failed; error type: ${error instanceof Error ? error.name : 'unknown'}`,
      );
    } finally {
      this.processing = false;
    }
  }

  private async deliver(
    id: string,
    recipient: string,
    template: string,
    token: string,
  ): Promise<void> {
    if (template !== 'VERIFY_EMAIL' && template !== 'RESET_PASSWORD') {
      throw new Error('Unsupported auth email template');
    }
    const isVerification = template === 'VERIFY_EMAIL';
    const route = isVerification ? '/verify-email' : '/reset-password';
    const mobileRoute = isVerification ? 'verify' : 'reset-password';
    const webUrl = new URL(route, this.config.getOrThrow<string>('FRONTEND_URL'));
    webUrl.hash = new URLSearchParams({ token }).toString();
    const mobileUrl = `libbyapp://${mobileRoute}?token=${encodeURIComponent(token)}`;
    const action = isVerification ? 'Verify email address' : 'Reset password';
    const subject = isVerification
      ? 'Verify your LibbyApp email'
      : 'Reset your LibbyApp password';
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.config.getOrThrow<string>('EMAIL_API_KEY')}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': `libbyapp-auth-${id}`,
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: this.config.getOrThrow<string>('EMAIL_FROM'),
        to: [recipient],
        subject,
        html: `<p>${action} using the secure link below. The link can only be used once and expires shortly.</p><p><a href="${webUrl.toString()}">${action}</a></p><p>If you use the mobile app, <a href="${mobileUrl}">open this link in LibbyApp</a>.</p><p>If you did not request this, you can ignore this message.</p>`,
        text: `${action}: ${webUrl.toString()}\n\nMobile app: ${mobileUrl}\n\nIf you did not request this, ignore this message.`,
      }),
    });
    await response.body?.cancel();
    if (!response.ok) {
      throw new Error(`Email provider returned HTTP ${response.status}`);
    }
  }

  private encrypt(token: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv(
      'aes-256-gcm',
      Buffer.from(this.config.getOrThrow<string>('EMAIL_ENCRYPTION_KEY'), 'hex'),
      iv,
    );
    const encrypted = Buffer.concat([cipher.update(token, 'utf8'), cipher.final()]);
    return [
      iv.toString('base64url'),
      cipher.getAuthTag().toString('base64url'),
      encrypted.toString('base64url'),
    ].join('.');
  }

  private decrypt(value: string): string {
    const [ivValue, tagValue, encryptedValue] = value.split('.');
    if (!ivValue || !tagValue || !encryptedValue) {
      throw new Error('Invalid encrypted email payload');
    }
    const decipher = createDecipheriv(
      'aes-256-gcm',
      Buffer.from(this.config.getOrThrow<string>('EMAIL_ENCRYPTION_KEY'), 'hex'),
      Buffer.from(ivValue, 'base64url'),
    );
    decipher.setAuthTag(Buffer.from(tagValue, 'base64url'));
    return Buffer.concat([
      decipher.update(Buffer.from(encryptedValue, 'base64url')),
      decipher.final(),
    ]).toString('utf8');
  }
}
