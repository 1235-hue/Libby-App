import { Module } from '@nestjs/common';
import { PublicationsController } from './publications/publications.controller';
import { PublicationsService } from './publications/publications.service';

@Module({ controllers: [PublicationsController], providers: [PublicationsService] })
export class PublicationsModule {}
