import { Router } from 'express';
import {
  listAdminCommunityPhotos,
  listAdminProfilePhotos,
  moderateCommunityPhoto,
  moderateProfilePhoto,
} from '../controllers/adminCommunityController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';

const router = Router();
router.use(requireAuth);
router.use(requireRole('admin'));
router.get('/photos', listAdminCommunityPhotos);
router.patch('/photos/:id', moderateCommunityPhoto);
router.get('/profile-photos', listAdminProfilePhotos);
router.patch('/profile-photos/:id', moderateProfilePhoto);

export default router;
