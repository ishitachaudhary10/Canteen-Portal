import mongoose from 'mongoose';
import { ORDER_STATUSES } from '../config/orderStatus.js';

const orderItemSchema = new mongoose.Schema(
  {
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuItem',
      required: true,
    },
    // Snapshot name and price at order time so later menu edits never alter old bills.
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Price must be an integer in paise.',
      },
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be a whole number from 1 to 20.',
      },
    },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    consumerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'Order must contain at least one item.',
      },
    },
    // Calculated strictly on the server from DB menu item prices (integer paise).
    total: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Total must be an integer in paise.',
      },
    },
    status: {
      type: String,
      required: true,
      enum: ORDER_STATUSES,
      default: 'placed',
    },
    requestId: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      maxlength: 100,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound unique index makes order creation idempotent per consumer + requestId.
orderSchema.index({ consumerId: 1, requestId: 1 }, { unique: true });

export const Order = mongoose.model('Order', orderSchema);
