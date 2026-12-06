import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  // Lists the rooms, for the booking form's dropdown.
  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { id: 'asc' } });
  }

  async create(userId: number, dto: CreateBookingDto) {
    // "09:00" and "10:00" compare correctly as text, so this works.
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException('End time must be after the start time');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    // THE CONFLICT CHECK. Two bookings overlap when the existing one
    // starts BEFORE the new one ends AND ends AFTER the new one starts.
    // Back-to-back bookings (ends 10:00, next starts 10:00) don't overlap.
    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date: dto.date,
        status: 'CONFIRMED', // cancelled bookings free the room up
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });
    if (conflict) {
      // 409 = the request is fine, but it clashes with existing data.
      throw new ConflictException('This space is already booked for that time');
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
      },
      include: { space: true },
    });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  findAll() {
    return this.prisma.booking.findMany({
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  // Librarians cancel a booking, which also frees the time slot.
  async cancel(id: number) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException(`Booking ${id} not found`);
    return this.prisma.booking.update({
      where: { id },
      data: { status: 'CANCELLED' },
    });
  }
}