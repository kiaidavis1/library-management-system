import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BookingsService.create', () => {
  let service: BookingsService;

  // A fake Prisma: no database is touched in a unit test.
  const prisma = {
    space: { findUnique: jest.fn() },
    booking: { findFirst: jest.fn(), create: jest.fn() },
  };

  const base = {
    spaceId: 1,
    date: '2099-06-01',
    startTime: '09:00',
    endTime: '10:00',
  };

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BookingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(BookingsService);

    prisma.space.findUnique.mockResolvedValue({
      id: 1,
      name: 'Room A',
      capacity: 4,
    });
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockImplementation(
      async ({ data }: { data: object }) => ({ id: 1, ...data }),
    );
  });

  describe('time and conflict rules', () => {
    it('rejects an end time that is not after the start time', async () => {
      await expect(
        service.create(1, { ...base, startTime: '10:00', endTime: '09:00' }),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.space.findUnique).not.toHaveBeenCalled();
    });

    it('rejects a space that does not exist', async () => {
      prisma.space.findUnique.mockResolvedValue(null);
      await expect(service.create(1, base)).rejects.toThrow(NotFoundException);
    });

    it('rejects an overlapping booking with a 409', async () => {
      prisma.booking.findFirst.mockResolvedValue({ id: 9 });
      await expect(service.create(1, base)).rejects.toThrow(ConflictException);
      expect(prisma.booking.create).not.toHaveBeenCalled();
    });

    it('checks overlap as: existing starts before new ends AND ends after new starts', async () => {
      await service.create(1, base);
      expect(prisma.booking.findFirst).toHaveBeenCalledWith({
        where: {
          spaceId: 1,
          date: '2099-06-01',
          status: 'CONFIRMED',
          startTime: { lt: '10:00' },
          endTime: { gt: '09:00' },
        },
      });
    });

    it('saves a normal booking without circle fields', async () => {
      await service.create(1, base);
      const data = prisma.booking.create.mock.calls[0][0].data;
      expect(data.userId).toBe(1);
      expect(data.isOpen).toBeUndefined();
      expect(data.members).toBeUndefined();
    });
  });

  describe('study circle rules', () => {
    const circle = { ...base, isOpen: true, topic: 'Calculus', maxMembers: 3 };

    it('requires a topic', async () => {
      await expect(
        service.create(1, { ...circle, topic: '   ' }),
      ).rejects.toThrow('needs a topic');
    });

    it('requires a group size', async () => {
      await expect(
        service.create(1, { ...circle, maxMembers: undefined }),
      ).rejects.toThrow('needs a group size');
    });

    it('rejects a group larger than the room capacity', async () => {
      await expect(
        service.create(1, { ...circle, maxMembers: 5 }),
      ).rejects.toThrow('seats only 4');
    });

    it('opens the circle and adds the host as the first member', async () => {
      await service.create(7, { ...circle, topic: '  Calculus  ' });
      const data = prisma.booking.create.mock.calls[0][0].data;
      expect(data.isOpen).toBe(true);
      expect(data.topic).toBe('Calculus');
      expect(data.maxMembers).toBe(3);
      expect(data.members).toEqual({ create: { userId: 7 } });
    });
  });
});