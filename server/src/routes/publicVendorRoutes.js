import { Router } from 'express';
import { getVendorMenu, listVendors } from '../controllers/publicVendorController.js';
import { validate } from '../middleware/validate.js';
import { itemIdParamSchema, listVendorsQuerySchema } from '../validators/vendorValidators.js';

const router = Router();

router.get('/', validate(listVendorsQuerySchema, 'query'), listVendors);
router.get('/:id/menu', validate(itemIdParamSchema, 'params'), getVendorMenu);

export default router;
