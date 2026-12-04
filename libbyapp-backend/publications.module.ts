import { Module } from '@nestjs/common';
import { PublicationsController } from './src/publications/publications.controller';
import { PublicationsService } from './src/publications/publications.service';

@Module({ controllers: [PublicationsController], providers: [PublicationsService] })
export class PublicationsModule {}
