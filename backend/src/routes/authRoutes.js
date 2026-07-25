import { Router } from 'express';
import { login, me, registerCustomer, updateMe, uploadMyProfilePhoto } from '../controllers/authController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';
import { uploadImage } from '../middleware/upload.js';

const router = Router();

router.post('/login', login);
router.post('/register', registerCustomer);
router.get('/me', requireAuth, me);
router.patch('/me', requireAuth, requireRole('customer'), updateMe);
router.post('/me/profile-photo', requireAuth, requireRole('customer'), uploadImage.single('profilePhoto'), uploadMyProfilePhoto);

export default router;
