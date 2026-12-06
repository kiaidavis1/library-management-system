import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

// How many days a patron may keep a book.
const LOAN_DAYS = 14;

// Which status may follow which. Any other move is rejected with a 400.
const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  REQUESTED: ['APPROVED', 'CANCELLED'],
  APPROVED: ['BORROWED', 'CANCELLED'],
  BORROWED: ['RETURNED', 'OVERDUE'],
  OVERDUE: ['RETURNED'],
  RETURNED: [],
  CANCELLED: [],
};

@Injectable()
export class BorrowRequestsService {
  constructor(private prisma: PrismaService) {}

  // PATRON: ask to borrow a book.
  async create(userId: number, dto: CreateBorrowRequestDto) {
    // 1. The book must exist.
    const book = await this.prisma.book.findUnique({
      where: { id: dto.bookId },
    });
    if (!book) throw new NotFoundException(`Book ${dto.bookId} not found`);

    // 2. A patron can't have two live requests for the same book.
    const active = await this.prisma.borrowRequest.findFirst({
      where: {
        userId,
        bookId: dto.bookId,
        status: { in: ['REQUESTED', 'APPROVED', 'BORROWED', 'OVERDUE'] },
      },
    });
    if (active) {
      throw new ConflictException(
        'You already have an active request for this book',
      );
    }

    // 3. Save it. The title and author are copied in on purpose, so the
    //    history stays correct even if the book is edited later.
    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
      },
    });
  }

  // PATRON: see my own requests.
  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestDate: 'desc' },
    });
  }

  // LIBRARIAN: see everyone's requests, with the patron's name and email.
  findAll() {
    return this.prisma.borrowRequest.findMany({
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { requestDate: 'desc' },
    });
  }

  // LIBRARIAN: move a request to its next status.
  async updateStatus(id: number, dto: UpdateBorrowRequestDto) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
    });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);

    // Reject impossible moves, such as RETURNED -> BORROWED.
    if (!ALLOWED_TRANSITIONS[request.status].includes(dto.status)) {
      throw new BadRequestException(
        `Cannot change status from ${request.status} to ${dto.status}`,
      );
    }

    // The book leaves the shelf: set the due date and remove one copy.
    if (dto.status === 'BORROWED') {
      const book = await this.prisma.book.findUnique({
        where: { id: request.bookId },
      });
      if (!book || book.availableCopies < 1) {
        throw new ConflictException('No copies of this book are available');
      }
      const dueDate = new Date(Date.now() + LOAN_DAYS * 24 * 60 * 60 * 1000);

      // $transaction means both changes happen, or neither does.
      const [updated] = await this.prisma.$transaction([
        this.prisma.borrowRequest.update({
          where: { id },
          data: { status: 'BORROWED', dueDate },
        }),
        this.prisma.book.update({
          where: { id: request.bookId },
          data: { availableCopies: { decrement: 1 } },
        }),
      ]);
      return updated;
    }

    // The book comes back: work out the fine on the server and restock it.
    if (dto.status === 'RETURNED') {
      const returnDate = new Date();
      const fineAmount = request.dueDate
        ? calculateFine(request.dueDate, returnDate)
        : 0;
      const [updated] = await this.prisma.$transaction([
        this.prisma.borrowRequest.update({
          where: { id },
          data: { status: 'RETURNED', returnDate, fineAmount },
        }),
        this.prisma.book.update({
          where: { id: request.bookId },
          data: { availableCopies: { increment: 1 } },
        }),
      ]);
      return updated;
    }

    // APPROVED, CANCELLED and OVERDUE only change the status.
    return this.prisma.borrowRequest.update({
      where: { id },
      data: { status: dto.status },
    });
  }
}