import { Router } from 'express';
import { createBook, getBookByIsbn, listBooks, updateBook } from '../controllers/bookController';
import { requireAdmin } from '../middleware/auth';

const router = Router();

router.get('/', listBooks);
router.get('/:isbn', getBookByIsbn);
router.post('/', requireAdmin, createBook);
router.put('/:isbn', requireAdmin, updateBook);

export default router;
