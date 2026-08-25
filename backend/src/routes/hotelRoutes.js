import { Router } from 'express';
import { createHotelLead, getPublicHotel, getMyHotelDashboard, getMyHotels } from '../controllers/hotelController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';
const router = Router();
router.post('/leads', requireAuth, requireRole('customer'), createHotelLead);
router.get('/me', requireAuth, requireRole('customer'), getMyHotels);
router.get('/me/:id/dashboard', requireAuth, requireRole('customer'), getMyHotelDashboard);
router.get('/:code', getPublicHotel);
export default router;
