import { getAllowedFromStatuses, isValidTransition } from '../config/orderStatus.js';
import { MenuItem } from '../models/MenuItem.js';
import { Order } from '../models/Order.js';
import { Vendor } from '../models/Vendor.js';
import { AppError } from '../middleware/errorHandler.js';

function serializeOrder(order) {
  const vendorObj =
    order.vendorId && typeof order.vendorId === 'object' && 'shopName' in order.vendorId
      ? {
          id: order.vendorId._id.toString(),
          shopName: order.vendorId.shopName,
          isOpen: order.vendorId.isOpen,
        }
      : null;

  const consumerObj =
    order.consumerId && typeof order.consumerId === 'object' && 'name' in order.consumerId
      ? {
          id: order.consumerId._id.toString(),
          name: order.consumerId.name,
        }
      : null;

  return {
    id: order._id.toString(),
    consumerId: consumerObj ? consumerObj.id : order.consumerId.toString(),
    consumer: consumerObj,
    vendorId: vendorObj ? vendorObj.id : order.vendorId.toString(),
    vendor: vendorObj,
    items: order.items.map((it) => ({
      itemId: it.itemId.toString(),
      name: it.name,
      price: it.price,
      qty: it.qty,
    })),
    total: order.total,
    status: order.status,
    requestId: order.requestId,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

function populateOrder(query) {
  return query.populate('vendorId', 'shopName isOpen').populate('consumerId', 'name');
}

export async function createOrder(req, res, next) {
  try {
    const { vendorId, items, requestId } = req.body;
    const consumerId = req.user._id;

    // Idempotency pre-check: return the existing order for a repeated requestId.
    const existing = await populateOrder(Order.findOne({ consumerId, requestId }));
    if (existing) {
      return res.status(200).json({ order: serializeOrder(existing) });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      throw new AppError(404, 'VENDOR_NOT_FOUND', 'Selected vendor shop does not exist.');
    }
    if (!vendor.isOpen) {
      throw new AppError(
        409,
        'SHOP_CLOSED',
        `${vendor.shopName} is currently closed and not accepting orders.`
      );
    }

    const requestedIds = items.map((it) => it.itemId);
    const dbItems = await MenuItem.find({ _id: { $in: requestedIds } });
    const dbItemMap = new Map(dbItems.map((doc) => [doc._id.toString(), doc]));

    const orderItems = [];
    let total = 0;

    for (const line of items) {
      const dbItem = dbItemMap.get(line.itemId);
      if (!dbItem) {
        throw new AppError(
          400,
          'ITEM_NOT_FOUND',
          'One or more items in your cart are no longer available. Please refresh the menu.'
        );
      }
      if (dbItem.vendorId.toString() !== vendor._id.toString()) {
        throw new AppError(
          400,
          'MIXED_VENDORS',
          'All items in an order must belong to the same vendor.'
        );
      }
      if (!dbItem.isAvailable) {
        throw new AppError(
          409,
          'ITEM_SOLD_OUT',
          `"${dbItem.name}" is sold out. Please remove it from your cart.`
        );
      }

      // Copy name and price from the database; never trust client-supplied prices or totals.
      orderItems.push({
        itemId: dbItem._id,
        name: dbItem.name,
        price: dbItem.price,
        qty: line.qty,
      });
      total += dbItem.price * line.qty;
    }

    let order;
    try {
      order = await Order.create({
        consumerId,
        vendorId: vendor._id,
        items: orderItems,
        total,
        status: 'placed',
        requestId,
      });
    } catch (err) {
      // Handle simultaneous double-click race hitting the unique (consumerId, requestId) index.
      if (err && err.code === 11000) {
        const duplicate = await populateOrder(Order.findOne({ consumerId, requestId }));
        if (duplicate) {
          return res.status(200).json({ order: serializeOrder(duplicate) });
        }
      }
      throw err;
    }

    await order.populate([
      { path: 'vendorId', select: 'shopName isOpen' },
      { path: 'consumerId', select: 'name' },
    ]);
    return res.status(201).json({ order: serializeOrder(order) });
  } catch (err) {
    return next(err);
  }
}

export async function listMyOrders(req, res, next) {
  try {
    const orders = await populateOrder(Order.find({ consumerId: req.user._id })).sort({
      createdAt: -1,
    });
    return res.status(200).json({ orders: orders.map(serializeOrder) });
  } catch (err) {
    return next(err);
  }
}

export async function listVendorOrders(req, res, next) {
  try {
    const vendor = await Vendor.findOne({ ownerId: req.user._id });
    if (!vendor) {
      throw new AppError(
        404,
        'SHOP_REQUIRED',
        'Please create your shop profile before viewing orders.'
      );
    }

    const orders = await populateOrder(Order.find({ vendorId: vendor._id })).sort({
      createdAt: -1,
    });
    return res.status(200).json({ orders: orders.map(serializeOrder) });
  } catch (err) {
    return next(err);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const { status: nextStatus } = req.body;
    const order = await Order.findById(req.params.id);

    if (!order) {
      throw new AppError(404, 'ORDER_NOT_FOUND', 'Order not found.');
    }

    let ownershipFilter;
    if (req.user.role === 'consumer') {
      if (order.consumerId.toString() !== req.user._id.toString()) {
        throw new AppError(403, 'FORBIDDEN', 'You can only update your own orders.');
      }
      ownershipFilter = { consumerId: req.user._id };
    } else {
      const vendor = await Vendor.findOne({ ownerId: req.user._id });
      if (!vendor || order.vendorId.toString() !== vendor._id.toString()) {
        throw new AppError(403, 'FORBIDDEN', 'You can only update orders for your own shop.');
      }
      ownershipFilter = { vendorId: vendor._id };
    }

    if (!isValidTransition(order.status, nextStatus, req.user.role)) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot change order status from "${order.status}" to "${nextStatus}".`
      );
    }

    // Match the allowed source status(es) atomically in the DB query so a concurrent
    // consumer cancel and vendor accept cannot both succeed.
    const allowedFrom = getAllowedFromStatuses(nextStatus, req.user.role);
    const updated = await populateOrder(
      Order.findOneAndUpdate(
        { _id: order._id, status: { $in: allowedFrom }, ...ownershipFilter },
        { $set: { status: nextStatus } },
        { returnDocument: 'after' }
      )
    );

    if (!updated) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        'Order status already changed. Please refresh and try again.'
      );
    }

    return res.status(200).json({ order: serializeOrder(updated) });
  } catch (err) {
    return next(err);
  }
}
