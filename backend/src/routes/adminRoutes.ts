import { Router } from 'express';
import {
  confirmPublisherOrder,
  listPublisherOrders,
} from '../controllers/publisherOrderController';
import {
  getPendingPublisherOrdersReport,
  getPublisherOrderCountReport,
  getSalesReport,
  getTopBooksByCategoryReport,
  getTopCustomersReport,
} from '../controllers/reportController';
import { requireAdmin } from '../middleware/auth';

const router = Router();

router.use(requireAdmin);

router.get('/publisher-orders', listPublisherOrders);
router.put('/publisher-orders/:orderId/confirm', confirmPublisherOrder);

router.get('/reports/sales', getSalesReport);
router.get('/reports/top-customers', getTopCustomersReport);
router.get('/reports/top-books', getTopBooksByCategoryReport);
router.get('/reports/publisher-order-count/:isbn', getPublisherOrderCountReport);
router.get('/reports/pending-publisher-orders', getPendingPublisherOrdersReport);

export default router;
