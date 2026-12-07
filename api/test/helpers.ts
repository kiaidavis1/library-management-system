import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

export const PASSWORD = 'password123';

export type Tokens = {
  librarian: string;
  p1: string;
  p2: string;
  p3: string;
};

export async function createApp() {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

export async function closeApp(app: INestApplication) {
  await app.get(PrismaService).$disconnect();
  await app.close();
}

export async function seed(prisma: PrismaService) {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "CircleMember","Booking","BorrowRequest","Space","Book","Genre","User" RESTART IDENTITY CASCADE',
  );

  const password = await bcrypt.hash(PASSWORD, 4);
  await prisma.user.createMany({
    data: [
      { email: 'librarian@test.dev', name: 'Librarian', password, role: Role.LIBRARIAN },
      { email: 'patron1@test.dev', name: 'Patron One', password },
      { email: 'patron2@test.dev', name: 'Patron Two', password },
      { email: 'patron3@test.dev', name: 'Patron Three', password },
    ],
  });

  const genre = await prisma.genre.create({ data: { name: 'Fiction', slug: 'fiction' } });
  const book = await prisma.book.create({
    data: {
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '9780441172719',
      totalCopies: 2,
      availableCopies: 2,
      genreId: genre.id,
    },
  });
  const roomA = await prisma.space.create({ data: { name: 'Room A', capacity: 4 } });
  const pod = await prisma.space.create({ data: { name: 'Quiet Pod', capacity: 1 } });

  return { genre, book, roomA, pod };
}

export async function login(app: INestApplication, email: string) {
  const res = await request(app.getHttpServer())
    .post('/auth/login')
    .send({ email, password: PASSWORD })
    .expect(201);
  return res.body.access_token as string;
}

export async function getTokens(app: INestApplication): Promise<Tokens> {
  return {
    librarian: await login(app, 'librarian@test.dev'),
    p1: await login(app, 'patron1@test.dev'),
    p2: await login(app, 'patron2@test.dev'),
    p3: await login(app, 'patron3@test.dev'),
  };
}