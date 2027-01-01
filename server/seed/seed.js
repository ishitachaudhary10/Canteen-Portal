import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { pathToFileURL } from 'node:url';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import { Canteen } from '../src/models/Canteen.js';
import { MenuItem } from '../src/models/MenuItem.js';
import { User } from '../src/models/User.js';
import { Vendor } from '../src/models/Vendor.js';

const CANTEENS = [
  { name: 'Main Block Canteen', location: 'Ground Floor, Academic Block A' },
  { name: 'Hostel Mess Plaza', location: 'Between North & South Hostels' },
  { name: 'Library Cafe Court', location: 'East Wing, Central Library' },
];

const VENDORS = [
  {
    ownerName: 'Ramesh Verma',
    email: 'spice.vendor@campus.edu',
    shopName: 'Spice Junction',
    canteenName: 'Main Block Canteen',
    isOpen: true,
    items: [
      { name: 'Paneer Butter Masala Bowl', price: 11000, category: 'Meals', isVeg: true, isAvailable: true },
      { name: 'Veg Fried Rice', price: 7500, category: 'Meals', isVeg: true, isAvailable: true },
      { name: 'Chicken Kathi Roll', price: 9500, category: 'Rolls', isVeg: false, isAvailable: true },
      { name: 'Paneer Tikka Roll', price: 8500, category: 'Rolls', isVeg: true, isAvailable: true },
      { name: 'Aloo Samosa (2 pcs)', price: 3000, category: 'Snacks', isVeg: true, isAvailable: true },
      { name: 'Chicken Lollipop', price: 12000, category: 'Snacks', isVeg: false, isAvailable: false },
      { name: 'Hakka Noodles', price: 8000, category: 'Meals', isVeg: true, isAvailable: true },
      { name: 'Masala Chaas', price: 2500, category: 'Beverages', isVeg: true, isAvailable: true },
    ],
  },
  {
    ownerName: 'Lakshmi Nair',
    email: 'dosa.vendor@campus.edu',
    shopName: 'South Corner',
    canteenName: 'Main Block Canteen',
    isOpen: true,
    items: [
      { name: 'Masala Dosa', price: 6500, category: 'South Indian', isVeg: true, isAvailable: true },
      { name: 'Plain Dosa', price: 4500, category: 'South Indian', isVeg: true, isAvailable: true },
      { name: 'Idli Sambar (2 pcs)', price: 4000, category: 'South Indian', isVeg: true, isAvailable: true },
      { name: 'Medu Vada (2 pcs)', price: 4500, category: 'Snacks', isVeg: true, isAvailable: true },
      { name: 'Onion Uttapam', price: 7000, category: 'South Indian', isVeg: true, isAvailable: true },
      { name: 'Curd Rice', price: 6000, category: 'Meals', isVeg: true, isAvailable: true },
      { name: 'Rava Upma', price: 5000, category: 'Breakfast', isVeg: true, isAvailable: true },
      { name: 'Filter Coffee', price: 3000, category: 'Beverages', isVeg: true, isAvailable: true },
    ],
  },
  {
    ownerName: 'Imran Khan',
    email: 'chai.vendor@campus.edu',
    shopName: 'Chai & Bites',
    canteenName: 'Hostel Mess Plaza',
    isOpen: true,
    items: [
      { name: 'Masala Chai', price: 1500, category: 'Beverages', isVeg: true, isAvailable: true },
      { name: 'Ginger Lemon Tea', price: 2000, category: 'Beverages', isVeg: true, isAvailable: true },
      { name: 'Bun Maska', price: 3000, category: 'Snacks', isVeg: true, isAvailable: true },
      { name: 'Vada Pav', price: 2500, category: 'Snacks', isVeg: true, isAvailable: true },
      { name: 'Cheese Maggi', price: 5500, category: 'Snacks', isVeg: true, isAvailable: true },
      { name: 'Egg Maggi', price: 6000, category: 'Snacks', isVeg: false, isAvailable: true },
      { name: 'Grilled Veg Sandwich', price: 6500, category: 'Sandwiches', isVeg: true, isAvailable: true },
      { name: 'Cold Coffee', price: 5000, category: 'Beverages', isVeg: true, isAvailable: true },
    ],
  },
  {
    ownerName: 'Meera Joshi',
    email: 'bowl.vendor@campus.edu',
    shopName: 'Fresh Bowl Cafe',
    canteenName: 'Library Cafe Court',
    isOpen: false,
    items: [
      { name: 'Rajma Chawal Bowl', price: 8500, category: 'Meals', isVeg: true, isAvailable: true },
      { name: 'Chole Bhature', price: 9000, category: 'Meals', isVeg: true, isAvailable: true },
      { name: 'Chicken Rice Bowl', price: 12500, category: 'Meals', isVeg: false, isAvailable: true },
      { name: 'Corn Cheese Toast', price: 5500, category: 'Sandwiches', isVeg: true, isAvailable: true },
      { name: 'Fruit Salad Cup', price: 6000, category: 'Healthy', isVeg: true, isAvailable: true },
      { name: 'Peanut Butter Banana Shake', price: 7500, category: 'Beverages', isVeg: true, isAvailable: true },
      { name: 'Iced Peach Tea', price: 4500, category: 'Beverages', isVeg: true, isAvailable: true },
      { name: 'Chocolate Brownie', price: 5500, category: 'Desserts', isVeg: true, isAvailable: true },
    ],
  },
];

