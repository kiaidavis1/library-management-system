import {
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { StudyCirclesService } from './study-circles.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

type AuthedRequest = { user: { userId: number } };

// Every route here needs a login. The guard covers the whole controller.
@Controller('study-circles')
@UseGuards(JwtAuthGuard)
export class StudyCirclesController {
  constructor(private readonly service: StudyCirclesService) {}

  @Get()
  findOpen(@Req() req: AuthedRequest) {
    return this.service.findOpen(req.user.userId);
  }

  @Post(':id/join')
  join(@Req() req: AuthedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.service.join(req.user.userId, id);
  }

  @Delete(':id/join')
  leave(@Req() req: AuthedRequest, @Param('id', ParseIntPipe) id: number) {
    return this.service.leave(req.user.userId, id);
  }
}