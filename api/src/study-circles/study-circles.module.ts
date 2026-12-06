import { Module } from '@nestjs/common';
import { StudyCirclesController } from './study-circles.controller';
import { StudyCirclesService } from './study-circles.service';

@Module({
  controllers: [StudyCirclesController],
  providers: [StudyCirclesService],
})
export class StudyCirclesModule {}