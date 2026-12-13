import { Router } from 'express';
import healthRoutes from './healthRoutes';
import authRoutes from './authRoutes';
import bookRoutes from './bookRoutes';
import authorRoutes from './authorRoutes';
import publisherRoutes from './publisherRoutes';
import cartRoutes from './cartRoutes';
import orderRoutes from './orderRoutes';
import adminRoutes from './adminRoutes';
import homepageRoutes from './homepageRoutes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/books', bookRoutes);
router.use('/authors', authorRoutes);
router.use('/publishers', publisherRoutes);
router.use('/cart', cartRoutes);
router.use('/orders', orderRoutes);
router.use('/admin', adminRoutes);
router.use('/homepage', homepageRoutes);

export default router;
