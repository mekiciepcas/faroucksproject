import { Module } from '@nestjs/common';

import { ContactRequestController } from './contact-request.controller';
import { ContactRequestService } from './contact-request.service';
import { DirectoryController } from './directory.controller';
import { DirectoryService } from './directory.service';

@Module({
  controllers: [DirectoryController, ContactRequestController],
  providers: [DirectoryService, ContactRequestService],
})
export class DirectoryModule {}
