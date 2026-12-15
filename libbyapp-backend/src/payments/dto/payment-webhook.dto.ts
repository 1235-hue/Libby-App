import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

export enum WebhookStatus {
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
  CANCELLED = 'CANCELLED',
}

export class PaymentWebhookDto {
  @IsString()
  @Length(1, 50)
  provider!: string;

  @IsString()
  @Length(1, 255)
  providerPaymentRef!: string;

  @IsEnum(WebhookStatus)
  status!: WebhookStatus;

  @IsInt()
  @Min(0)
  @Max(2_147_483_647)
  amountMinor!: number;

  @IsString()
  @Length(3, 3)
  currency!: string;

  @IsUUID()
  userId!: string;

  @IsOptional()
  @IsUUID()
  publicationId?: string;

  @IsString()
  @Length(64, 64)
  @Matches(/^[a-f0-9]{64}$/i)
  signature!: string;
}
