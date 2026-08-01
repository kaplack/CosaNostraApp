import { Router } from 'express';
import { getMenu, getMenuCategories } from '../controllers/menuController.js';

const router = Router();

router.get('/', getMenu);
router.get('/categories', getMenuCategories);

export default router;
