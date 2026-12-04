import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { UserStatus } from '../database/prisma-client';
import { PrismaService } from '../database/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        email: true,
        createdAt: true,
        profile: true,
        preferences: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, input: UpdateProfileDto) {
    if (Object.keys(input).length === 0) {
      throw new UnprocessableEntityException('At least one profile field is required');
    }
    return this.prisma.userProfile.upsert({
      where: { userId },
      create: { userId, displayName: input.displayName ?? 'Reader', ...input },
      update: input,
    });
  }

  async follow(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new UnprocessableEntityException('You cannot follow yourself');
    }
    const target = await this.prisma.user.findFirst({
      where: { id: followingId, status: UserStatus.ACTIVE },
      select: { id: true },
    });
    if (!target) throw new NotFoundException('Reader not found');
    return this.prisma.userFollow.upsert({
      where: { followerId_followingId: { followerId, followingId } },
      create: { followerId, followingId },
      update: {},
    });
  }

  async unfollow(followerId: string, followingId: string): Promise<{ success: true }> {
    await this.prisma.userFollow.deleteMany({ where: { followerId, followingId } });
    return { success: true };
  }
}
