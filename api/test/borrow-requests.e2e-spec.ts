import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { closeApp, createApp, getTokens, seed, Tokens } from './helpers';

describe('Borrow requests (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let t: Tokens;
  let bookId: number;

  beforeAll(async () => {
    ({ app, prisma } = await createApp());
  });
  afterAll(() => closeApp(app));

  beforeEach(async () => {
    bookId = (await seed(prisma)).book.id;
    t = await getTokens(app);
  });

  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const createRequest = async (token = t.p1) =>
    (await http().post('/borrow-requests').set(auth(token)).send({ bookId }).expect(201)).body;

  const move = (id: number, status: string) =>
    http().patch(`/admin/borrow-requests/${id}`).set(auth(t.librarian)).send({ status });

  const copies = async () =>
    (await prisma.book.findUniqueOrThrow({ where: { id: bookId } })).availableCopies;

  it('creates a request with the book title copied in', async () => {
    const created = await createRequest();
    expect(created.status).toBe('REQUESTED');
    expect(created.bookTitle).toBe('Dune');
  });

  it('requires a login', () =>
    http().post('/borrow-requests').send({ bookId }).expect(401));

  it('rejects a second active request for the same book', async () => {
    await createRequest();
    await http().post('/borrow-requests').set(auth(t.p1)).send({ bookId }).expect(409);
  });

  it('rejects a book that does not exist', () =>
    http().post('/borrow-requests').set(auth(t.p1)).send({ bookId: 9999 }).expect(404));

  it('lets a patron see only their own requests', async () => {
    await createRequest(t.p1);
    const mine = await http().get('/borrow-requests/mine').set(auth(t.p1)).expect(200);
    const others = await http().get('/borrow-requests/mine').set(auth(t.p2)).expect(200);
    expect(mine.body).toHaveLength(1);
    expect(others.body).toHaveLength(0);
  });

  it('runs the full lifecycle and keeps the copy count right', async () => {
    const { id } = await createRequest();
    await move(id, 'APPROVED').expect(200);

    const borrowed = await move(id, 'BORROWED').expect(200);
    expect(borrowed.body.dueDate).toBeTruthy();
    expect(await copies()).toBe(1);

    const returned = await move(id, 'RETURNED').expect(200);
    expect(returned.body.fineAmount).toBe(0);
    expect(await copies()).toBe(2);
  });

  it('rejects an impossible status jump with 400', async () => {
    const { id } = await createRequest();
    await move(id, 'RETURNED').expect(400);
    await move(id, 'CANCELLED').expect(200);
    await move(id, 'BORROWED').expect(400);
  });

  it('refuses to lend a book with no copies left', async () => {
    const { id } = await createRequest();
    await move(id, 'APPROVED').expect(200);
    await prisma.book.update({ where: { id: bookId }, data: { availableCopies: 0 } });
    await move(id, 'BORROWED').expect(409);
  });

  it('charges a fine of 10 per late day, worked out on the server', async () => {
    const { id } = await createRequest();
    await move(id, 'APPROVED').expect(200);
    await move(id, 'BORROWED').expect(200);

    await prisma.borrowRequest.update({
      where: { id },
      data: { dueDate: new Date(Date.now() - 2.5 * 24 * 60 * 60 * 1000) },
    });

    const returned = await move(id, 'RETURNED').expect(200);
    expect(returned.body.fineAmount).toBe(30);
  });
});