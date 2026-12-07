import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { closeApp, createApp, getTokens, seed, Tokens } from './helpers';

describe('Auth and role checks (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let t: Tokens;
  let genreId: number;

  const newBook = () => ({
    title: 'New Book',
    author: 'New Author',
    isbn: '9780000000001',
    totalCopies: 3,
    genreId,
  });

  beforeAll(async () => {
    ({ app, prisma } = await createApp());
  });
  afterAll(() => closeApp(app));

  beforeEach(async () => {
    const data = await seed(prisma);
    genreId = data.genre.id;
    t = await getTokens(app);
  });

  const http = () => request(app.getHttpServer());

  describe('book routes', () => {
    it('lets anyone read books', async () => {
      const res = await http().get('/books').expect(200);
      expect(res.body.meta.total).toBe(1);
    });

    it('POST /books without a token returns 401', () =>
      http().post('/books').send(newBook()).expect(401));

    it('POST /books as a patron returns 403', () =>
      http().post('/books').set('Authorization', `Bearer ${t.p1}`).send(newBook()).expect(403));

    it('POST /books as a librarian returns 201', () =>
      http().post('/books').set('Authorization', `Bearer ${t.librarian}`).send(newBook()).expect(201));

    it('PATCH and DELETE /books/:id as a patron return 403', async () => {
      await http().patch('/books/1').set('Authorization', `Bearer ${t.p1}`).send({ totalCopies: 5 }).expect(403);
      await http().delete('/books/1').set('Authorization', `Bearer ${t.p1}`).expect(403);
    });

    it('rejects an invalid book body with 400', () =>
      http().post('/books').set('Authorization', `Bearer ${t.librarian}`).send({ title: 'Only a title' }).expect(400));
  });

  describe('admin routes', () => {
    it.each(['/admin/borrow-requests', '/admin/bookings'])(
      'GET %s as a patron returns 403',
      (path) => http().get(path).set('Authorization', `Bearer ${t.p1}`).expect(403),
    );

    it.each(['/admin/borrow-requests', '/admin/bookings'])(
      'GET %s without a token returns 401',
      (path) => http().get(path).expect(401),
    );

    it.each(['/admin/borrow-requests', '/admin/bookings'])(
      'GET %s as a librarian returns 200',
      (path) => http().get(path).set('Authorization', `Bearer ${t.librarian}`).expect(200),
    );

    it('PATCH /admin/borrow-requests/:id as a patron returns 403', () =>
      http().patch('/admin/borrow-requests/1').set('Authorization', `Bearer ${t.p1}`).send({ status: 'APPROVED' }).expect(403));

    it('PATCH /admin/bookings/:id/cancel as a patron returns 403', () =>
      http().patch('/admin/bookings/1/cancel').set('Authorization', `Bearer ${t.p1}`).expect(403));
  });

  describe('auth', () => {
    it('register ignores a role in the body, so nobody can self-promote', async () => {
      const res = await http()
        .post('/auth/register')
        .send({ email: 'sneaky@test.dev', name: 'Sneaky', password: 'password123', role: 'LIBRARIAN' })
        .expect(201);
      expect(res.body.user.role).toBe('PATRON');
    });

    it('rejects a duplicate email with 409', () =>
      http().post('/auth/register').send({ email: 'patron1@test.dev', name: 'Dup', password: 'password123' }).expect(409));

    it('rejects a short password with 400', () =>
      http().post('/auth/register').send({ email: 'short@test.dev', name: 'Short', password: '123' }).expect(400));

    it('rejects a wrong password with 401', () =>
      http().post('/auth/login').send({ email: 'patron1@test.dev', password: 'wrong-password' }).expect(401));

    it('rejects a garbage token with 401', () =>
      http().get('/borrow-requests/mine').set('Authorization', 'Bearer not-a-real-token').expect(401));
  });
});