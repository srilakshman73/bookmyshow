import { Router } from 'express';
import { BookingController } from '../controllers/booking.controller.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/lock', authenticateToken, BookingController.lockSeats);
router.post('/checkout', authenticateToken, BookingController.checkout);
router.post('/cancel', authenticateToken, BookingController.cancelBooking);
router.get('/history', authenticateToken, BookingController.getHistory);
router.get('/admin/analytics', authenticateToken, requireAdmin, BookingController.getAdminAnalytics);

export default router;
