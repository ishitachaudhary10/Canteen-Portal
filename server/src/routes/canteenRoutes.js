import { Router } from 'express';
import { listCanteens } from '../controllers/canteenController.js';

const router = Router();

router.get('/', listCanteens);

export default router;
