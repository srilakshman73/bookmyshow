import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes.js';
import movieRoutes from './routes/movie.routes.js';
import bookingRoutes from './routes/booking.routes.js';
import { BookingController } from './controllers/booking.controller.js';

dotenv.config();

const app = express();

// Configure CORS
const allowedOrigins = process.env.CLIENT_URL || 'http://localhost:3000';
app.use(cors({
  origin: allowedOrigins,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
}));

app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/bookings', bookingRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date() });
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ message: 'An unexpected internal error occurred on the server.' });
});

// Periodic seat/pending booking locks cleanup routine (runs every 30 seconds)
const CLEANUP_INTERVAL_MS = 30000;
let cleanupTimer: NodeJS.Timeout;

export const startCleanupJob = () => {
  console.log('Background seat lock cleanup job initialized.');
  cleanupTimer = setInterval(async () => {
    try {
      await BookingController.cleanupExpiredBookings();
    } catch (error) {
      console.error('Error running automated background seat lock cleaner:', error);
    }
  }, CLEANUP_INTERVAL_MS);
};

export const stopCleanupJob = () => {
  if (cleanupTimer) {
    clearInterval(cleanupTimer);
    console.log('Background seat lock cleanup job stopped.');
  }
};

export default app;
