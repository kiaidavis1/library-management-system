import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

// No prefix here, because each route below writes its full path.
@Controller()
export class BorrowRequestsController {
  constructor(private readonly service: BorrowRequestsService) {}

  // Any logged-in user. req.user was filled in by JwtStrategy from the token.
  @Post('borrow-requests')
  @UseGuards(JwtAuthGuard)
  create(
    @Req() req: { user: { userId: number } },
    @Body() dto: CreateBorrowRequestDto,
  ) {
    return this.service.create(req.user.userId, dto);
  }

  @Get('borrow-requests/mine')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: { user: { userId: number } }) {
    return this.service.findMine(req.user.userId);
  }

  // Librarians only: the token check runs first, then the role check.
  @Get('admin/borrow-requests')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN')
  findAll() {
    return this.service.findAll();
  }

  @Patch('admin/borrow-requests/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('LIBRARIAN')
  updateStatus(
    @Param('id', ParseIntPipe) id: number, // turns "5" from the URL into the number 5
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.service.updateStatus(id, dto);
  }
}