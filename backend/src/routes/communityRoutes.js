import { Router } from 'express';
import {
  getPublicCreator,
  getPublicPizza,
  getPublicPizzaShareIngredient,
  getPublicPizzaSharePhoto,
  listPublicPizzas,
} from '../controllers/communityController.js';
import {
  createPublicPizzaComment,
  deleteOwnPizzaComment,
  likePublicPizza,
  listPublicPizzaComments,
  unlikePublicPizza,
} from '../controllers/communitySocialController.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/requireAuth.js';

const router = Router();

router.get('/pizzas', optionalAuth, listPublicPizzas);
router.get('/pizzas/:slug/share-photo', getPublicPizzaSharePhoto);
router.get('/pizzas/:slug/share-ingredients/:ingredientId', getPublicPizzaShareIngredient);
router.get('/pizzas/:slug/comments', optionalAuth, listPublicPizzaComments);
router.post('/pizzas/:slug/comments', requireAuth, requireRole('customer'), createPublicPizzaComment);
router.delete('/comments/:commentId', requireAuth, requireRole('customer'), deleteOwnPizzaComment);
router.put('/pizzas/:slug/like', requireAuth, requireRole('customer'), likePublicPizza);
router.delete('/pizzas/:slug/like', requireAuth, requireRole('customer'), unlikePublicPizza);
router.get('/pizzas/:slug', optionalAuth, getPublicPizza);
router.get('/creators/:slug', optionalAuth, getPublicCreator);

export default router;
