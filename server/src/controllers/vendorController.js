import { Canteen } from '../models/Canteen.js';
import { MenuItem } from '../models/MenuItem.js';
import { Vendor } from '../models/Vendor.js';
import { AppError } from '../middleware/errorHandler.js';

function serializeVendor(vendor) {
  const canteenObj =
    vendor.canteenId && typeof vendor.canteenId === 'object' && 'name' in vendor.canteenId
      ? {
          id: vendor.canteenId._id.toString(),
          name: vendor.canteenId.name,
          location: vendor.canteenId.location,
        }
      : null;

  return {
    id: vendor._id.toString(),
    ownerId: vendor.ownerId.toString(),
    canteenId: canteenObj ? canteenObj.id : vendor.canteenId.toString(),
    canteen: canteenObj,
    shopName: vendor.shopName,
    isOpen: vendor.isOpen,
    createdAt: vendor.createdAt,
    updatedAt: vendor.updatedAt,
  };
}

function serializeMenuItem(item) {
  return {
    id: item._id.toString(),
    vendorId: item.vendorId.toString(),
    name: item.name,
    price: item.price,
    category: item.category,
    isVeg: item.isVeg,
    isAvailable: item.isAvailable,
    imageUrl: item.imageUrl || '',
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

async function getOwnVendorOrThrow(ownerId) {
  const vendor = await Vendor.findOne({ ownerId });
  if (!vendor) {
    throw new AppError(
      404,
      'SHOP_REQUIRED',
      'Please create your shop profile before managing menu items.'
    );
  }
  return vendor;
}

export async function getOwnProfile(req, res, next) {
  try {
    // Return { vendor: null } instead of 404 so new vendors onboarding don't trigger error noise.
    const vendor = await Vendor.findOne({ ownerId: req.user._id }).populate('canteenId');
    return res.status(200).json({ vendor: vendor ? serializeVendor(vendor) : null });
  } catch (err) {
    return next(err);
  }
}

export async function upsertOwnProfile(req, res, next) {
  try {
    const { shopName, canteenId, isOpen } = req.body;

    const canteen = await Canteen.findById(canteenId);
    if (!canteen) {
      throw new AppError(404, 'CANTEEN_NOT_FOUND', 'Selected canteen does not exist.');
    }

    const existing = await Vendor.findOne({ ownerId: req.user._id });
    if (existing) {
      existing.shopName = shopName;
      existing.canteenId = canteenId;
      if (typeof isOpen === 'boolean') {
        existing.isOpen = isOpen;
      }
      await existing.save();
      await existing.populate('canteenId');
      return res.status(200).json({ vendor: serializeVendor(existing) });
    }

    // Bind ownerId strictly from the authenticated user, never from the request body.
    const vendor = await Vendor.create({
      ownerId: req.user._id,
      canteenId,
      shopName,
      isOpen: typeof isOpen === 'boolean' ? isOpen : true,
    });
    await vendor.populate('canteenId');
    return res.status(201).json({ vendor: serializeVendor(vendor) });
  } catch (err) {
    return next(err);
  }
}

export async function listOwnItems(req, res, next) {
  try {
    const vendor = await getOwnVendorOrThrow(req.user._id);
    const items = await MenuItem.find({ vendorId: vendor._id }).sort({ category: 1, name: 1 });
    return res.status(200).json({ items: items.map(serializeMenuItem) });
  } catch (err) {
    return next(err);
  }
}

export async function createOwnItem(req, res, next) {
  try {
    const vendor = await getOwnVendorOrThrow(req.user._id);
    const { name, price, category, isVeg, isAvailable, imageUrl } = req.body;

    // Bind vendorId strictly to the authenticated vendor's own shop.
    const item = await MenuItem.create({
      vendorId: vendor._id,
      name,
      price,
      category,
      isVeg,
      isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
      imageUrl: imageUrl ?? '',
    });

    return res.status(201).json({ item: serializeMenuItem(item) });
  } catch (err) {
    return next(err);
  }
}

export async function updateOwnItem(req, res, next) {
  try {
    const vendor = await getOwnVendorOrThrow(req.user._id);
    const item = await MenuItem.findById(req.params.id);

    if (!item) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Menu item not found.');
    }
    if (item.vendorId.toString() !== vendor._id.toString()) {
      throw new AppError(403, 'FORBIDDEN', 'You can only edit items in your own shop.');
    }

    const allowedFields = ['name', 'price', 'category', 'isVeg', 'isAvailable', 'imageUrl'];
    for (const field of allowedFields) {
      if (field in req.body) {
        item[field] = req.body[field];
      }
    }

    await item.save();
    return res.status(200).json({ item: serializeMenuItem(item) });
  } catch (err) {
    return next(err);
  }
}

export async function deleteOwnItem(req, res, next) {
  try {
    const vendor = await getOwnVendorOrThrow(req.user._id);
    const item = await MenuItem.findById(req.params.id);

    if (!item) {
      throw new AppError(404, 'ITEM_NOT_FOUND', 'Menu item not found.');
    }
    if (item.vendorId.toString() !== vendor._id.toString()) {
      throw new AppError(403, 'FORBIDDEN', 'You can only delete items from your own shop.');
    }

    await item.deleteOne();
    return res.status(200).json({ ok: true });
  } catch (err) {
    return next(err);
  }
}
