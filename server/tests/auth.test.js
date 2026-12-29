import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { User } from '../src/models/User.js';
import { requireAuth } from '../src/middleware/auth.js';
import { requireRole } from '../src/middleware/role.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Health endpoint', () => {
  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('Authentication', () => {
  const consumerPayload = {
    name: 'Aarav Sharma',
    email: 'Aarav@Campus.edu',
    password: 'Password123!',
    role: 'consumer',
  };

  test('registers a consumer, sets httpOnly cookie, lowercases email, and hides passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send(consumerPayload);

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('aarav@campus.edu');
    expect(res.body.user.role).toBe('consumer');
    expect(res.body.user.passwordHash).toBeUndefined();

    const setCookie = res.headers['set-cookie']?.join('; ') ?? '';
    expect(setCookie).toMatch(/HttpOnly/i);
    expect(setCookie).toMatch(/SameSite=Lax/i);

    const saved = await User.findOne({ email: 'aarav@campus.edu' }).select('+passwordHash');
    expect(saved.passwordHash).not.toBe(consumerPayload.password);
  });

  test('rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(consumerPayload);
    const res = await request(app).post('/api/auth/register').send(consumerPayload);

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('rejects password shorter than 8 characters with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...consumerPayload, password: 'short' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('logs in, accesses /api/auth/me, and logs out', async () => {
    const agent = request.agent(app);

    await agent.post('/api/auth/register').send(consumerPayload);
    await agent.post('/api/auth/logout');

    const unauthRes = await agent.get('/api/auth/me');
    expect(unauthRes.status).toBe(401);

    const loginRes = await agent.post('/api/auth/login').send({
      email: 'aarav@campus.edu',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.user.passwordHash).toBeUndefined();

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('aarav@campus.edu');
  });

  test('rejects wrong password with generic 401', async () => {
    await request(app).post('/api/auth/register').send(consumerPayload);
    const res = await request(app).post('/api/auth/login').send({
      email: 'aarav@campus.edu',
      password: 'WrongPassword1!',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('blocks a consumer from accessing a vendor-only route with 403', async () => {
    const probeApp = express();
    probeApp.use(cookieParser());
    probeApp.get('/vendor-only', requireAuth, requireRole('vendor'), (_req, res) => {
      res.json({ ok: true });
    });
    probeApp.use(errorHandler);

    const reg = await request(app).post('/api/auth/register').send(consumerPayload);
    const cookie = reg.headers['set-cookie'];

    const res = await request(probeApp).get('/vendor-only').set('Cookie', cookie);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  test('allows a vendor to access a vendor-only route', async () => {
    const probeApp = express();
    probeApp.use(cookieParser());
    probeApp.get('/vendor-only', requireAuth, requireRole('vendor'), (_req, res) => {
      res.json({ ok: true });
    });
    probeApp.use(errorHandler);

    const reg = await request(app).post('/api/auth/register').send({
      name: 'Tea Stall Owner',
      email: 'vendor@campus.edu',
      password: 'Password123!',
      role: 'vendor',
    });
    const cookie = reg.headers['set-cookie'];

    const res = await request(probeApp).get('/vendor-only').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });

  test('returns standard 404 shape for unknown API route', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
