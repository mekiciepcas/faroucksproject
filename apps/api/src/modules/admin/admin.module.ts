import { Module } from '@nestjs/common';

import { NewsModule } from '../news/news.module';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';

@Module({
  imports: [NewsModule],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
