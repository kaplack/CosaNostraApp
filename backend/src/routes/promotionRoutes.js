import { Router } from 'express';
import { getPublicPromotion, listPublicPromotions } from '../controllers/promotionController.js';
const router = Router();
router.get('/', listPublicPromotions);
router.get('/:slug', getPublicPromotion);
export default router;
