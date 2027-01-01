import { MenuItem } from '../models/MenuItem.js';
import { Vendor } from '../models/Vendor.js';
import { AppError } from '../middleware/errorHandler.js';

function serializePublicVendor(vendor) {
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
    canteenId: canteenObj ? canteenObj.id : vendor.canteenId.toString(),
    canteen: canteenObj,
    shopName: vendor.shopName,
    isOpen: vendor.isOpen,
  };
}

function serializePublicMenuItem(item) {
  return {
    id: item._id.toString(),
    vendorId: item.vendorId.toString(),
    name: item.name,
    price: item.price,
    category: item.category,
    isVeg: item.isVeg,
    isAvailable: item.isAvailable,
    imageUrl: item.imageUrl || '',
  };
}

export async function listVendors(req, res, next) {
  try {
    const { canteen } = req.validatedQuery ?? {};
    const filter = canteen ? { canteenId: canteen } : {};

    const vendors = await Vendor.find(filter).populate('canteenId').sort({ shopName: 1 });
    return res.status(200).json({
      vendors: vendors.map(serializePublicVendor),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getVendorMenu(req, res, next) {
  try {
    const vendor = await Vendor.findById(req.params.id).populate('canteenId');
    if (!vendor) {
      throw new AppError(404, 'VENDOR_NOT_FOUND', 'Vendor shop not found.');
    }

    const items = await MenuItem.find({ vendorId: vendor._id }).sort({ category: 1, name: 1 });
    return res.status(200).json({
      vendor: serializePublicVendor(vendor),
      items: items.map(serializePublicMenuItem),
    });
  } catch (err) {
    return next(err);
  }
}
