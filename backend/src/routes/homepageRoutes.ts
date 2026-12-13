import { Router } from 'express';
import { getHomepageData } from '../controllers/homepageController';

const router = Router();

router.get('/', getHomepageData);

export default router;
