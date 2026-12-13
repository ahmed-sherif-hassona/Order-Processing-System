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
import {
  createOffer,
  deleteOffer,
  listFeaturedStatus,
  listOffers,
  setBookFeatured,
  updateOffer,
} from '../controllers/adminOfferController';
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

router.get('/offers', listOffers);
router.post('/offers', createOffer);
router.put('/offers/:offerId', updateOffer);
router.delete('/offers/:offerId', deleteOffer);
router.get('/featured-books', listFeaturedStatus);
router.put('/books/:isbn/featured', setBookFeatured);

export default router;
