import { Router } from 'express';
import { showRestaurantSetting } from '../controllers/restaurantSettingController.js';

const router = Router();
router.get('/', showRestaurantSetting);
export default router;
