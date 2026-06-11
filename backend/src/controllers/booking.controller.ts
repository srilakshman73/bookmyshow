import { Response } from 'express';
import { pool } from '../config/db.js';
import { LockService } from '../services/lock.service.js';
import { WebSocketService } from '../services/websocket.service.js';
import { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export class BookingController {
  /**
   * LOCK SEATS: Attempts to lock seats in Redis and creates a PENDING database booking.
   */
  static async lockSeats(req: AuthenticatedRequest, res: Response) {
    const { showId, seatIds } = req.body;
    const userId = req.user?.id;

    if (!showId || !seatIds || !Array.isArray(seatIds) || seatIds.length === 0) {
      return res.status(400).json({ message: 'Invalid showId or seatIds.' });
    }

    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized.' });
    }

    const client = await pool.connect();

    try {
      // 1. Verify seats are not already permanently booked (CONFIRMED) in Postgres
      const alreadyBookedCheck = await client.query(
        `
        SELECT bs.seat_id 
        FROM booking_seats bs
        JOIN bookings b ON bs.booking_id = b.id
        WHERE b.show_id = $1 AND bs.seat_id = ANY($2) AND b.status = 'CONFIRMED'
        `,
        [showId, seatIds]
      );

      if (alreadyBookedCheck.rowCount && alreadyBookedCheck.rowCount > 0) {
        const lockedSeatIds = alreadyBookedCheck.rows.map((r) => r.seat_id);
        return res.status(409).json({
          message: 'Some of the selected seats are already booked.',
          bookedSeats: lockedSeatIds,
        });
      }

      // 2. Attempt atomic distributed locking in Redis
      const ttlMs = 600000; // 10 minutes
      const lockAcquired = await LockService.acquireLock(showId, seatIds, userId, ttlMs);

      if (!lockAcquired) {
        return res.status(409).json({
          message: 'One or more seats are currently locked by another user. Please choose different seats.',
        });
      }

      // 3. Calculate total booking amount based on seat multipliers and base show price
      const seatDetails = await client.query(
        'SELECT id, price_multiplier FROM seats WHERE id = ANY($1)',
        [seatIds]
      );
      
      const showDetails = await client.query(
        'SELECT price FROM shows WHERE id = $1',
        [showId]
      );

      if (showDetails.rowCount === 0) {
        await LockService.forceReleaseLock(showId, seatIds);
        return res.status(404).json({ message: 'Show not found.' });
      }

      const basePrice = parseFloat(showDetails.rows[0].price);
      let totalAmount = 0;

      for (const seat of seatDetails.rows) {
        totalAmount += basePrice * parseFloat(seat.price_multiplier);
      }

      // 4. Create PENDING booking in PostgreSQL
      await client.query('BEGIN');

      const expiresAt = new Date(Date.now() + ttlMs);
      
      const bookingInsert = await client.query(
        `
        INSERT INTO bookings (user_id, show_id, total_amount, status, expires_at)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING id, expires_at
        `,
        [userId, showId, totalAmount, 'PENDING', expiresAt]
      );

      const bookingId = bookingInsert.rows[0].id;

      // Insert into booking_seats
      const insertSeatQueries = seatIds.map((seatId) => {
        return client.query(
          'INSERT INTO booking_seats (booking_id, seat_id) VALUES ($1, $2)',
          [bookingId, seatId]
        );
      });

      await Promise.all(insertSeatQueries);
      await client.query('COMMIT');

      // 5. Broadcast real-time Socket.io seat_locked event
      WebSocketService.broadcastSeatLock(showId, seatIds, userId, expiresAt.getTime());

      // 6. Return booking details
      return res.status(201).json({
        message: 'Seats successfully locked for 10 minutes.',
        bookingId,
        totalAmount: parseFloat(totalAmount.toFixed(2)),
        expiresAt: expiresAt.toISOString(),
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error in seat locking:', err);
      // Ensure Redis lock is cleaned up on error
      await LockService.forceReleaseLock(showId, seatIds);
      return res.status(500).json({ message: 'Error processing seat reservation.' });
    } finally {
      client.release();
    }
  }

  /**
   * CHECKOUT / CONFIRM BOOKING: Validates payment and permanently books seats.
   */
  static async checkout(req: AuthenticatedRequest, res: Response) {
    const { bookingId, paymentDetails } = req.body;
    const userId = req.user?.id;

    if (!bookingId || !paymentDetails) {
      return res.status(400).json({ message: 'Missing bookingId or paymentDetails.' });
    }

    const client = await pool.connect();

    try {
      // 1. Start an isolation transaction to handle booking changes safely
      await client.query('BEGIN');

      // Defensive locking with FOR UPDATE
      const bookingResult = await client.query(
        `
        SELECT id, show_id, total_amount, status, expires_at, user_id
        FROM bookings
        WHERE id = $1
        FOR UPDATE
        `,
        [bookingId]
      );

      if (bookingResult.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ message: 'Booking not found.' });
      }

      const booking = bookingResult.rows[0];

      if (booking.user_id !== userId) {
        await client.query('ROLLBACK');
        return res.status(403).json({ message: 'Unauthorized checkouts.' });
      }

      if (booking.status !== 'PENDING') {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: `Booking cannot be completed. Current status: ${booking.status}` });
      }

      // Check for expiration
      if (new Date() > new Date(booking.expires_at)) {
        // Expired booking. Update database state.
        await client.query(
          "UPDATE bookings SET status = 'EXPIRED', updated_at = NOW() WHERE id = $1",
          [bookingId]
        );

        // Fetch seat IDs to unlock
        const seatsResult = await client.query(
          'SELECT seat_id FROM booking_seats WHERE booking_id = $1',
          [bookingId]
        );
        const seatIds = seatsResult.rows.map((r) => r.seat_id);

        await client.query('COMMIT');

        // Unlock Redis locks
        await LockService.forceReleaseLock(booking.show_id, seatIds);
        WebSocketService.broadcastSeatRelease(booking.show_id, seatIds);

        return res.status(400).json({ message: 'Booking has expired. Please reserve your seats again.' });
      }

      // 2. Process Simulated Payment (Success rate 98% for demonstration)
      const isPaymentSuccess = paymentDetails.cardNumber !== '4000 0000 0000 0000'; // Make this fail deliberately

      if (!isPaymentSuccess) {
        await client.query(
          "UPDATE bookings SET status = 'FAILED', updated_at = NOW() WHERE id = $1",
          [bookingId]
        );

        const seatsResult = await client.query(
          'SELECT seat_id FROM booking_seats WHERE booking_id = $1',
          [bookingId]
        );
        const seatIds = seatsResult.rows.map((r) => r.seat_id);

        await client.query('COMMIT');

        // Unlock Redis locks
        await LockService.forceReleaseLock(booking.show_id, seatIds);
        WebSocketService.broadcastSeatRelease(booking.show_id, seatIds);

        return res.status(400).json({ message: 'Payment transaction failed. Seats released.' });
      }

      // 3. Payment Success - Finalize Booking
      await client.query(
        "UPDATE bookings SET status = 'CONFIRMED', updated_at = NOW() WHERE id = $1",
        [bookingId]
      );

      // Get seats
      const seatsResult = await client.query(
        `
        SELECT bs.seat_id, s.row_label, s.seat_number 
        FROM booking_seats bs 
        JOIN seats s ON bs.seat_id = s.id
        WHERE bs.booking_id = $1
        `,
        [bookingId]
      );
      const seatIds = seatsResult.rows.map((r) => r.seat_id);
      const seatLabels = seatsResult.rows.map((r) => `${r.row_label}-${r.seat_number}`).join(', ');

      // Fetch show, movie & theatre details to return and build QR Code
      const showDetails = await client.query(
        `
        SELECT s.start_time, m.title AS movie_title, t.name AS theatre_name, sc.name AS screen_name
        FROM shows s
        JOIN movies m ON s.movie_id = m.id
        JOIN screens sc ON s.screen_id = sc.id
        JOIN theatres t ON sc.theatre_id = t.id
        WHERE s.id = $1
        `,
        [booking.show_id]
      );

      const details = showDetails.rows[0];

      await client.query('COMMIT');

      // 4. Release transient Redis seat locks since DB holds permanent booking state now
      await LockService.forceReleaseLock(booking.show_id, seatIds);

      // 5. Broadcast real-time Socket.io seat_booked event
      WebSocketService.broadcastSeatBooked(booking.show_id, seatIds);

      // 6. Return confirmed ticket
      return res.status(200).json({
        message: 'Booking confirmed successfully!',
        ticket: {
          bookingId,
          movieTitle: details.movie_title,
          theatreName: details.theatre_name,
          screenName: details.screen_name,
          seats: seatLabels,
          startTime: details.start_time,
          totalAmount: parseFloat(booking.total_amount),
          qrData: `BMS-${bookingId}`,
        },
      });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error confirming booking checkout:', err);
      return res.status(500).json({ message: 'Error processing booking confirmation.' });
    } finally {
      client.release();
    }
  }

  /**
   * CANCEL / RELEASE LOCKS VOLUNTARILY
   */
  static async cancelBooking(req: AuthenticatedRequest, res: Response) {
    const { bookingId } = req.body;
    const userId = req.user?.id;

    if (!bookingId) {
      return res.status(400).json({ message: 'Missing bookingId.' });
    }

    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const bookingResult = await client.query(
        'SELECT show_id, status, user_id FROM bookings WHERE id = $1 FOR UPDATE',
        [bookingId]
      );

      if (bookingResult.rowCount === 0) {
        await client.query('ROLLBACK');
        return res.status(404).json({ message: 'Booking not found.' });
      }

      const booking = bookingResult.rows[0];

      if (booking.user_id !== userId) {
        await client.query('ROLLBACK');
        return res.status(403).json({ message: 'Unauthorized cancellation.' });
      }

      if (booking.status !== 'PENDING') {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Only pending bookings can be canceled.' });
      }

      await client.query(
        "UPDATE bookings SET status = 'FAILED', updated_at = NOW() WHERE id = $1",
        [bookingId]
      );

      const seatsResult = await client.query(
        'SELECT seat_id FROM booking_seats WHERE booking_id = $1',
        [bookingId]
      );
      const seatIds = seatsResult.rows.map((r) => r.seat_id);

      await client.query('COMMIT');

      // Unlock Redis and broadcast Socket updates
      await LockService.forceReleaseLock(booking.show_id, seatIds);
      WebSocketService.broadcastSeatRelease(booking.show_id, seatIds);

      return res.status(200).json({ message: 'Booking canceled. Seats released.' });
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error canceling booking:', err);
      return res.status(500).json({ message: 'Internal server error.' });
    } finally {
      client.release();
    }
  }

  /**
   * HISTORY: Fetches current user booking history.
   */
  static async getHistory(req: AuthenticatedRequest, res: Response) {
    const userId = req.user?.id;

    try {
      const history = await pool.query(
        `
        SELECT 
          b.id AS booking_id,
          b.total_amount,
          b.status,
          b.created_at,
          s.start_time,
          m.title AS movie_title,
          m.poster_url AS movie_poster,
          t.name AS theatre_name,
          sc.name AS screen_name,
          STRING_AGG(CONCAT(se.row_label, '-', se.seat_number), ', ') AS seats
        FROM bookings b
        JOIN shows s ON b.show_id = s.id
        JOIN movies m ON s.movie_id = m.id
        JOIN screens sc ON s.screen_id = sc.id
        JOIN theatres t ON sc.theatre_id = t.id
        JOIN booking_seats bs ON bs.booking_id = b.id
        JOIN seats se ON bs.seat_id = se.id
        WHERE b.user_id = $1
        GROUP BY b.id, s.start_time, m.title, m.poster_url, t.name, sc.name
        ORDER BY b.created_at DESC
        `,
        [userId]
      );

      return res.status(200).json(history.rows);
    } catch (err) {
      console.error('Error fetching booking history:', err);
      return res.status(500).json({ message: 'Internal server error fetching history.' });
    }
  }

  /**
   * ADMIN DASHBOARD ANALYTICS: Fetches platform-wide analytical data.
   */
  static async getAdminAnalytics(req: AuthenticatedRequest, res: Response) {
    try {
      // 1. High-level counts
      const countsResult = await pool.query(`
        SELECT 
          (SELECT COUNT(*) FROM bookings WHERE status = 'CONFIRMED') AS tickets_sold,
          COALESCE((SELECT SUM(total_amount) FROM bookings WHERE status = 'CONFIRMED'), 0) AS total_revenue,
          (SELECT COUNT(*) FROM movies WHERE active = true) AS active_movies,
          (SELECT COUNT(*) FROM shows WHERE start_time >= NOW()) AS upcoming_shows
      `);
      
      const metrics = countsResult.rows[0];

      // 2. Revenue grouped by movie (for visualization)
      const movieRevenueResult = await pool.query(`
        SELECT 
          m.title AS label,
          COALESCE(SUM(b.total_amount), 0) AS value
        FROM bookings b
        JOIN shows s ON b.show_id = s.id
        JOIN movies m ON s.movie_id = m.id
        WHERE b.status = 'CONFIRMED'
        GROUP BY m.title
      `);

      // 3. Recent platform bookings (last 10)
      const recentBookingsResult = await pool.query(`
        SELECT 
          b.id,
          u.name AS user_name,
          m.title AS movie_title,
          b.total_amount,
          b.status,
          b.created_at
        FROM bookings b
        JOIN users u ON b.user_id = u.id
        JOIN shows s ON b.show_id = s.id
        JOIN movies m ON s.movie_id = m.id
        ORDER BY b.created_at DESC
        LIMIT 10
      `);

      // 4. Live Active Users across rooms
      const liveUserCount = WebSocketService.getGlobalActiveUsersCount();

      return res.status(200).json({
        summary: {
          ticketsSold: parseInt(metrics.tickets_sold),
          totalRevenue: parseFloat(metrics.total_revenue),
          activeMovies: parseInt(metrics.active_movies),
          upcomingShows: parseInt(metrics.upcoming_shows),
          liveActiveUsers: liveUserCount,
        },
        movieRevenue: movieRevenueResult.rows.map((row) => ({
          label: row.label,
          value: parseFloat(row.value),
        })),
        recentBookings: recentBookingsResult.rows,
      });
    } catch (err) {
      console.error('Error fetching admin analytics:', err);
      return res.status(500).json({ message: 'Internal server error fetching analytics.' });
    }
  }

  /**
   * CRON CLEANUP SIMULATOR: Periodically called to mark old pending bookings as EXPIRED and release seats.
   */
  static async cleanupExpiredBookings() {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Fetch expired bookings
      const expiredBookings = await client.query(
        `
        SELECT id, show_id 
        FROM bookings 
        WHERE status = 'PENDING' AND expires_at < NOW()
        FOR UPDATE
        `
      );

      if (expiredBookings.rowCount === 0) {
        await client.query('COMMIT');
        return;
      }

      const expiredIds = expiredBookings.rows.map((r) => r.id);

      // Mark expired in database
      await client.query(
        "UPDATE bookings SET status = 'EXPIRED', updated_at = NOW() WHERE id = ANY($1)",
        [expiredIds]
      );

      // Fetch all seats locked by these expired bookings
      const seatsResult = await client.query(
        'SELECT booking_id, seat_id FROM booking_seats WHERE booking_id = ANY($1)',
        [expiredIds]
      );

      // Group seats by show_id to unlock and broadcast releases
      const showSeatsMap: Record<string, string[]> = {};
      
      for (const row of seatsResult.rows) {
        const booking = expiredBookings.rows.find((b) => b.id === row.booking_id);
        if (booking) {
          const sId = booking.show_id;
          if (!showSeatsMap[sId]) showSeatsMap[sId] = [];
          showSeatsMap[sId].push(row.seat_id);
        }
      }

      await client.query('COMMIT');

      // Release locks and broadcast
      for (const [showId, seatIds] of Object.entries(showSeatsMap)) {
        await LockService.forceReleaseLock(showId, seatIds);
        WebSocketService.broadcastSeatRelease(showId, seatIds);
        console.log(`Auto-cleaned ${seatIds.length} expired seat locks for show ${showId}.`);
      }
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error in background expired bookings cleanup:', err);
    } finally {
      client.release();
    }
  }
}
