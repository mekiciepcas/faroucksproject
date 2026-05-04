import { Module } from '@nestjs/common';

import { ConnectionsController } from './connections.controller';
import { ConnectionsService } from './connections.service';
import { FeedController } from './feed.controller';
import { FeedService } from './feed.service';
import { MessagingController } from './messaging.controller';
import { MessagingService } from './messaging.service';
import { WorkExperienceService } from './work-experience.service';

@Module({
  controllers: [ConnectionsController, MessagingController, FeedController],
  providers: [ConnectionsService, MessagingService, FeedService, WorkExperienceService],
  exports: [ConnectionsService, MessagingService, FeedService, WorkExperienceService],
})
export class NetworkModule {}
