import { Test } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { BorrowRequestsService } from './borrow-requests.service';
import { PrismaService } from '../prisma/prisma.service';

describe('BorrowRequestsService', () => {
  let service: BorrowRequestsService;

  const prisma = {
    book: { findUnique: jest.fn(), update: jest.fn() },
    borrowRequest: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const request = (status: string, over: object = {}) => ({
    id: 1,
    bookId: 3,
    status,
    dueDate: null,
    ...over,
  });

  beforeEach(async () => {
    jest.resetAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        BorrowRequestsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get(BorrowRequestsService);

    prisma.$transaction.mockImplementation((ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
    prisma.borrowRequest.update.mockResolvedValue({ id: 1 });
    prisma.book.update.mockResolvedValue({});
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('create', () => {
    it('rejects a book that does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.create(1, { bookId: 3 })).rejects.toThrow(NotFoundException);
    });

    it('rejects a second active request for the same book', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 3, title: 'Dune', author: 'FH' });
      prisma.borrowRequest.findFirst.mockResolvedValue({ id: 2 });
      await expect(service.create(1, { bookId: 3 })).rejects.toThrow(ConflictException);
    });

    it('copies the title and author into the request', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 3, title: 'Dune', author: 'FH' });
      prisma.borrowRequest.findFirst.mockResolvedValue(null);
      await service.create(1, { bookId: 3 });
      expect(prisma.borrowRequest.create).toHaveBeenCalledWith({
        data: { userId: 1, bookId: 3, bookTitle: 'Dune', bookAuthor: 'FH' },
      });
    });
  });

  describe('status transitions', () => {
    it('rejects an unknown request', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(null);
      await expect(service.updateStatus(1, { status: 'APPROVED' })).rejects.toThrow(
        NotFoundException,
      );
    });

    it.each([
      ['RETURNED', 'BORROWED'],
      ['CANCELLED', 'RETURNED'],
      ['REQUESTED', 'RETURNED'],
      ['REQUESTED', 'BORROWED'],
      ['BORROWED', 'APPROVED'],
    ])('rejects %s -> %s', async (from, to) => {
      prisma.borrowRequest.findUnique.mockResolvedValue(request(from));
      await expect(
        service.updateStatus(1, { status: to as never }),
      ).rejects.toThrow(BadRequestException);
    });

    it('allows REQUESTED -> APPROVED', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(request('REQUESTED'));
      await service.updateStatus(1, { status: 'APPROVED' });
      expect(prisma.borrowRequest.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { status: 'APPROVED' },
      });
    });
  });

  describe('BORROWED', () => {
    it('fails when no copies are available', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(request('APPROVED'));
      prisma.book.findUnique.mockResolvedValue({ availableCopies: 0 });
      await expect(service.updateStatus(1, { status: 'BORROWED' })).rejects.toThrow(
        ConflictException,
      );
      expect(prisma.$transaction).not.toHaveBeenCalled();
    });

    it('sets a due date 14 days away and takes one copy off the shelf', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(request('APPROVED'));
      prisma.book.findUnique.mockResolvedValue({ availableCopies: 2 });
      jest.useFakeTimers().setSystemTime(new Date('2026-01-13T00:00:00Z'));

      await service.updateStatus(1, { status: 'BORROWED' });

      expect(prisma.borrowRequest.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { status: 'BORROWED', dueDate: new Date('2026-01-27T00:00:00Z') },
      });
      expect(prisma.book.update).toHaveBeenCalledWith({
        where: { id: 3 },
        data: { availableCopies: { decrement: 1 } },
      });
    });
  });

  describe('RETURNED', () => {
    it('charges 10 per late day, calculated on the server', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(
        request('BORROWED', { dueDate: new Date('2026-01-10T00:00:00Z') }),
      );
      jest.useFakeTimers().setSystemTime(new Date('2026-01-13T00:00:00Z'));

      await service.updateStatus(1, { status: 'RETURNED' });

      const data = prisma.borrowRequest.update.mock.calls[0][0].data;
      expect(data.status).toBe('RETURNED');
      expect(data.fineAmount).toBe(30);
    });

    it('charges nothing for an on-time return and puts the copy back', async () => {
      prisma.borrowRequest.findUnique.mockResolvedValue(
        request('BORROWED', { dueDate: new Date('2026-01-20T00:00:00Z') }),
      );
      jest.useFakeTimers().setSystemTime(new Date('2026-01-13T00:00:00Z'));

      await service.updateStatus(1, { status: 'RETURNED' });

      expect(prisma.borrowRequest.update.mock.calls[0][0].data.fineAmount).toBe(0);
      expect(prisma.book.update).toHaveBeenCalledWith({
        where: { id: 3 },
        data: { availableCopies: { increment: 1 } },
      });
    });
  });
});