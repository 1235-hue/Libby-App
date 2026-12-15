import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { UserStatus } from '../common/enums';
import { PrismaService } from '../database/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user
      .select('id', 'username', 'email', 'createdAt')
      .include('profile')
      .include('preferences')
      .first({ id: userId });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, input: UpdateProfileDto) {
    if (Object.keys(input).length === 0) {
      throw new UnprocessableEntityException('At least one profile field is required');
    }
    const existing = await this.prisma.userProfile
      .where({ userId })
      .first();
    if (existing) {
      return this.prisma.userProfile.where({ userId }).update(input);
    }
    return this.prisma.userProfile.create({
      userId,
      displayName: input.displayName ?? 'Reader',
      ...input,
    });
  }

  async follow(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new UnprocessableEntityException('You cannot follow yourself');
    }
    const target = await this.prisma.user
      .where({ id: followingId, status: UserStatus.ACTIVE })
      .select('id')
      .first();
    if (!target) throw new NotFoundException('Reader not found');
    const existing = await this.prisma.userFollow
      .where({ followerId, followingId })
      .first();
    if (existing) return existing;
    return this.prisma.userFollow.create({ followerId, followingId });
  }

  async unfollow(followerId: string, followingId: string): Promise<{ success: true }> {
    await this.prisma.userFollow
      .where({ followerId, followingId })
      .deleteAll();
    return { success: true };
  }

  async deleteMe(userId: string): Promise<{ success: true }> {
    await this.prisma.$transaction([
      this.prisma.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: { status: UserStatus.DELETED },
      }),
    ]);
    return { success: true };
  }
}