// Exported so tests can verify idempotency against mongodb-memory-server.
export async function seedDatabase(demoPassword) {
  if (!demoPassword || demoPassword.length < 8) {
    throw new Error('SEED_DEMO_PASSWORD must be set in .env and be at least 8 characters long.');
  }

  const passwordHash = await bcrypt.hash(demoPassword, 12);

  // 1. Upsert canteens by unique name.
  const canteenMap = new Map();
  for (const data of CANTEENS) {
    const canteen = await Canteen.findOneAndUpdate(
      { name: data.name },
      { $set: { location: data.location } },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    canteenMap.set(canteen.name, canteen);
  }

  // 2. Upsert demo consumer.
  await User.findOneAndUpdate(
    { email: 'student@campus.edu' },
    {
      $setOnInsert: {
        name: 'Demo Student',
        email: 'student@campus.edu',
        passwordHash,
        role: 'consumer',
      },
    },
    { upsert: true, returnDocument: 'after', runValidators: true }
  );

  // 3. Upsert vendor owner users, vendor shops, and menu items.
  let itemCount = 0;
  for (const v of VENDORS) {
    const owner = await User.findOneAndUpdate(
      { email: v.email },
      {
        $setOnInsert: {
          name: v.ownerName,
          email: v.email,
          passwordHash,
          role: 'vendor',
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );

    const canteen = canteenMap.get(v.canteenName);
    const vendor = await Vendor.findOneAndUpdate(
      { ownerId: owner._id },
      {
        $setOnInsert: {
          ownerId: owner._id,
          canteenId: canteen._id,
          shopName: v.shopName,
          isOpen: v.isOpen,
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );

    for (const item of v.items) {
      await MenuItem.findOneAndUpdate(
        { vendorId: vendor._id, name: item.name },
        {
          $setOnInsert: {
            vendorId: vendor._id,
            name: item.name,
            price: item.price,
            category: item.category,
            isVeg: item.isVeg,
            isAvailable: item.isAvailable,
            imageUrl: '',
          },
        },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );
      itemCount += 1;
    }
  }

  return {
    canteens: CANTEENS.length,
    vendors: VENDORS.length,
    items: itemCount,
    demoConsumer: 'student@campus.edu',
    vendorEmails: VENDORS.map((v) => v.email),
  };
}

const isDirectRun =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectRun) {
  connectDB(env.MONGO_URI)
    .then(() => seedDatabase(env.SEED_DEMO_PASSWORD))
    .then((summary) => {
      console.log('Seed completed cleanly:', summary);
    })
    .catch((err) => {
      console.error('Seed failed:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}
