import { Request, Response } from 'express';
import { pool } from '../config/db.js';
import { LockService } from '../services/lock.service.js';

export class MovieController {
  /**
   * Fetches all active movies. Optional query parameters: search, genre.
   */
  static async getAllMovies(req: Request, res: Response) {
    const { search, genre } = req.query;
    
    let query = 'SELECT * FROM movies WHERE active = true';
    const params: string[] = [];
    let paramIndex = 1;

    if (search) {
      query += ` AND (title ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (genre) {
      query += ` AND genre ILIKE $${paramIndex}`;
      params.push(`%${genre}%`);
      paramIndex++;
    }

    query += ' ORDER BY release_date DESC';

    try {
      const result = await pool.query(query, params);
      return res.status(200).json(result.rows);
    } catch (err) {
      console.error('Error fetching movies:', err);
      return res.status(500).json({ message: 'Internal server error fetching movies.' });
    }
  }

  /**
   * Fetches details of a single movie.
   */
  static async getMovieById(req: Request, res: Response) {
    const { id } = req.params;

    try {
      const result = await pool.query('SELECT * FROM movies WHERE id = $1', [id]);
      if (result.rowCount === 0) {
        return res.status(404).json({ message: 'Movie not found.' });
      }
      return res.status(200).json(result.rows[0]);
    } catch (err) {
      console.error('Error fetching movie details:', err);
      return res.status(500).json({ message: 'Internal server error fetching movie.' });
    }
  }

  /**
   * Fetches all shows for a specific movie, grouped by Theatre.
   */
  static async getMovieShows(req: Request, res: Response) {
    const { id } = req.params; // Movie ID
    const { date } = req.query; // Optional filter date (YYYY-MM-DD)

    let showQuery = `
      SELECT 
        s.id AS show_id,
        s.start_time,
        s.end_time,
        s.price,
        sc.id AS screen_id,
        sc.name AS screen_name,
        t.id AS theatre_id,
        t.name AS theatre_name,
        t.city AS theatre_city,
        t.address AS theatre_address
      FROM shows s
      JOIN screens sc ON s.screen_id = sc.id
      JOIN theatres t ON sc.theatre_id = t.id
      WHERE s.movie_id = $1 AND s.start_time >= NOW()
    `;
    const params: any[] = [id];

    if (date) {
      showQuery += ' AND DATE(s.start_time) = $2';
      params.push(date);
    }

    showQuery += ' ORDER BY t.name, s.start_time';

    try {
      const result = await pool.query(showQuery, params);

      // Group shows by Theatre
      const theatresMap: Record<string, any> = {};

      for (const row of result.rows) {
        const tId = row.theatre_id;
        if (!theatresMap[tId]) {
          theatresMap[tId] = {
            id: row.theatre_id,
            name: row.theatre_name,
            city: row.theatre_city,
            address: row.theatre_address,
            shows: [],
          };
        }

        theatresMap[tId].shows.push({
          id: row.show_id,
          startTime: row.start_time,
          endTime: row.end_time,
          price: parseFloat(row.price),
          screen: {
            id: row.screen_id,
            name: row.screen_name,
          },
        });
      }

      return res.status(200).json(Object.values(theatresMap));
    } catch (err) {
      console.error('Error fetching movie shows:', err);
      return res.status(500).json({ message: 'Internal server error fetching shows.' });
    }
  }

  /**
   * Fetches show details and the active real-time seat layout.
   */
  static async getShowLayout(req: Request, res: Response) {
    const { showId } = req.params;

    try {
      // 1. Get show, movie, and screen details
      const showResult = await pool.query(
        `
        SELECT 
          s.id AS show_id,
          s.start_time,
          s.end_time,
          s.price AS base_price,
          m.id AS movie_id,
          m.title AS movie_title,
          m.poster_url AS movie_poster,
          sc.id AS screen_id,
          sc.name AS screen_name,
          t.name AS theatre_name
        FROM shows s
        JOIN movies m ON s.movie_id = m.id
        JOIN screens sc ON s.screen_id = sc.id
        JOIN theatres t ON sc.theatre_id = t.id
        WHERE s.id = $1
        `,
        [showId]
      );

      if (showResult.rowCount === 0) {
        return res.status(404).json({ message: 'Show not found.' });
      }

      const showDetails = showResult.rows[0];

      // 2. Fetch all seats for the screen
      const seatsResult = await pool.query(
        `
        SELECT id, row_label, seat_number, type, price_multiplier
        FROM seats
        WHERE screen_id = $1
        ORDER BY row_label DESC, seat_number ASC
        `,
        [showDetails.screen_id]
      );

      // 3. Fetch all permanently booked seats for this show (CONFIRMED)
      const bookedSeatsResult = await pool.query(
        `
        SELECT bs.seat_id
        FROM booking_seats bs
        JOIN bookings b ON bs.booking_id = b.id
        WHERE b.show_id = $1 AND b.status = 'CONFIRMED'
        `,
        [showId]
      );

      const bookedSeatIdsSet = new Set(bookedSeatsResult.rows.map((r) => r.seat_id));

      // 4. Fetch dynamic temporary locks from Redis
      const redisLocks = await LockService.getLocksForShow(showId);

      // 5. Map seats with dynamic states (available, locked, booked)
      const seatsLayout = seatsResult.rows.map((seat) => {
        let status: 'available' | 'locked' | 'booked' = 'available';
        let lockedBy: string | null = null;
        let expiresAt: number | null = null;

        if (bookedSeatIdsSet.has(seat.id)) {
          status = 'booked';
        } else if (redisLocks[seat.id]) {
          status = 'locked';
          lockedBy = redisLocks[seat.id].userId;
          expiresAt = redisLocks[seat.id].expiresMs;
        }

        const seatPrice = parseFloat(showDetails.base_price) * parseFloat(seat.price_multiplier);

        return {
          id: seat.id,
          row: seat.row_label,
          number: seat.seat_number,
          type: seat.type,
          price: parseFloat(seatPrice.toFixed(2)),
          status,
          lockedBy,
          expiresAt,
        };
      });

      return res.status(200).json({
        show: {
          id: showDetails.show_id,
          startTime: showDetails.start_time,
          endTime: showDetails.end_time,
          movieTitle: showDetails.movie_title,
          moviePoster: showDetails.movie_poster,
          screenName: showDetails.screen_name,
          theatreName: showDetails.theatre_name,
          basePrice: parseFloat(showDetails.base_price),
        },
        seats: seatsLayout,
      });
    } catch (err) {
      console.error('Error fetching show layout:', err);
      return res.status(500).json({ message: 'Internal server error fetching layout.' });
    }
  }
}
