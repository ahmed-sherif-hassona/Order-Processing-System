import { Router } from 'express';
import {
  addPublisherPhone,
  createPublisher,
  deletePublisherPhone,
  listPublishers,
  updatePublisher,
} from '../controllers/publisherController';
import { requireAdmin } from '../middleware/auth';

const router = Router();

router.use(requireAdmin);

router.get('/', listPublishers);
router.post('/', createPublisher);
router.put('/:publisherId', updatePublisher);
router.post('/:publisherId/phones', addPublisherPhone);
router.delete('/:publisherId/phones/:phoneNumber', deletePublisherPhone);

export default router;
