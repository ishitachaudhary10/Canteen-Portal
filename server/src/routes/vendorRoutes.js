import { Router } from 'express';
import { listVendorOrders } from '../controllers/orderController.js';
import {
  createOwnItem,
  deleteOwnItem,
  getOwnProfile,
  listOwnItems,
  updateOwnItem,
  upsertOwnProfile,
} from '../controllers/vendorController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import {
  createMenuItemSchema,
  itemIdParamSchema,
  updateMenuItemSchema,
  vendorProfileSchema,
} from '../validators/vendorValidators.js';

const router = Router();

// Every /api/vendor route requires a logged-in vendor.
router.use(requireAuth, requireRole('vendor'));

router.get('/profile', getOwnProfile);
router.put('/profile', validate(vendorProfileSchema), upsertOwnProfile);

router.get('/items', listOwnItems);
router.post('/items', validate(createMenuItemSchema), createOwnItem);
router.patch(
  '/items/:id',
  validate(itemIdParamSchema, 'params'),
  validate(updateMenuItemSchema),
  updateOwnItem
);
router.delete('/items/:id', validate(itemIdParamSchema, 'params'), deleteOwnItem);

router.get('/orders', listVendorOrders);

export default router;
