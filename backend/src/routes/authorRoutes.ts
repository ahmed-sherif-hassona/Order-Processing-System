import { Router } from 'express';
import { createAuthor, listAuthors, updateAuthor } from '../controllers/authorController';
import { requireAdmin } from '../middleware/auth';

const router = Router();

router.use(requireAdmin);

router.get('/', listAuthors);
router.post('/', createAuthor);
router.put('/:authorId', updateAuthor);

export default router;
