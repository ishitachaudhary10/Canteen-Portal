import { z } from 'zod';
import { ORDER_STATUSES } from '../config/orderStatus.js';
import { objectIdSchema } from './vendorValidators.js';

export const orderIdParamSchema = z.object({
  id: objectIdSchema,
});

const orderItemInputSchema = z.object({
  itemId: objectIdSchema,
  qty: z
    .number({ error: 'Quantity is required' })
    .int('Quantity must be a whole number')
    .min(1, 'Quantity must be at least 1')
    .max(20, 'Maximum quantity per item is 20'),
});

export const createOrderSchema = z.object({
  vendorId: objectIdSchema,
  requestId: z
    .string({ error: 'requestId is required' })
    .trim()
    .min(8, 'requestId must be at least 8 characters')
    .max(100, 'requestId must be 100 characters or fewer'),
  items: z
    .array(orderItemInputSchema, { error: 'Items list is required' })
    .min(1, 'Order must contain at least one item')
    .max(50, 'Too many items in one order')
    .refine((items) => new Set(items.map((it) => it.itemId)).size === items.length, {
      message: 'Duplicate items are not allowed in the same order; combine their quantities instead.',
    }),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES, { error: 'Invalid order status' }),
});
