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
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException('End time must be after the start time');
    }

    const space = await this.prisma.space.findUnique({
      where: { id: dto.spaceId },
    });
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    // Study circle rules, enforced on the server.
    if (dto.isOpen) {
      if (!dto.topic?.trim()) {
        throw new BadRequestException('A study circle needs a topic');
      }
      if (!dto.maxMembers) {
        throw new BadRequestException('A study circle needs a group size');
      }
      if (dto.maxMembers > space.capacity) {
        throw new BadRequestException(
          `${space.name} seats only ${space.capacity}, so the group size cannot be larger`,
        );
      }
    }

    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date: dto.date,
        status: 'CONFIRMED',
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });
    if (conflict) {
      throw new ConflictException('This space is already booked for that time');
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
        // For an open circle, also save the host as the first member.
        ...(dto.isOpen && {
          isOpen: true,
          topic: dto.topic!.trim(),
          maxMembers: dto.maxMembers,
          members: { create: { userId } },
        }),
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