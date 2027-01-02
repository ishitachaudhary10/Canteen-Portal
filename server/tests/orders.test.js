import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { app } from '../src/app.js';
import { AUTH_COOKIE_NAME } from '../src/config/authCookie.js';
import { env } from '../src/config/env.js';
import { Canteen } from '../src/models/Canteen.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { Order } from '../src/models/Order.js';
import { User } from '../src/models/User.js';
import { Vendor } from '../src/models/Vendor.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  // Ensure the unique compound index (consumerId, requestId) exists before concurrent tests run.
  await Order.init();
});

afterEach(async () => {
  await Promise.all([
    Order.deleteMany({}),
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

// Create users directly with signed JWT cookies so order tests stay fast and do not
// trip the production registration rate limiter (which is tested separately in auth tests).
async function registerAndGetCookie({ name, email, role }) {
  const user = await User.create({
    name,
    email,
    passwordHash: 'test-hash-not-used-for-login',
    role,
  });
  const token = jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_SECRET, {
    expiresIn: '1h',
  });
  return {
    cookie: `${AUTH_COOKIE_NAME}=${token}`,
    user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
  };
}

async function setupScenario() {
  const canteen = await Canteen.create({ name: 'Main Block Canteen', location: 'Block A' });

  const consumerA = await registerAndGetCookie({
    name: 'Student A',
    email: 'studenta@campus.edu',
    password: 'Password123!',
    role: 'consumer',
  });
  const consumerB = await registerAndGetCookie({
    name: 'Student B',
    email: 'studentb@campus.edu',
    password: 'Password123!',
    role: 'consumer',
  });
  const vendorAUser = await registerAndGetCookie({
    name: 'Vendor A Owner',
    email: 'vendora@campus.edu',
    password: 'Password123!',
    role: 'vendor',
  });
  const vendorBUser = await registerAndGetCookie({
    name: 'Vendor B Owner',
    email: 'vendorb@campus.edu',
    password: 'Password123!',
    role: 'vendor',
  });

  const vendorA = await Vendor.create({
    ownerId: vendorAUser.user.id,
    canteenId: canteen._id,
    shopName: 'Spice Junction',
    isOpen: true,
  });
  const vendorB = await Vendor.create({
    ownerId: vendorBUser.user.id,
    canteenId: canteen._id,
    shopName: 'Fresh Bowl',
    isOpen: true,
  });

  const dosa = await MenuItem.create({
    vendorId: vendorA._id,
    name: 'Masala Dosa',
    price: 6500,
    category: 'South Indian',
    isVeg: true,
    isAvailable: true,
  });
  const chai = await MenuItem.create({
    vendorId: vendorA._id,
    name: 'Masala Chai',
    price: 1500,
    category: 'Beverages',
    isVeg: true,
    isAvailable: true,
  });
  const soldOut = await MenuItem.create({
    vendorId: vendorA._id,
    name: 'Chicken Lollipop',
    price: 12000,
    category: 'Snacks',
    isVeg: false,
    isAvailable: false,
  });
  const otherVendorItem = await MenuItem.create({
    vendorId: vendorB._id,
    name: 'Rajma Chawal',
    price: 8500,
    category: 'Meals',
    isVeg: true,
    isAvailable: true,
  });

  return {
    consumerA,
    consumerB,
    vendorAUser,
    vendorBUser,
    vendorA,
    vendorB,
    dosa,
    chai,
    soldOut,
    otherVendorItem,
  };
}

describe('Phase 4: Order creation, validation, totals, and idempotency', () => {
  test('calculates total from DB prices, ignores client price/total, and snapshots item name/price', async () => {
    const { consumerA, vendorA, dosa, chai } = await setupScenario();

    const res = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerA.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-price-tamper-001',
        total: 1, // tampered total must be ignored
        items: [
          { itemId: dosa._id.toString(), qty: 2, price: 1, name: 'Free Dosa' },
          { itemId: chai._id.toString(), qty: 3, price: 1 },
        ],
      });

    expect(res.status).toBe(201);
    expect(res.body.order.total).toBe(2 * 6500 + 3 * 1500);
    expect(res.body.order.status).toBe('placed');
    expect(res.body.order.items).toEqual([
      { itemId: dosa._id.toString(), name: 'Masala Dosa', price: 6500, qty: 2 },
      { itemId: chai._id.toString(), name: 'Masala Chai', price: 1500, qty: 3 },
    ]);

    // Later menu changes must not alter the existing order snapshot.
    dosa.name = 'Renamed Dosa';
    dosa.price = 9999;
    await dosa.save();

    const historyRes = await request(app).get('/api/orders/mine').set('Cookie', consumerA.cookie);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.orders[0].items[0].name).toBe('Masala Dosa');
    expect(historyRes.body.orders[0].items[0].price).toBe(6500);
    expect(historyRes.body.orders[0].total).toBe(17500);
  });

  test('rejects closed shop, sold-out item, deleted item, and mixed vendors', async () => {
    const { consumerA, vendorA, dosa, soldOut, otherVendorItem } = await setupScenario();

    const soldOutRes = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerA.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-soldout-001',
        items: [{ itemId: soldOut._id.toString(), qty: 1 }],
      });
    expect(soldOutRes.status).toBe(409);
    expect(soldOutRes.body.error.code).toBe('ITEM_SOLD_OUT');

    const mixedRes = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerA.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-mixed-001',
        items: [
          { itemId: dosa._id.toString(), qty: 1 },
          { itemId: otherVendorItem._id.toString(), qty: 1 },
        ],
      });
    expect(mixedRes.status).toBe(400);
    expect(mixedRes.body.error.code).toBe('MIXED_VENDORS');

    const missingItemId = new mongoose.Types.ObjectId().toString();
    const deletedRes = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerA.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-deleted-001',
        items: [{ itemId: missingItemId, qty: 1 }],
      });
    expect(deletedRes.status).toBe(400);
    expect(deletedRes.body.error.code).toBe('ITEM_NOT_FOUND');

    vendorA.isOpen = false;
    await vendorA.save();

    const closedRes = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerA.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-closed-001',
        items: [{ itemId: dosa._id.toString(), qty: 1 }],
      });
    expect(closedRes.status).toBe(409);
    expect(closedRes.body.error.code).toBe('SHOP_CLOSED');
  });

  test('rejects invalid quantities and duplicate itemIds with 400', async () => {
    const { consumerA, vendorA, dosa } = await setupScenario();

    for (const badQty of [0, -1, 21, 1.5]) {
      const res = await request(app)
        .post('/api/orders')
        .set('Cookie', consumerA.cookie)
        .send({
          vendorId: vendorA._id.toString(),
          requestId: `req-bad-qty-${String(badQty).replace('.', '_')}`,
          items: [{ itemId: dosa._id.toString(), qty: badQty }],
        });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    }

    const dupRes = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerA.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-dup-items-001',
        items: [
          { itemId: dosa._id.toString(), qty: 1 },
          { itemId: dosa._id.toString(), qty: 2 },
        ],
      });
    expect(dupRes.status).toBe(400);
    expect(dupRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('repeated requestId (sequential and concurrent) creates only one order', async () => {
    const { consumerA, consumerB, vendorA, dosa } = await setupScenario();
    const payload = {
      vendorId: vendorA._id.toString(),
      requestId: 'req-idempotent-001',
      items: [{ itemId: dosa._id.toString(), qty: 2 }],
    };

    const [r1, r2] = await Promise.all([
      request(app).post('/api/orders').set('Cookie', consumerA.cookie).send(payload),
      request(app).post('/api/orders').set('Cookie', consumerA.cookie).send(payload),
    ]);

    expect([200, 201]).toContain(r1.status);
    expect([200, 201]).toContain(r2.status);
    expect(r1.body.order.id).toBe(r2.body.order.id);

    // Sequential retry returns 200 with the exact same order id.
    const r3 = await request(app).post('/api/orders').set('Cookie', consumerA.cookie).send(payload);
    expect(r3.status).toBe(200);
    expect(r3.body.order.id).toBe(r1.body.order.id);

    // A different consumer may reuse the same requestId value independently.
    const otherRes = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerB.cookie)
      .send(payload);
    expect(otherRes.status).toBe(201);
    expect(otherRes.body.order.id).not.toBe(r1.body.order.id);

    expect(await Order.countDocuments()).toBe(2);
  });
});

