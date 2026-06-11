import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

const databaseUrl = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/bookmyshow';

// --- IN-MEMORY MOCK DATABASE STATE ---
const users = [
  { id: 'a3c9f280-4d3f-4e08-ba90-50d4d3b66d48', name: 'Admin User', email: 'admin@bookmyshow.com', password_hash: '$2a$10$6i6MWhKjVw2n21XvQ.oD7.rL5k0j11K.VbW2G/8Qj82.3jB/C1cKi', role: 'ADMIN', created_at: new Date() },
  { id: 'b5f8c320-1a2b-3c4d-5e6f-7a8b9c0d1e2f', name: 'Jane Doe', email: 'jane@bookmyshow.com', password_hash: '$2a$10$6i6MWhKjVw2n21XvQ.oD7.rL5k0j11K.VbW2G/8Qj82.3jB/C1cKi', role: 'USER', created_at: new Date() }
];

const movies = [
  { id: 'd2c6e390-1c2d-3e4f-5a6b-7c8d9e0f1a2b', title: 'Dune: Part Two', description: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.', duration_minutes: 166, genre: 'Sci-Fi, Action, Adventure', language: 'English', rating: 'PG-13', poster_url: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&auto=format&fit=crop&q=80', banner_url: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=1200&auto=format&fit=crop&q=80', release_date: new Date(), active: true },
  { id: 'e3d7f4a0-2d3e-4f5a-6b7c-8d9e0f1a2b3c', title: 'Oppenheimer', description: 'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.', duration_minutes: 180, genre: 'Biography, Drama, History', language: 'English', rating: 'R', poster_url: 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=500&auto=format&fit=crop&q=80', banner_url: 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200&auto=format&fit=crop&q=80', release_date: new Date(), active: true },
  { id: 'f4e8a5b0-3e4f-5a6b-7c8d-9e0f1a2b3c4d', title: 'Interstellar', description: 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity\'s survival.', duration_minutes: 169, genre: 'Sci-Fi, Drama, Adventure', language: 'English', rating: 'PG-13', poster_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=500&auto=format&fit=crop&q=80', banner_url: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1200&auto=format&fit=crop&q=80', release_date: new Date(), active: true }
];

const theatres = [
  { id: '9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d', name: 'PVR Cinemas, Nexus Mall', city: 'Bangalore', address: '5th Block, Koramangala, Bangalore - 560095' },
  { id: '8b7c6d5e-4f3a-2b1c-0d9e-8f7a6b5c4d3e', name: 'INOX, Galleria Mall', city: 'Bangalore', address: 'Yelahanka, Bangalore - 560064' }
];

const screens = [
  { id: '7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f', theatre_id: '9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d', name: 'Audi 1', total_seats: 96 },
  { id: '6d5e4f3a-2b1c-0d9e-8f7a-6b5c4d3e2f1a', theatre_id: '9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d', name: 'Audi 2', total_seats: 96 },
  { id: '5e4f3a2b-1c0d-9e8f-7a6b-5c4d3e2f1a0b', theatre_id: '8b7c6d5e-4f3a-2b1c-0d9e-8f7a6b5c4d3e', name: 'Audi 1', total_seats: 96 }
];

const seats: any[] = [];
for (const screen of screens) {
  const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
  for (const r of rows) {
    const isStandard = ['A', 'B', 'C', 'D'].includes(r);
    const isPremium = ['E', 'F', 'G'].includes(r);
    const type = isStandard ? 'STANDARD' : isPremium ? 'PREMIUM' : 'VIP';
    const price_multiplier = isStandard ? 1.00 : isPremium ? 1.40 : 2.00;

    for (let n = 1; n <= 12; n++) {
      seats.push({
        id: `seat-${screen.id}-${r}-${n}`,
        screen_id: screen.id,
        row_label: r,
        seat_number: n,
        type,
        price_multiplier
      });
    }
  }
}

const getShowTime = (hours: number) => {
  const d = new Date();
  d.setHours(hours, 0, 0, 0);
  return d;
};

const shows = [
  { id: '11111111-1111-1111-1111-111111111111', movie_id: 'd2c6e390-1c2d-3e4f-5a6b-7c8d9e0f1a2b', screen_id: '7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f', start_time: getShowTime(14), end_time: getShowTime(17), price: 250.00 },
  { id: '22222222-2222-2222-2222-222222222222', movie_id: 'd2c6e390-1c2d-3e4f-5a6b-7c8d9e0f1a2b', screen_id: '7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f', start_time: getShowTime(19), end_time: getShowTime(22), price: 300.00 },
  { id: '33333333-3333-3333-3333-333333333333', movie_id: 'e3d7f4a0-2d3e-4f5a-6b7c-8d9e0f1a2b3c', screen_id: '6d5e4f3a-2b1c-0d9e-8f7a-6b5c4d3e2f1a', start_time: getShowTime(15), end_time: getShowTime(18), price: 220.00 },
  { id: '44444444-4444-4444-4444-444444444444', movie_id: 'f4e8a5b0-3e4f-5a6b-7c8d-9e0f1a2b3c4d', screen_id: '5e4f3a2b-1c0d-9e8f-7a6b-5c4d3e2f1a0b', start_time: getShowTime(20), end_time: getShowTime(23), price: 200.00 }
];

const bookings: any[] = [
  { id: '99999999-9999-9999-9999-999999999999', user_id: 'b5f8c320-1a2b-3c4d-5e6f-7a8b9c0d1e2f', show_id: '11111111-1111-1111-1111-111111111111', total_amount: 500.00, status: 'CONFIRMED', expires_at: new Date(Date.now() + 86400000), created_at: new Date(), updated_at: new Date() }
];

const booking_seats: any[] = [
  { booking_id: '99999999-9999-9999-9999-999999999999', seat_id: 'seat-7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f-A-5' },
  { booking_id: '99999999-9999-9999-9999-999999999999', seat_id: 'seat-7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f-A-6' }
];

// --- STATEFUL IN-MEMORY POSTGRES MOCK ---
class MockPool {
  async query(sql: string, params: any[] = []) {
    const cleanSql = sql.replace(/\s+/g, ' ').trim();

    if (cleanSql.includes('SELECT id FROM users WHERE email = $1')) {
      const email = params[0].toLowerCase();
      const match = users.find(u => u.email === email);
      return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
    }

    if (cleanSql.includes('SELECT id, name, email, password_hash, role FROM users WHERE email = $1')) {
      const email = params[0].toLowerCase();
      const match = users.find(u => u.email === email);
      return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
    }

    if (cleanSql.includes('SELECT id, name, email, role FROM users WHERE id = $1')) {
      const match = users.find(u => u.id === params[0]);
      return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
    }

    if (cleanSql.includes('INSERT INTO users')) {
      const id = `user-${Math.random().toString(36).substring(2)}`;
      const newUser = {
        id,
        name: params[0],
        email: params[1],
        password_hash: params[2],
        role: params[3] || 'USER',
        created_at: new Date()
      };
      users.push(newUser);
      return { rows: [newUser], rowCount: 1 };
    }

    if (cleanSql.includes('SELECT * FROM movies WHERE active = true')) {
      let filtered = [...movies];
      if (params.length > 0) {
        const queryTerm = params[0]?.replace(/%/g, '').toLowerCase();
        if (queryTerm) {
          filtered = filtered.filter(m => m.title.toLowerCase().includes(queryTerm) || m.description.toLowerCase().includes(queryTerm));
        }
      }
      return { rows: filtered, rowCount: filtered.length };
    }

    if (cleanSql.includes('SELECT * FROM movies WHERE id = $1')) {
      const match = movies.find(m => m.id === params[0]);
      return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
    }

    if (cleanSql.includes('FROM shows s') && cleanSql.includes('s.movie_id = $1')) {
      const mId = params[0];
      const matchShows = shows.filter(s => s.movie_id === mId);
      const rows = matchShows.map(s => {
        const screen = screens.find(sc => sc.id === s.screen_id);
        const theatre = theatres.find(t => t.id === screen?.theatre_id);
        return {
          show_id: s.id,
          start_time: s.start_time,
          end_time: s.end_time,
          price: s.price,
          screen_id: s.screen_id,
          screen_name: screen?.name || 'Screen',
          theatre_id: theatre?.id,
          theatre_name: theatre?.name || 'Theatre',
          theatre_city: theatre?.city || 'Bangalore',
          theatre_address: theatre?.address || 'Address'
        };
      });
      return { rows, rowCount: rows.length };
    }

    if (cleanSql.includes('FROM shows s') && cleanSql.includes('s.id = $1')) {
      const sId = params[0];
      const s = shows.find(sh => sh.id === sId);
      if (!s) return { rows: [], rowCount: 0 };
      const m = movies.find(mv => mv.id === s.movie_id);
      const sc = screens.find(scr => scr.id === s.screen_id);
      const t = theatres.find(th => th.id === sc?.theatre_id);
      return {
        rows: [{
          show_id: s.id,
          start_time: s.start_time,
          end_time: s.end_time,
          price: s.price,
          movie_id: s.movie_id,
          movie_title: m?.title || 'Movie',
          movie_poster: m?.poster_url || '',
          screen_id: s.screen_id,
          screen_name: sc?.name || 'Screen',
          theatre_name: t?.name || 'Theatre'
        }],
        rowCount: 1
      };
    }

    if (cleanSql.includes('FROM seats') && cleanSql.includes('screen_id = $1')) {
      const match = seats.filter(s => s.screen_id === params[0]);
      return { rows: match, rowCount: match.length };
    }

    if (cleanSql.includes('FROM booking_seats bs') && cleanSql.includes("status = 'CONFIRMED'") && !cleanSql.includes('bs.seat_id = ANY($2)')) {
      const sId = params[0];
      const confirmedBookings = bookings.filter(b => b.show_id === sId && b.status === 'CONFIRMED');
      const bIds = confirmedBookings.map(b => b.id);
      const matchSeats = booking_seats.filter(bs => bIds.includes(bs.booking_id));
      return { rows: matchSeats, rowCount: matchSeats.length };
    }

    if (cleanSql.includes('FROM booking_seats bs') && cleanSql.includes("status = 'CONFIRMED'") && cleanSql.includes('bs.seat_id = ANY($2)')) {
      const sId = params[0];
      const seatIds = params[1] as string[];
      const confirmedBookings = bookings.filter(b => b.show_id === sId && b.status === 'CONFIRMED');
      const bIds = confirmedBookings.map(b => b.id);
      const matchSeats = booking_seats.filter(bs => bIds.includes(bs.booking_id) && seatIds.includes(bs.seat_id));
      return { rows: matchSeats, rowCount: matchSeats.length };
    }

    if (cleanSql.includes('SELECT price FROM shows WHERE id = $1')) {
      const match = shows.find(s => s.id === params[0]);
      return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
    }

    if (cleanSql.includes('SELECT id, price_multiplier FROM seats WHERE id = ANY($1)')) {
      const ids = params[0] as string[];
      const matches = seats.filter(s => ids.includes(s.id));
      return { rows: matches, rowCount: matches.length };
    }

    if (cleanSql.includes('INSERT INTO bookings')) {
      const id = `booking-${Math.random().toString(36).substring(2)}`;
      const newBooking = {
        id,
        user_id: params[0],
        show_id: params[1],
        total_amount: params[2],
        status: params[3] || 'PENDING',
        expires_at: params[4],
        created_at: new Date(),
        updated_at: new Date()
      };
      bookings.push(newBooking);
      return { rows: [newBooking], rowCount: 1 };
    }

    if (cleanSql.includes('INSERT INTO booking_seats')) {
      const newBS = {
        booking_id: params[0],
        seat_id: params[1]
      };
      booking_seats.push(newBS);
      return { rows: [newBS], rowCount: 1 };
    }

    if (cleanSql.includes('FROM bookings WHERE id = $1')) {
      const match = bookings.find(b => b.id === params[0]);
      return { rows: match ? [match] : [], rowCount: match ? 1 : 0 };
    }

    if (cleanSql.includes('UPDATE bookings SET status =')) {
      let status = '';
      let bId = '';
      if (cleanSql.includes("status = 'EXPIRED'")) {
        status = 'EXPIRED';
        bId = params[0];
      } else if (cleanSql.includes("status = 'FAILED'")) {
        status = 'FAILED';
        bId = params[0];
      } else if (cleanSql.includes("status = 'CONFIRMED'")) {
        status = 'CONFIRMED';
        bId = params[0];
      } else {
        status = params[0];
        bId = params[1];
      }
      
      const idx = bookings.findIndex(b => b.id === bId);
      if (idx !== -1) {
        bookings[idx].status = status as any;
        bookings[idx].updated_at = new Date();
      }
      return { rows: [], rowCount: 1 };
    }

    if (cleanSql.includes('FROM booking_seats bs JOIN seats s') && cleanSql.includes('booking_id = $1')) {
      const bId = params[0];
      const matchBS = booking_seats.filter(bs => bs.booking_id === bId);
      const rows = matchBS.map(bs => {
        const s = seats.find(se => se.id === bs.seat_id);
        return {
          seat_id: bs.seat_id,
          row_label: s?.row_label || 'A',
          seat_number: s?.seat_number || 1
        };
      });
      return { rows, rowCount: rows.length };
    }

    if (cleanSql.includes('FROM shows s JOIN movies m') && cleanSql.includes('s.id = $1')) {
      const sId = params[0];
      const s = shows.find(sh => sh.id === sId);
      if (!s) return { rows: [], rowCount: 0 };
      const m = movies.find(mv => mv.id === s.movie_id);
      const sc = screens.find(scr => scr.id === s.screen_id);
      const t = theatres.find(th => th.id === sc?.theatre_id);
      return {
        rows: [{
          start_time: s.start_time,
          movie_title: m?.title || 'Movie',
          theatre_name: t?.name || 'Theatre',
          screen_name: sc?.name || 'Audi'
        }],
        rowCount: 1
      };
    }

    if (cleanSql.includes('FROM bookings b') && cleanSql.includes('b.user_id = $1')) {
      const uId = params[0];
      const matchBookings = bookings.filter(b => b.user_id === uId);
      const rows = matchBookings.map(b => {
        const s = shows.find(sh => sh.id === b.show_id);
        const m = movies.find(mv => mv.id === s?.movie_id);
        const sc = screens.find(scr => scr.id === s?.screen_id);
        const t = theatres.find(th => th.id === sc?.theatre_id);
        const matchBS = booking_seats.filter(bs => bs.booking_id === b.id);
        const seatsLabel = matchBS.map(bs => {
          const se = seats.find(s => s.id === bs.seat_id);
          return se ? `${se.row_label}-${se.seat_number}` : '';
        }).filter(Boolean).join(', ');

        return {
          booking_id: b.id,
          total_amount: b.total_amount,
          status: b.status,
          created_at: b.created_at,
          start_time: s?.start_time || new Date(),
          movie_title: m?.title || 'Movie',
          movie_poster: m?.poster_url || '',
          theatre_name: t?.name || 'Theatre',
          screen_name: sc?.name || 'Audi',
          seats: seatsLabel
        };
      });
      return { rows, rowCount: rows.length };
    }

    if (cleanSql.includes('SELECT (SELECT COUNT(*) FROM bookings WHERE status = \'CONFIRMED\')')) {
      const ticketsSold = bookings.filter(b => b.status === 'CONFIRMED').length;
      const totalRevenue = bookings.filter(b => b.status === 'CONFIRMED').reduce((acc, b) => acc + Number(b.total_amount), 0);
      const activeMovies = movies.filter(m => m.active).length;
      const upcomingShows = shows.length;
      return {
        rows: [{
          tickets_sold: ticketsSold,
          total_revenue: totalRevenue,
          active_movies: activeMovies,
          upcoming_shows: upcomingShows
        }],
        rowCount: 1
      };
    }

    if (cleanSql.includes('SELECT m.title AS label') && cleanSql.includes('GROUP BY m.title')) {
      const matchRevenues = movies.map(m => {
        const movieShows = shows.filter(s => s.movie_id === m.id).map(s => s.id);
        const confirmedBookings = bookings.filter(b => b.status === 'CONFIRMED' && movieShows.includes(b.show_id));
        const total = confirmedBookings.reduce((acc, b) => acc + Number(b.total_amount), 0);
        return { label: m.title, value: total };
      });
      return { rows: matchRevenues, rowCount: matchRevenues.length };
    }

    if (cleanSql.includes('FROM bookings b JOIN users u') && cleanSql.includes('ORDER BY b.created_at DESC LIMIT 10')) {
      const recent = [...bookings].sort((a, b) => b.created_at.getTime() - a.created_at.getTime()).slice(0, 10);
      const rows = recent.map(b => {
        const u = users.find(usr => usr.id === b.user_id);
        const s = shows.find(sh => sh.id === b.show_id);
        const m = movies.find(mv => mv.id === s?.movie_id);
        return {
          id: b.id,
          user_name: u?.name || 'User',
          movie_title: m?.title || 'Movie',
          total_amount: b.total_amount,
          status: b.status,
          created_at: b.created_at
        };
      });
      return { rows, rowCount: rows.length };
    }

    if (cleanSql.includes("status = 'PENDING' AND expires_at < NOW()")) {
      const now = new Date();
      const expired = bookings.filter(b => b.status === 'PENDING' && new Date(b.expires_at) < now);
      return { rows: expired, rowCount: expired.length };
    }

    if (cleanSql.includes("UPDATE bookings SET status = 'EXPIRED'") && cleanSql.includes('id = ANY($1)')) {
      const ids = params[0] as string[];
      for (const id of ids) {
        const idx = bookings.findIndex(b => b.id === id);
        if (idx !== -1) {
          bookings[idx].status = 'EXPIRED';
          bookings[idx].updated_at = new Date();
        }
      }
      return { rows: [], rowCount: ids.length };
    }

    if (cleanSql.includes('SELECT booking_id, seat_id FROM booking_seats WHERE booking_id = ANY($1)')) {
      const ids = params[0] as string[];
      const matches = booking_seats.filter(bs => ids.includes(bs.booking_id));
      return { rows: matches, rowCount: matches.length };
    }

    return { rows: [], rowCount: 0 };
  }

  async connect() {
    return this;
  }
  async release() {}
  async queryTransaction(fn: (client: MockPool) => Promise<any>) {
    return fn(this);
  }
  on() {}
}

const mockPoolInstance = new MockPool();

// Dynamic conditional wrapper around standard pool
let activePool: any;
let isMockActive = false;

try {
  const realPool = new Pool({
    connectionString: databaseUrl,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 1500,
  });

  // Intercept pool events to catch runtime database errors
  realPool.on('error', (err) => {
    if (!isMockActive) {
      console.log('⚠️ [DATABASE] Live SQL Connection failed. Seamlessly shifting to in-memory fallback databases.');
      isMockActive = true;
    }
  });

  activePool = {
    async query(sql: string, params: any[] = []) {
      if (isMockActive) {
        return mockPoolInstance.query(sql, params);
      }
      try {
        return await realPool.query(sql, params);
      } catch (err: any) {
        if (err.code === 'ECONNREFUSED' || err.message.includes('connect')) {
          if (!isMockActive) {
            console.log('⚠️ [DATABASE] Connection failed. Fallback to in-memory datasets active.');
            isMockActive = true;
          }
          return mockPoolInstance.query(sql, params);
        }
        throw err;
      }
    },
    async connect() {
      if (isMockActive) {
        return mockPoolInstance;
      }
      try {
        return await realPool.connect();
      } catch (err: any) {
        if (!isMockActive) {
          console.log('⚠️ [DATABASE] Connection failed. Fallback to in-memory datasets active.');
          isMockActive = true;
        }
        return mockPoolInstance;
      }
    },
    on(event: string, fn: any) {
      if (!isMockActive) {
        realPool.on(event as any, fn);
      }
    }
  };
} catch (e) {
  console.log('⚠️ [DATABASE] Failed to initialize standard pool. Running 100% in-memory fallback modes.');
  isMockActive = true;
  activePool = mockPoolInstance;
}

export const pool = activePool;
