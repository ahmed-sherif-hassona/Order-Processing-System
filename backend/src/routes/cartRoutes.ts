import { Router } from 'express';
import {
  addCartItem,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from '../controllers/cartController';
import { requireCustomer } from '../middleware/auth';

const router = Router();

router.use(requireCustomer);

router.get('/', getCart);
router.post('/items', addCartItem);
router.put('/items/:isbn', updateCartItem);
router.delete('/items/:isbn', removeCartItem);
router.delete('/', clearCart);

export default router;
