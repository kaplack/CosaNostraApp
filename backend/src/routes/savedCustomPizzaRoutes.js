import { Router } from 'express';
import {
  createMySavedPizza,
  createMySavedPizzaFromOrder,
  deleteMySavedPizza,
  listMySavedPizzas,
  updateMySavedPizza,
  updateMySavedPizzaPublication,
  uploadMySavedPizzaRealPhoto,
} from '../controllers/savedCustomPizzaController.js';
import { requireAuth, requireRole } from '../middleware/requireAuth.js';
import { uploadImage } from '../middleware/upload.js';

const router = Router();

router.use(requireAuth);
router.use(requireRole('customer'));

router.get('/', listMySavedPizzas);
router.post('/', createMySavedPizza);
router.post('/from-order', createMySavedPizzaFromOrder);
router.patch('/:id', updateMySavedPizza);
router.patch('/:id/publication', updateMySavedPizzaPublication);
router.post('/:id/real-photo', uploadImage.single('realPhoto'), uploadMySavedPizzaRealPhoto);
router.delete('/:id', deleteMySavedPizza);

export default router;
