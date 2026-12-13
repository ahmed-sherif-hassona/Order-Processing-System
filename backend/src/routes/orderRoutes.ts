import { Router } from 'express';
import { checkout, getOrderById, listOrders } from '../controllers/orderController';
import { requireCustomer } from '../middleware/auth';

const router = Router();

router.use(requireCustomer);

router.post('/checkout', checkout);
router.get('/', listOrders);
router.get('/:orderId', getOrderById);

export default router;
