import { Router } from 'express';
import {
  checkout,
  getCustomerDashboard,
  getOrderById,
  listOrders,
} from '../controllers/orderController';
import { requireCustomer } from '../middleware/auth';

const router = Router();

router.use(requireCustomer);

router.post('/checkout', checkout);
router.get('/dashboard', getCustomerDashboard);
router.get('/', listOrders);
router.get('/:orderId', getOrderById);

export default router;
