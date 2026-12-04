import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { AuthorsModule } from './authors/authors.module';
import { appConfig } from './common/app-config';
import { CategoriesModule } from './categories/categories.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { LibraryModule } from './library/library.module';
import { PlaylistsModule } from './playlists/playlists.module';
import { PublicationsModule } from './publications.module';
import { ReadingProgressModule } from './reading-progress/reading-progress.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [appConfig],
    }),
    DatabaseModule,
    HealthModule,
    AuthModule,
    UsersModule,
    AuthorsModule,
    PublicationsModule,
    CategoriesModule,
    PlaylistsModule,
    LibraryModule,
    ReadingProgressModule,
  ],
})
export class AppModule {}
