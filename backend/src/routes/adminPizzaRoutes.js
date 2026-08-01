import { Router } from 'express';
import {
  createAdminPizza,
  deleteAdminPizza,
  listAdminPizzas,
  updateAdminPizza,
  uploadAdminPizzaImage,
} from '../controllers/adminPizzaController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';
import { uploadImage } from '../middleware/upload.js';
import { archiveCategory, createCategory, listCategories, updateCategory } from '../controllers/adminMenuCategoryController.js';

const router = Router();

router.use(requireAuth);
router.use(requireRole('admin'));

router.get('/', listAdminPizzas);
router.get('/categories', listCategories);
router.post('/categories', createCategory);
router.patch('/categories/:id', updateCategory);
router.delete('/categories/:id', archiveCategory);
router.post('/', createAdminPizza);
router.post('/:id/image', uploadImage.single('image'), uploadAdminPizzaImage);
router.patch('/:id', updateAdminPizza);
router.delete('/:id', deleteAdminPizza);

export default router;
