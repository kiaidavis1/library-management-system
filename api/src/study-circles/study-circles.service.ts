import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class StudyCirclesService {
  constructor(private prisma: PrismaService) {}

  // Today as "YYYY-MM-DD". Dates are plain text, so this compares correctly.
  private today() {
    return new Date().toISOString().slice(0, 10);
  }

  // Upcoming open circles, with seats left and whether I have joined.
  async findOpen(userId: number) {
    const circles = await this.prisma.booking.findMany({
      where: {
        isOpen: true,
        status: 'CONFIRMED',
        date: { gte: this.today() },
      },
      include: {
        space: true,
        user: { select: { name: true } },
        members: { select: { userId: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });

    return circles.map((c) => ({
      id: c.id,
      topic: c.topic,
      date: c.date,
      startTime: c.startTime,
      endTime: c.endTime,
      space: c.space.name,
      host: c.user.name,
      maxMembers: c.maxMembers,
      memberCount: c.members.length,
      seatsLeft: (c.maxMembers ?? 0) - c.members.length,
      joined: c.members.some((m) => m.userId === userId),
      isHost: c.userId === userId,
    }));
  }

  async join(userId: number, bookingId: number) {
    try {
      // Serializable means two people grabbing the last seat at the same
      // moment cannot both succeed: one of them is told to retry.
      return await this.prisma.$transaction(
        async (tx) => {
          const booking = await tx.booking.findUnique({
            where: { id: bookingId },
            include: { members: { select: { userId: true } } },
          });

          if (!booking || !booking.isOpen) {
            throw new NotFoundException('Study circle not found');
          }
          if (booking.status !== 'CONFIRMED') {
            throw new BadRequestException('This booking was cancelled');
          }
          if (booking.date < this.today()) {
            throw new BadRequestException('This session has already happened');
          }
          if (booking.members.some((m) => m.userId === userId)) {
            throw new ConflictException('You already joined this circle');
          }
          const max = booking.maxMembers ?? 0;
          if (booking.members.length >= max) {
            throw new ConflictException('This circle is full');
          }

          await tx.circleMember.create({ data: { bookingId, userId } });
          return { joined: true, seatsLeft: max - booking.members.length - 1 };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (e) {
      if (
        e instanceof Prisma.PrismaClientKnownRequestError &&
        (e.code === 'P2034' || e.code === 'P2002')
      ) {
        throw new ConflictException('Could not join right now, please try again');
      }
      throw e;
    }
  }

  async leave(userId: number, bookingId: number) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
    });
    if (!booking || !booking.isOpen) {
      throw new NotFoundException('Study circle not found');
    }
    if (booking.userId === userId) {
      throw new BadRequestException('The host cannot leave their own circle');
    }

    const member = await this.prisma.circleMember.findUnique({
      where: { bookingId_userId: { bookingId, userId } },
    });
    if (!member) throw new NotFoundException('You have not joined this circle');

    await this.prisma.circleMember.delete({ where: { id: member.id } });
    return { joined: false };
  }
}