import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { closeApp, createApp, getTokens, seed, Tokens } from './helpers';

describe('Bookings and study circles (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let t: Tokens;
  let roomA: number;
  let pod: number;

  const day = '2099-06-01';

  beforeAll(async () => {
    ({ app, prisma } = await createApp());
  });
  afterAll(() => closeApp(app));

  beforeEach(async () => {
    const data = await seed(prisma);
    roomA = data.roomA.id;
    pod = data.pod.id;
    t = await getTokens(app);
  });

  const http = () => request(app.getHttpServer());
  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  const book = (token: string, body: object) =>
    http().post('/bookings').set(auth(token)).send(body);

  const slot = (startTime: string, endTime: string, extra: object = {}) => ({
    spaceId: roomA,
    date: day,
    startTime,
    endTime,
    ...extra,
  });

  const circleBody = (extra: object = {}) =>
    slot('09:00', '10:00', { isOpen: true, topic: 'Calculus', maxMembers: 2, ...extra });

  const join = (token: string, id: number) =>
    http().post(`/study-circles/${id}/join`).set(auth(token));

  describe('booking conflicts', () => {
    it('accepts a booking, then rejects an overlapping one with 409', async () => {
      await book(t.p1, slot('09:00', '10:00')).expect(201);
      await book(t.p2, slot('09:30', '10:30')).expect(409);
    });

    it('allows back-to-back bookings', async () => {
      await book(t.p1, slot('09:00', '10:00')).expect(201);
      await book(t.p2, slot('10:00', '11:00')).expect(201);
    });

    it('allows the same time in a different room', async () => {
      await book(t.p1, slot('09:00', '10:00')).expect(201);
      await book(t.p2, { ...slot('09:00', '10:00'), spaceId: pod }).expect(201);
    });

    it('rejects an end time before the start time with 400', () =>
      book(t.p1, slot('10:00', '09:00')).expect(400));

    it('rejects a badly formatted time with 400', () =>
      book(t.p1, slot('9am', '10:00')).expect(400));

    it('requires a login', () => http().post('/bookings').send(slot('09:00', '10:00')).expect(401));

    it('frees the slot when a librarian cancels the booking', async () => {
      const first = await book(t.p1, slot('09:00', '10:00')).expect(201);
      await http().patch(`/admin/bookings/${first.body.id}/cancel`).set(auth(t.librarian)).expect(200);
      await book(t.p2, slot('09:00', '10:00')).expect(201);
    });
  });

  describe('opening a study circle', () => {
    it('needs a topic', () => book(t.p1, circleBody({ topic: '' })).expect(400));

    it('cannot be larger than the room', () =>
      book(t.p1, circleBody({ maxMembers: 5 })).expect(400));

    it('cannot be opened in a one-seat room', () =>
      book(t.p1, circleBody({ spaceId: pod })).expect(400));

    it('opens with the host as the first member', async () => {
      const res = await book(t.p1, circleBody()).expect(201);
      expect(res.body.isOpen).toBe(true);

      const list = await http().get('/study-circles').set(auth(t.p1)).expect(200);
      expect(list.body).toHaveLength(1);
      expect(list.body[0]).toMatchObject({ memberCount: 1, seatsLeft: 1, isHost: true });
    });

    it('requires a login to list circles', () => http().get('/study-circles').expect(401));
  });

  describe('joining and leaving', () => {
    it('fills up, then rejects a third person with 409', async () => {
      const { body } = await book(t.p1, circleBody()).expect(201);
      await join(t.p2, body.id).expect(201);
      const res = await join(t.p3, body.id).expect(409);
      expect(res.body.message).toMatch(/full/i);
    });

    it('rejects joining twice', async () => {
      const { body } = await book(t.p1, circleBody({ maxMembers: 4 })).expect(201);
      await join(t.p2, body.id).expect(201);
      await join(t.p2, body.id).expect(409);
    });

    it('frees a seat when someone leaves', async () => {
      const { body } = await book(t.p1, circleBody()).expect(201);
      await join(t.p2, body.id).expect(201);
      await http().delete(`/study-circles/${body.id}/join`).set(auth(t.p2)).expect(200);
      await join(t.p3, body.id).expect(201);
    });

    it('does not let the host leave', async () => {
      const { body } = await book(t.p1, circleBody()).expect(201);
      await http().delete(`/study-circles/${body.id}/join`).set(auth(t.p1)).expect(400);
    });

    it('cannot join a cancelled booking', async () => {
      const { body } = await book(t.p1, circleBody()).expect(201);
      await http().patch(`/admin/bookings/${body.id}/cancel`).set(auth(t.librarian)).expect(200);
      await join(t.p2, body.id).expect(400);
    });

    it('cannot join a booking that is not a circle', async () => {
      const { body } = await book(t.p1, slot('09:00', '10:00')).expect(201);
      await join(t.p2, body.id).expect(404);
    });

    it('requires a login to join', async () => {
      const { body } = await book(t.p1, circleBody()).expect(201);
      await http().post(`/study-circles/${body.id}/join`).expect(401);
    });

    it('never lets two people share the last seat', async () => {
      const { body } = await book(t.p1, circleBody()).expect(201);
      const results = await Promise.all([join(t.p2, body.id), join(t.p3, body.id)]);
      const statuses = results.map((r) => r.status).sort();
      expect(statuses).toEqual([201, 409]);
      const members = await prisma.circleMember.count({ where: { bookingId: body.id } });
      expect(members).toBe(2);
    });
  });
});