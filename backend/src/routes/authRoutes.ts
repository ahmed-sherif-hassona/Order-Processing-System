import { Router } from 'express';
import {
  getCurrentUser,
  login,
  logout,
  register,
  updatePassword,
  updateProfile,
} from '../controllers/authController';
import { requireAuth, requireCustomer } from '../middleware/auth';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, getCurrentUser);
router.put('/profile', requireCustomer, updateProfile);
router.put('/password', requireCustomer, updatePassword);

export default router;
