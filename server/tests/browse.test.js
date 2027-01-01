import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { Canteen } from '../src/models/Canteen.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { User } from '../src/models/User.js';
import { Vendor } from '../src/models/Vendor.js';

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

async function seedTwoVendors() {
  const canteenA = await Canteen.create({ name: 'Main Block Canteen', location: 'Block A' });
  const canteenB = await Canteen.create({ name: 'Library Cafe', location: 'East Wing' });

  const ownerA = await User.create({
    name: 'Owner A',
    email: 'ownera@campus.edu',
    passwordHash: 'hashed-value-123456',
    role: 'vendor',
  });
  const ownerB = await User.create({
    name: 'Owner B',
    email: 'ownerb@campus.edu',
    passwordHash: 'hashed-value-123456',
    role: 'vendor',
  });

  const vendorA = await Vendor.create({
    ownerId: ownerA._id,
    canteenId: canteenA._id,
    shopName: 'Spice Junction',
    isOpen: true,
  });
  const vendorB = await Vendor.create({
    ownerId: ownerB._id,
    canteenId: canteenB._id,
    shopName: 'Fresh Bowl',
    isOpen: false,
  });

  await MenuItem.create([
    { vendorId: vendorA._id, name: 'Masala Dosa', price: 6500, category: 'South Indian', isVeg: true, isAvailable: true },
    { vendorId: vendorA._id, name: 'Chicken Roll', price: 9500, category: 'Rolls', isVeg: false, isAvailable: false },
    { vendorId: vendorB._id, name: 'Rajma Chawal', price: 8500, category: 'Meals', isVeg: true, isAvailable: true },
  ]);

  return { canteenA, canteenB, vendorA, vendorB };
}

describe('Phase 3: Public vendor browsing and menus', () => {
  test('GET /api/vendors returns all vendors with canteen details and hides ownerId', async () => {
    await seedTwoVendors();

    const res = await request(app).get('/api/vendors');
    expect(res.status).toBe(200);
    expect(res.body.vendors).toHaveLength(2);
    expect(res.body.vendors.map((v) => v.shopName)).toEqual(['Fresh Bowl', 'Spice Junction']);

    const spice = res.body.vendors.find((v) => v.shopName === 'Spice Junction');
    expect(spice.isOpen).toBe(true);
    expect(spice.canteen.name).toBe('Main Block Canteen');
    expect(spice.ownerId).toBeUndefined();
  });

  test('GET /api/vendors?canteen=id filters by canteen', async () => {
    const { canteenA } = await seedTwoVendors();

    const res = await request(app).get(`/api/vendors?canteen=${canteenA._id.toString()}`);
    expect(res.status).toBe(200);
    expect(res.body.vendors).toHaveLength(1);
    expect(res.body.vendors[0].shopName).toBe('Spice Junction');
  });

  test('GET /api/vendors?canteen=bad returns 400 VALIDATION_ERROR', async () => {
    const res = await request(app).get('/api/vendors?canteen=not-an-object-id');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('GET /api/vendors/:id/menu returns vendor and only its own items', async () => {
    const { vendorA } = await seedTwoVendors();

    const res = await request(app).get(`/api/vendors/${vendorA._id.toString()}/menu`);
    expect(res.status).toBe(200);
    expect(res.body.vendor.shopName).toBe('Spice Junction');
    expect(res.body.vendor.ownerId).toBeUndefined();
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items.map((i) => i.name)).toEqual(['Chicken Roll', 'Masala Dosa']);

    const roll = res.body.items.find((i) => i.name === 'Chicken Roll');
    expect(roll.isVeg).toBe(false);
    expect(roll.isAvailable).toBe(false);
    expect(roll.price).toBe(9500);
  });

  test('GET /api/vendors/:id/menu returns 404 for unknown vendor and 400 for invalid id', async () => {
    const missingId = new mongoose.Types.ObjectId().toString();
    const res404 = await request(app).get(`/api/vendors/${missingId}/menu`);
    expect(res404.status).toBe(404);
    expect(res404.body.error.code).toBe('VENDOR_NOT_FOUND');

    const res400 = await request(app).get('/api/vendors/invalid-id/menu');
    expect(res400.status).toBe(400);
    expect(res400.body.error.code).toBe('VALIDATION_ERROR');
  });
});
