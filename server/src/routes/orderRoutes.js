import { Router } from 'express';
import { createOrder, listMyOrders, updateOrderStatus } from '../controllers/orderController.js';
import { requireAuth } from '../middleware/auth.js';
import { requireRole } from '../middleware/role.js';
import { validate } from '../middleware/validate.js';
import {
  createOrderSchema,
  orderIdParamSchema,
  updateOrderStatusSchema,
} from '../validators/orderValidators.js';

const router = Router();

router.post('/', requireAuth, requireRole('consumer'), validate(createOrderSchema), createOrder);
router.get('/mine', requireAuth, requireRole('consumer'), listMyOrders);
router.patch(
  '/:id/status',
  requireAuth,
  requireRole('consumer', 'vendor'),
  validate(orderIdParamSchema, 'params'),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);

export default router;
