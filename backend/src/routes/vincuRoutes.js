import { Router } from 'express';
import {
  beginVincuLink,
  disconnectVincu,
  refreshVincuLink,
  vincuBalance,
  vincuCallback,
  vincuRewards,
  vincuStatus,
  vincuTransactions,
} from '../controllers/vincuController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';

const router = Router();
const customerOnly = [requireAuth, requireRole('customer')];

router.get('/callback', vincuCallback);
router.get('/status', ...customerOnly, vincuStatus);
router.post('/link-authorization', ...customerOnly, beginVincuLink);
router.post('/refresh', ...customerOnly, refreshVincuLink);
router.delete('/link', ...customerOnly, disconnectVincu);
router.get('/balance', ...customerOnly, vincuBalance);
router.get('/transactions', ...customerOnly, vincuTransactions);
router.get('/rewards', ...customerOnly, vincuRewards);

export default router;
