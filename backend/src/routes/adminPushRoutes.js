import { Router } from 'express';
import {
  getPushConfiguration,
  subscribeToAdminPush,
  unsubscribeFromAdminPush,
} from '../controllers/adminPushController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));
router.get('/configuration', getPushConfiguration);
router.post('/subscriptions', subscribeToAdminPush);
router.delete('/subscriptions', unsubscribeFromAdminPush);

export default router;
