import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { Canteen } from '../src/models/Canteen.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { User } from '../src/models/User.js';
import { Vendor } from '../src/models/Vendor.js';
import { seedDatabase } from '../seed/seed.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await Promise.all([
    MenuItem.deleteMany({}),
    Vendor.deleteMany({}),
    Canteen.deleteMany({}),
    User.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

async function registerAndGetCookie(payload) {
  const res = await request(app).post('/api/auth/register').send(payload);
  expect(res.status).toBe(201);
  return res.headers['set-cookie'];
}

describe('Phase 2: Canteens, vendor shop, menu items, and ownership', () => {
  test('GET /api/canteens lists seeded canteens publicly', async () => {
    await Canteen.create([
      { name: 'Main Block Canteen', location: 'Block A' },
      { name: 'Library Cafe', location: 'East Wing' },
    ]);

    const res = await request(app).get('/api/canteens');
    expect(res.status).toBe(200);
    expect(res.body.canteens).toHaveLength(2);
    expect(res.body.canteens.map((c) => c.name)).toEqual(['Library Cafe', 'Main Block Canteen']);
  });

  test('consumer is blocked from all /api/vendor endpoints with 403', async () => {
    const cookie = await registerAndGetCookie({
      name: 'Student One',
      email: 'student1@campus.edu',
      password: 'Password123!',
      role: 'consumer',
    });

    const profileRes = await request(app).get('/api/vendor/profile').set('Cookie', cookie);
    const itemsRes = await request(app).get('/api/vendor/items').set('Cookie', cookie);

    expect(profileRes.status).toBe(403);
    expect(itemsRes.status).toBe(403);
  });

  test('vendor without a shop sees vendor: null and gets 404 SHOP_REQUIRED on items', async () => {
    const cookie = await registerAndGetCookie({
      name: 'New Vendor',
      email: 'newvendor@campus.edu',
      password: 'Password123!',
      role: 'vendor',
    });

    const profileRes = await request(app).get('/api/vendor/profile').set('Cookie', cookie);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.vendor).toBeNull();

    const itemsRes = await request(app).get('/api/vendor/items').set('Cookie', cookie);
    expect(itemsRes.status).toBe(404);
    expect(itemsRes.body.error.code).toBe('SHOP_REQUIRED');
  });

  test('vendor can create and update own shop profile and rejects invalid canteen', async () => {
    const canteenA = await Canteen.create({ name: 'Canteen A', location: 'North' });
    const canteenB = await Canteen.create({ name: 'Canteen B', location: 'South' });
    const cookie = await registerAndGetCookie({
      name: 'Shop Owner',
      email: 'owner@campus.edu',
      password: 'Password123!',
      role: 'vendor',
    });

    const badIdRes = await request(app)
      .put('/api/vendor/profile')
      .set('Cookie', cookie)
      .send({ shopName: 'My Shop', canteenId: 'not-an-id' });
    expect(badIdRes.status).toBe(400);

    const missingCanteenRes = await request(app)
      .put('/api/vendor/profile')
      .set('Cookie', cookie)
      .send({ shopName: 'My Shop', canteenId: new mongoose.Types.ObjectId().toString() });
    expect(missingCanteenRes.status).toBe(404);

    const createRes = await request(app)
      .put('/api/vendor/profile')
      .set('Cookie', cookie)
      .send({ shopName: 'Chai Corner', canteenId: canteenA._id.toString(), isOpen: true });
    expect(createRes.status).toBe(201);
    expect(createRes.body.vendor.shopName).toBe('Chai Corner');
    expect(createRes.body.vendor.canteen.name).toBe('Canteen A');

    const updateRes = await request(app)
      .put('/api/vendor/profile')
      .set('Cookie', cookie)
      .send({ shopName: 'Chai & Snacks', canteenId: canteenB._id.toString(), isOpen: false });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.vendor.shopName).toBe('Chai & Snacks');
    expect(updateRes.body.vendor.isOpen).toBe(false);
    expect(updateRes.body.vendor.canteen.name).toBe('Canteen B');
  });

  test('vendor CRUD on own items and validation on price/imageUrl', async () => {
    const canteen = await Canteen.create({ name: 'Main Canteen', location: 'Block A' });
    const cookie = await registerAndGetCookie({
      name: 'Vendor A',
      email: 'vendora@campus.edu',
      password: 'Password123!',
      role: 'vendor',
    });

    await request(app)
      .put('/api/vendor/profile')
      .set('Cookie', cookie)
      .send({ shopName: 'Shop A', canteenId: canteen._id.toString() });

    const badPrice = await request(app)
      .post('/api/vendor/items')
      .set('Cookie', cookie)
      .send({ name: 'Dosa', price: 65.5, category: 'South Indian', isVeg: true });
    expect(badPrice.status).toBe(400);

    const badUrl = await request(app)
      .post('/api/vendor/items')
      .set('Cookie', cookie)
      .send({
        name: 'Dosa',
        price: 6500,
        category: 'South Indian',
        isVeg: true,
        imageUrl: 'javascript:alert(1)',
      });
    expect(badUrl.status).toBe(400);

    const createRes = await request(app)
      .post('/api/vendor/items')
      .set('Cookie', cookie)
      .send({ name: 'Masala Dosa', price: 6500, category: 'South Indian', isVeg: true });
    expect(createRes.status).toBe(201);
    const itemId = createRes.body.item.id;
    expect(createRes.body.item.isAvailable).toBe(true);

    const patchRes = await request(app)
      .patch(`/api/vendor/items/${itemId}`)
      .set('Cookie', cookie)
      .send({ price: 7000, isAvailable: false });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.item.price).toBe(7000);
    expect(patchRes.body.item.isAvailable).toBe(false);

    const deleteRes = await request(app)
      .delete(`/api/vendor/items/${itemId}`)
      .set('Cookie', cookie);
    expect(deleteRes.status).toBe(200);

    const listAfter = await request(app).get('/api/vendor/items').set('Cookie', cookie);
    expect(listAfter.body.items).toHaveLength(0);
  });

  test('vendor A cannot view, edit, or delete vendor B items', async () => {
    const canteen = await Canteen.create({ name: 'Main Canteen', location: 'Block A' });

    const cookieA = await registerAndGetCookie({
      name: 'Vendor A',
      email: 'a@campus.edu',
      password: 'Password123!',
      role: 'vendor',
    });
    const cookieB = await registerAndGetCookie({
      name: 'Vendor B',
      email: 'b@campus.edu',
      password: 'Password123!',
      role: 'vendor',
    });

    await request(app)
      .put('/api/vendor/profile')
      .set('Cookie', cookieA)
      .send({ shopName: 'Shop A', canteenId: canteen._id.toString() });
    await request(app)
      .put('/api/vendor/profile')
      .set('Cookie', cookieB)
      .send({ shopName: 'Shop B', canteenId: canteen._id.toString() });

    const itemBRes = await request(app)
      .post('/api/vendor/items')
      .set('Cookie', cookieB)
      .send({ name: 'Secret Chai', price: 2000, category: 'Beverages', isVeg: true });
    expect(itemBRes.status).toBe(201);
    const itemBId = itemBRes.body.item.id;

    const listA = await request(app).get('/api/vendor/items').set('Cookie', cookieA);
    expect(listA.body.items).toHaveLength(0);

    const patchRes = await request(app)
      .patch(`/api/vendor/items/${itemBId}`)
      .set('Cookie', cookieA)
      .send({ price: 100 });
    expect(patchRes.status).toBe(403);
    expect(patchRes.body.error.code).toBe('FORBIDDEN');

    const deleteRes = await request(app)
      .delete(`/api/vendor/items/${itemBId}`)
      .set('Cookie', cookieA);
    expect(deleteRes.status).toBe(403);
    expect(deleteRes.body.error.code).toBe('FORBIDDEN');

    const stillThere = await MenuItem.findById(itemBId);
    expect(stillThere.price).toBe(2000);
  });

  test('seedDatabase is safe to run twice and creates exact expected counts', async () => {
    await seedDatabase('SeedPass123!');
    await seedDatabase('SeedPass123!');

    expect(await Canteen.countDocuments()).toBe(3);
    expect(await Vendor.countDocuments()).toBe(4);
    expect(await MenuItem.countDocuments()).toBe(32);
    expect(await User.countDocuments()).toBe(5);
  });
});
