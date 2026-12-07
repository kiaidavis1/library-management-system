import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { StudyCirclesService } from './study-circles.service';
import { PrismaService } from '../prisma/prisma.service';

describe('StudyCirclesService', () => {
  let service: StudyCirclesService;

  const prisma = {
    booking: { findUnique: jest.fn(), findMany: jest.fn() },
    circleMember: { create: jest.fn(), findUnique: jest.fn(), delete: jest.fn() },
    $transaction: jest.fn(),
  };

  // A circle with 1 of 2 seats taken (the host, user 1).
  const circle = (over: object = {}) => ({
    id: 5,
    isOpen: true,
    status: 'CONFIRMED',
    date: '2099-06-01',
    userId: 1,
    maxMembers: 2,
    members: [{ userId: 1 }],
    ...over,
  });

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        StudyCirclesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(StudyCirclesService);

    // Run the transaction callback against the same fake client.
    prisma.$transaction.mockImplementation((cb: (tx: unknown) => unknown) =>
      cb(prisma),
    );
  });

  describe('join', () => {
    it('lets a user take a free seat', async () => {
      prisma.booking.findUnique.mockResolvedValue(circle());
      const result = await service.join(2, 5);
      expect(prisma.circleMember.create).toHaveBeenCalledWith({
        data: { bookingId: 5, userId: 2 },
      });
      expect(result).toEqual({ joined: true, seatsLeft: 0 });
    });

    it('rejects joining a full circle', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        circle({ members: [{ userId: 1 }, { userId: 3 }] }),
      );
      await expect(service.join(2, 5)).rejects.toThrow('This circle is full');
      expect(prisma.circleMember.create).not.toHaveBeenCalled();
    });

    it('rejects joining twice', async () => {
      prisma.booking.findUnique.mockResolvedValue(
        circle({ members: [{ userId: 1 }, { userId: 2 }], maxMembers: 4 }),
      );
      await expect(service.join(2, 5)).rejects.toThrow('already joined');
    });

    it('rejects joining a cancelled booking', async () => {
      prisma.booking.findUnique.mockResolvedValue(circle({ status: 'CANCELLED' }));
      await expect(service.join(2, 5)).rejects.toThrow(BadRequestException);
    });

    it('rejects joining a session in the past', async () => {
      prisma.booking.findUnique.mockResolvedValue(circle({ date: '2000-01-01' }));
      await expect(service.join(2, 5)).rejects.toThrow('already happened');
    });

    it('rejects a booking that is not an open circle', async () => {
      prisma.booking.findUnique.mockResolvedValue(circle({ isOpen: false }));
      await expect(service.join(2, 5)).rejects.toThrow(NotFoundException);
    });

    it('rejects a booking that does not exist', async () => {
      prisma.booking.findUnique.mockResolvedValue(null);
      await expect(service.join(2, 5)).rejects.toThrow(NotFoundException);
    });

    it('turns a serialization clash (two people, last seat) into a retry message', async () => {
      prisma.$transaction.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('clash', {
          code: 'P2034',
          clientVersion: 'test',
        }),
      );
      await expect(service.join(2, 5)).rejects.toThrow(ConflictException);
    });
  });

  describe('leave', () => {
    it('does not let the host leave their own circle', async () => {
      prisma.booking.findUnique.mockResolvedValue(circle());
      await expect(service.leave(1, 5)).rejects.toThrow(BadRequestException);
    });

    it('rejects leaving a circle you never joined', async () => {
      prisma.booking.findUnique.mockResolvedValue(circle());
      prisma.circleMember.findUnique.mockResolvedValue(null);
      await expect(service.leave(2, 5)).rejects.toThrow(NotFoundException);
    });

    it('removes the membership', async () => {
      prisma.booking.findUnique.mockResolvedValue(circle());
      prisma.circleMember.findUnique.mockResolvedValue({ id: 11 });
      await expect(service.leave(2, 5)).resolves.toEqual({ joined: false });
      expect(prisma.circleMember.delete).toHaveBeenCalledWith({ where: { id: 11 } });
    });
  });

  describe('findOpen', () => {
    it('reports seats left and whether the user has joined', async () => {
      prisma.booking.findMany.mockResolvedValue([
        {
          ...circle({ members: [{ userId: 1 }, { userId: 2 }], maxMembers: 3 }),
          topic: 'Calculus',
          startTime: '09:00',
          endTime: '10:00',
          space: { name: 'Room A' },
          user: { name: 'Host' },
        },
      ]);
      const [item] = await service.findOpen(2);
      expect(item.seatsLeft).toBe(1);
      expect(item.memberCount).toBe(2);
      expect(item.joined).toBe(true);
      expect(item.isHost).toBe(false);
    });
  });
});