describe('Phase 4: Ownership, role blocking, and status transition rules', () => {
  test('enforces role blocking and cross-user ownership checks', async () => {
    const { consumerA, consumerB, vendorAUser, vendorBUser, vendorA, dosa } = await setupScenario();

    // Vendors cannot place orders or read consumer history.
    const vendorPlace = await request(app)
      .post('/api/orders')
      .set('Cookie', vendorAUser.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-vendor-place-1',
        items: [{ itemId: dosa._id.toString(), qty: 1 }],
      });
    expect(vendorPlace.status).toBe(403);

    const vendorMine = await request(app).get('/api/orders/mine').set('Cookie', vendorAUser.cookie);
    expect(vendorMine.status).toBe(403);

    // Consumers cannot read vendor orders board.
    const consumerBoard = await request(app)
      .get('/api/vendor/orders')
      .set('Cookie', consumerA.cookie);
    expect(consumerBoard.status).toBe(403);

    // Consumer A creates an order.
    const created = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerA.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-ownership-001',
        items: [{ itemId: dosa._id.toString(), qty: 1 }],
      });
    const orderId = created.body.order.id;

    // Consumer B cannot see or cancel Consumer A's order.
    const bHistory = await request(app).get('/api/orders/mine').set('Cookie', consumerB.cookie);
    expect(bHistory.body.orders).toHaveLength(0);

    const bCancel = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Cookie', consumerB.cookie)
      .send({ status: 'cancelled' });
    expect(bCancel.status).toBe(403);

    // Vendor B cannot see or accept Vendor A's order.
    const vbOrders = await request(app).get('/api/vendor/orders').set('Cookie', vendorBUser.cookie);
    expect(vbOrders.body.orders).toHaveLength(0);

    const vbAccept = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .set('Cookie', vendorBUser.cookie)
      .send({ status: 'accepted' });
    expect(vbAccept.status).toBe(403);

    // Vendor A sees the order with consumer name only (no email or passwordHash).
    const vaOrders = await request(app).get('/api/vendor/orders').set('Cookie', vendorAUser.cookie);
    expect(vaOrders.body.orders).toHaveLength(1);
    expect(vaOrders.body.orders[0].consumer.name).toBe('Student A');
    expect(vaOrders.body.orders[0].consumer.email).toBeUndefined();
    expect(vaOrders.body.orders[0].consumer.passwordHash).toBeUndefined();
  });

  test('allows every valid transition and blocks every invalid transition with 409', async () => {
    const { consumerA, vendorAUser, vendorA, dosa } = await setupScenario();

    const makeOrder = async (reqId) => {
      const res = await request(app)
        .post('/api/orders')
        .set('Cookie', consumerA.cookie)
        .send({
          vendorId: vendorA._id.toString(),
          requestId: reqId,
          items: [{ itemId: dosa._id.toString(), qty: 1 }],
        });
      return res.body.order.id;
    };

    // 1. Happy path: placed -> accepted -> preparing -> ready -> completed
    const happyId = await makeOrder('req-happy-path-1');

    // Consumer cannot accept their own order.
    const cAccept = await request(app)
      .patch(`/api/orders/${happyId}/status`)
      .set('Cookie', consumerA.cookie)
      .send({ status: 'accepted' });
    expect(cAccept.status).toBe(409);

    // Vendor cannot skip straight from placed to ready or cancel.
    const skipToReady = await request(app)
      .patch(`/api/orders/${happyId}/status`)
      .set('Cookie', vendorAUser.cookie)
      .send({ status: 'ready' });
    expect(skipToReady.status).toBe(409);

    const vCancel = await request(app)
      .patch(`/api/orders/${happyId}/status`)
      .set('Cookie', vendorAUser.cookie)
      .send({ status: 'cancelled' });
    expect(vCancel.status).toBe(409);

    expect(
      (
        await request(app)
          .patch(`/api/orders/${happyId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'accepted' })
      ).status
    ).toBe(200);

    // Once accepted, consumer can no longer cancel and vendor can no longer reject.
    expect(
      (
        await request(app)
          .patch(`/api/orders/${happyId}/status`)
          .set('Cookie', consumerA.cookie)
          .send({ status: 'cancelled' })
      ).status
    ).toBe(409);

    expect(
      (
        await request(app)
          .patch(`/api/orders/${happyId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'rejected' })
      ).status
    ).toBe(409);

    expect(
      (
        await request(app)
          .patch(`/api/orders/${happyId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'preparing' })
      ).status
    ).toBe(200);

    // Cannot move backwards from preparing -> accepted.
    expect(
      (
        await request(app)
          .patch(`/api/orders/${happyId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'accepted' })
      ).status
    ).toBe(409);

    expect(
      (
        await request(app)
          .patch(`/api/orders/${happyId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'ready' })
      ).status
    ).toBe(200);

    expect(
      (
        await request(app)
          .patch(`/api/orders/${happyId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'completed' })
      ).status
    ).toBe(200);

    // Terminal status cannot be changed again.
    expect(
      (
        await request(app)
          .patch(`/api/orders/${happyId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'ready' })
      ).status
    ).toBe(409);

    // 2. Vendor reject while placed
    const rejectId = await makeOrder('req-reject-path-1');
    expect(
      (
        await request(app)
          .patch(`/api/orders/${rejectId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'rejected' })
      ).status
    ).toBe(200);
    expect(
      (
        await request(app)
          .patch(`/api/orders/${rejectId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'accepted' })
      ).status
    ).toBe(409);

    // 3. Consumer cancel while placed
    const cancelId = await makeOrder('req-cancel-path-1');
    expect(
      (
        await request(app)
          .patch(`/api/orders/${cancelId}/status`)
          .set('Cookie', consumerA.cookie)
          .send({ status: 'cancelled' })
      ).status
    ).toBe(200);
    expect(
      (
        await request(app)
          .patch(`/api/orders/${cancelId}/status`)
          .set('Cookie', vendorAUser.cookie)
          .send({ status: 'accepted' })
      ).status
    ).toBe(409);
  });

  test('concurrent cancel and accept race allows only one to succeed', async () => {
    const { consumerA, vendorAUser, vendorA, dosa } = await setupScenario();

    const created = await request(app)
      .post('/api/orders')
      .set('Cookie', consumerA.cookie)
      .send({
        vendorId: vendorA._id.toString(),
        requestId: 'req-race-cancel-accept',
        items: [{ itemId: dosa._id.toString(), qty: 1 }],
      });
    const orderId = created.body.order.id;

    const [cancelRes, acceptRes] = await Promise.all([
      request(app)
        .patch(`/api/orders/${orderId}/status`)
        .set('Cookie', consumerA.cookie)
        .send({ status: 'cancelled' }),
      request(app)
        .patch(`/api/orders/${orderId}/status`)
        .set('Cookie', vendorAUser.cookie)
        .send({ status: 'accepted' }),
    ]);

    const statuses = [cancelRes.status, acceptRes.status].sort();
    expect(statuses).toEqual([200, 409]);

    const persisted = await Order.findById(orderId);
    expect(['cancelled', 'accepted']).toContain(persisted.status);
  });
});
