-- PostgreSQL Schema and Seed Data for BookMyShow

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE user_role AS ENUM ('USER', 'ADMIN');
CREATE TYPE booking_status AS ENUM ('PENDING', 'CONFIRMED', 'FAILED', 'EXPIRED');
CREATE TYPE seat_type AS ENUM ('STANDARD', 'PREMIUM', 'VIP');

-- Tables
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role DEFAULT 'USER',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE movies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    duration_minutes INTEGER NOT NULL,
    genre VARCHAR(100) NOT NULL,
    language VARCHAR(50) NOT NULL,
    rating VARCHAR(10) NOT NULL,
    poster_url TEXT,
    banner_url TEXT,
    release_date DATE,
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE theatres (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    city VARCHAR(100) NOT NULL,
    address TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE screens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    theatre_id UUID REFERENCES theatres(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    total_seats INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE seats (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    screen_id UUID REFERENCES screens(id) ON DELETE CASCADE,
    row_label VARCHAR(5) NOT NULL,
    seat_number INTEGER NOT NULL,
    type seat_type DEFAULT 'STANDARD',
    price_multiplier DECIMAL(3, 2) DEFAULT 1.00,
    UNIQUE (screen_id, row_label, seat_number)
);

CREATE TABLE shows (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    movie_id UUID REFERENCES movies(id) ON DELETE RESTRICT,
    screen_id UUID REFERENCES screens(id) ON DELETE CASCADE,
    start_time TIMESTAMP WITH TIME ZONE NOT NULL,
    end_time TIMESTAMP WITH TIME ZONE NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    show_id UUID REFERENCES shows(id) ON DELETE RESTRICT,
    total_amount DECIMAL(10, 2) NOT NULL,
    status booking_status DEFAULT 'PENDING',
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE booking_seats (
    booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
    seat_id UUID REFERENCES seats(id) ON DELETE RESTRICT,
    PRIMARY KEY (booking_id, seat_id)
);

-- Performance Indexes
CREATE INDEX idx_shows_movie_id ON shows(movie_id);
CREATE INDEX idx_shows_start_time ON shows(start_time);
CREATE INDEX idx_seats_screen_id ON seats(screen_id);
CREATE INDEX idx_bookings_user_id ON bookings(user_id);
CREATE INDEX idx_bookings_show_id ON bookings(show_id);

-- --- SEED MOCK DATA ---

-- Users (password: "password123" for both)
-- Bcrypt hash generated for: "password123"
INSERT INTO users (id, name, email, password_hash, role) VALUES
('a3c9f280-4d3f-4e08-ba90-50d4d3b66d48', 'Admin User', 'admin@bookmyshow.com', '$2a$10$6i6MWhKjVw2n21XvQ.oD7.rL5k0j11K.VbW2G/8Qj82.3jB/C1cKi', 'ADMIN'),
('b5f8c320-1a2b-3c4d-5e6f-7a8b9c0d1e2f', 'Jane Doe', 'jane@bookmyshow.com', '$2a$10$6i6MWhKjVw2n21XvQ.oD7.rL5k0j11K.VbW2G/8Qj82.3jB/C1cKi', 'USER');

-- Movies
INSERT INTO movies (id, title, description, duration_minutes, genre, language, rating, poster_url, banner_url, release_date) VALUES
('d2c6e390-1c2d-3e4f-5a6b-7c8d9e0f1a2b', 'Dune: Part Two', 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.', 166, 'Sci-Fi, Action, Adventure', 'English', 'PG-13', 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=500&auto=format&fit=crop&q=80', 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=1200&auto=format&fit=crop&q=80', CURRENT_DATE - INTERVAL '15 days'),
('e3d7f4a0-2d3e-4f5a-6b7c-8d9e0f1a2b3c', 'Oppenheimer', 'The story of American scientist J. Robert Oppenheimer and his role in the development of the atomic bomb.', 180, 'Biography, Drama, History', 'English', 'R', 'https://images.unsplash.com/photo-1440404653325-ab127d49abc1?w=500&auto=format&fit=crop&q=80', 'https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=1200&auto=format&fit=crop&q=80', CURRENT_DATE - INTERVAL '90 days'),
('f4e8a5b0-3e4f-5a6b-7c8d-9e0f1a2b3c4d', 'Interstellar', 'A team of explorers travel through a wormhole in space in an attempt to ensure humanity''s survival.', 169, 'Sci-Fi, Drama, Adventure', 'English', 'PG-13', 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=500&auto=format&fit=crop&q=80', 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=1200&auto=format&fit=crop&q=80', CURRENT_DATE - INTERVAL '3000 days');

-- Theatres
INSERT INTO theatres (id, name, city, address) VALUES
('9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d', 'PVR Cinemas, Nexus Mall', 'Bangalore', '5th Block, Koramangala, Bangalore - 560095'),
('8b7c6d5e-4f3a-2b1c-0d9e-8f7a6b5c4d3e', 'INOX, Galleria Mall', 'Bangalore', 'Yelahanka, Bangalore - 560064');

-- Screens
INSERT INTO screens (id, theatre_id, name, total_seats) VALUES
('7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f', '9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d', 'Audi 1', 96),
('6d5e4f3a-2b1c-0d9e-8f7a-6b5c4d3e2f1a', '9a8b7c6d-5e4f-3a2b-1c0d-9e8f7a6b5c4d', 'Audi 2', 96),
('5e4f3a2b-1c0d-9e8f-7a6b-5c4d3e2f1a0b', '8b7c6d5e-4f3a-2b1c-0d9e-8f7a6b5c4d3e', 'Audi 1', 96);

-- Seats Seeding Helper:
-- screen 1: 96 seats (A to H, 1-12)
-- Rows A-D: STANDARD (Multiplier 1.0)
-- Rows E-G: PREMIUM (Multiplier 1.4)
-- Row H: VIP (Multiplier 2.0)

-- We will generate seats dynamically using a PL/pgSQL loop or simple SQL. Let's do simple SQL generation.
DO $$
DECLARE
    s_id UUID;
    r CHAR;
    n INT;
    st seat_type;
    mult DECIMAL(3,2);
BEGIN
    FOR s_id IN SELECT id FROM screens LOOP
        FOR r IN SELECT unnest(ARRAY['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) LOOP
            -- Determine seat type based on row
            IF r IN ('A', 'B', 'C', 'D') THEN
                st := 'STANDARD';
                mult := 1.00;
            ELSIF r IN ('E', 'F', 'G') THEN
                st := 'PREMIUM';
                mult := 1.40;
            ELSE
                st := 'VIP';
                mult := 2.00;
            END IF;

            FOR n IN 1..12 LOOP
                INSERT INTO seats (screen_id, row_label, seat_number, type, price_multiplier)
                VALUES (s_id, r, n, st, mult);
            END LOOP;
        END LOOP;
    END LOOP;
END $$;

-- Shows (Dynamic dates relative to CURRENT_DATE so they are always active!)
-- Show 1: Dune in Theatre 1, Audi 1 today at 2 PM
INSERT INTO shows (id, movie_id, screen_id, start_time, end_time, price) VALUES
('11111111-1111-1111-1111-111111111111', 'd2c6e390-1c2d-3e4f-5a6b-7c8d9e0f1a2b', '7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f', CURRENT_DATE + TIME '14:00:00', CURRENT_DATE + TIME '16:46:00', 250.00),
-- Show 2: Dune in Theatre 1, Audi 1 today at 7 PM
('22222222-2222-2222-2222-222222222222', 'd2c6e390-1c2d-3e4f-5a6b-7c8d9e0f1a2b', '7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f', CURRENT_DATE + TIME '19:00:00', CURRENT_DATE + TIME '21:46:00', 300.00),
-- Show 3: Oppenheimer in Theatre 1, Audi 2 today at 3 PM
('33333333-3333-3333-3333-333333333333', 'e3d7f4a0-2d3e-4f5a-6b7c-8d9e0f1a2b3c', '6d5e4f3a-2b1c-0d9e-8f7a-6b5c4d3e2f1a', CURRENT_DATE + TIME '15:00:00', CURRENT_DATE + TIME '18:00:00', 220.00),
-- Show 4: Interstellar in Theatre 2, Audi 1 today at 8:30 PM
('44444444-4444-4444-4444-444444444444', 'f4e8a5b0-3e4f-5a6b-7c8d-9e0f1a2b3c4d', '5e4f3a2b-1c0d-9e8f-7a6b-5c4d3e2f1a0b', CURRENT_DATE + TIME '20:30:00', CURRENT_DATE + TIME '23:19:00', 200.00);

-- Pre-book a couple of seats for Show 1 (Dune at 2 PM) so the user sees some seats are already taken
-- Book A-5, A-6 for Show 1 by Jane Doe
INSERT INTO bookings (id, user_id, show_id, total_amount, status, expires_at) VALUES
('99999999-9999-9999-9999-999999999999', 'b5f8c320-1a2b-3c4d-5e6f-7a8b9c0d1e2f', '11111111-1111-1111-1111-111111111111', 500.00, 'CONFIRMED', CURRENT_DATE + TIME '14:00:00');

INSERT INTO booking_seats (booking_id, seat_id)
SELECT '99999999-9999-9999-9999-999999999999', id FROM seats
WHERE screen_id = '7c6d5e4f-3a2b-1c0d-9e8f-7a6b5c4d3e2f'
AND row_label = 'A' AND seat_number IN (5, 6);
