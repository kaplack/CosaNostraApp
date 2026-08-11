import { Router } from 'express';
import { saveRestaurantSetting, showRestaurantSetting } from '../controllers/restaurantSettingController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('admin'));
router.get('/', showRestaurantSetting);
router.patch('/', saveRestaurantSetting);
export default router;
