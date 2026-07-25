import { Router } from 'express';
import {
  listAdminCommunityPhotos,
  moderateCommunityPhoto,
} from '../controllers/adminCommunityController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('admin'));
router.get('/photos', listAdminCommunityPhotos);
router.patch('/photos/:id', moderateCommunityPhoto);

export default router;
