import { z } from 'zod';

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid identifier format');

export const itemIdParamSchema = z.object({
  id: objectIdSchema,
});

export const listVendorsQuerySchema = z.object({
  canteen: objectIdSchema.optional(),
});

const optionalHttpUrl = z
  .string()
  .trim()
  .max(500, 'Image URL is too long')
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'Image URL must start with http:// or https://' }
  )
  .optional();

export const vendorProfileSchema = z.object({
  shopName: z.string().trim().min(2, 'Shop name must be at least 2 characters').max(80),
  canteenId: objectIdSchema,
  isOpen: z.boolean().optional(),
});

export const createMenuItemSchema = z.object({
  name: z.string().trim().min(2, 'Item name must be at least 2 characters').max(80),
  price: z
    .number({ error: 'Price is required' })
    .int('Price must be a whole number in paise')
    .min(1, 'Price must be at least 1 paisa')
    .max(1_000_000, 'Price is too high'),
  category: z.string().trim().min(2, 'Category must be at least 2 characters').max(40),
  isVeg: z.boolean({ error: 'Please specify whether the item is veg or non-veg' }),
  isAvailable: z.boolean().optional(),
  imageUrl: optionalHttpUrl,
});

export const updateMenuItemSchema = createMenuItemSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });
