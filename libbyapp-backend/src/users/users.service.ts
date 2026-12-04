import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.orm.public.User
      .select('id', 'username', 'email', 'createdAt')
      .include('profile')
      .include('preferences')
      .first({ id: userId });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async updateProfile(userId: string, input: UpdateProfileDto) {
    if (Object.keys(input).length === 0) {
      throw new UnprocessableEntityException(
        'At least one profile field is required',
      );
    }
    return this.prisma.orm.public.UserProfile.where({ userId }).upsert({
      create: { userId, displayName: input.displayName ?? 'Reader', ...input },
      update: input,
    });
  }

  async follow(followerId: string, followingId: string) {
    if (followerId === followingId) {
      throw new UnprocessableEntityException('You cannot follow yourself');
    }
    const target = await this.prisma.orm.public.User
      .where({ id: followingId, status: 'ACTIVE' })
      .select('id')
      .first();
    if (!target) throw new NotFoundException('Reader not found');
    return this.prisma.orm.public.UserFollow.where({ followerId, followingId }).upsert({
      create: { followerId, followingId },
      update: {},
    });
  }

  async unfollow(
    followerId: string,
    followingId: string,
  ): Promise<{ success: true }> {
    await this.prisma.orm.public.UserFollow
      .where({ followerId, followingId })
      .deleteAll();
    return { success: true };
  }
}
