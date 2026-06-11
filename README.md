# Real-Time Movie Ticket Booking Platform (BookMyShow RT)

This is a production-grade, highly scalable full-stack movie ticket booking platform inspired by **BookMyShow**. It features a modern, enterprise-level real-time seat reservation architecture engineered to handle thousands of concurrent users safely, preventing double-bookings and maintaining seat consistency through atomic locks (Redis Lua scripts) and robust PostgreSQL database transactions.

---

## 🛠️ Technology Stack & Architecture

- **Frontend**: React / Next.js (App Router, Custom HSL Vanilla CSS, Context APIs, dynamic SVGs).
- **Backend API & WebSocket Server**: Node.js, Express, TypeScript, Socket.IO.
- **Relational Storage**: PostgreSQL.
- **Distributed Cache & Locking**: Redis (Lua-scripted transactional controls, TTL-based expiring locks).
- **Orchestration**: Docker & Docker Compose.

---

## 🚀 Concurrency & Seat-Locking Strategy

To prevent double bookings and race conditions when multiple users attempt to lock the exact same seat at the exact same millisecond:

```
[User Click] ──> [Express REST Request] ──> [Atomic Redis Lua Lock (10m TTL)]
                                                       │
                                                 (Success?)
                                            /                  \
                                         [Yes]                 [No]
                                          /                      \
                     [Pending DB Booking & Seat Maps]     [HTTP 409: Already Locked]
                                    │
                         [Secure Card Payment]
                                    │
                             (Succeeds?)
                            /           \
                         [Yes]          [No]
                          /                \
     [DB Transaction: COMMIT Status]      [DB Transaction: ROLLBACK Status]
     [Postgres Row Lock: FOR UPDATE]      [Delete Redis Locks]
     [Delete Redis Locks]                 [Broadcast WS: 'seats_released']
     [Broadcast WS: 'seats_booked']
```

### 1. High-Speed Atomic Memory Lock (Redis Lua)
Checking and inserting locks directly into a relational database creates significant transactional overhead. Instead, we use an in-memory Redis lock.
To prevent race conditions during multi-seat locks, we execute a single-threaded **Redis Lua script** which verifies the availability of all requested seats and locks them in one atomic transaction:
```lua
-- First, checks if any seat is already locked
for i = 4, #ARGV do
    local key = "lock:show:" .. ARGV[1] .. ":seat:" .. ARGV[i]
    if redis.call("EXISTS", key) == 1 then return 0 end -- Rejects lock
end
-- Locks all seats atomically
for i = 4, #ARGV do
    local key = "lock:show:" .. ARGV[1] .. ":seat:" .. ARGV[i]
    redis.call("SET", key, ARGV[2], "PX", tonumber(ARGV[3]))
end
return 1
```

### 2. Pessimistic Row Locking Guard (PostgreSQL `FOR UPDATE`)
Even if dynamic cache layers are bypassed, database consistency is guaranteed at the relational model layer. When checkout payments are submitted, we run an isolated SQL transaction that utilizes row locking to prevent state mutation during validation:
```sql
SELECT id, status, expires_at FROM bookings WHERE id = $1 FOR UPDATE;
```
If payment fails or if the 10-minute lock window has lapsed, transaction mutations are safely rolled back and seats are released back to the general pool.

---

## 📡 WebSockets Event Flow

Real-time synchronization uses `Socket.IO` rooms scoped per-show (`room:show:{showId}`).

| Event Name | Source | Payload | Description |
| :--- | :--- | :--- | :--- |
| `join_show` | Client | `{ showId }` | Joins the room for a specific show layout. |
| `seats_locked` | Server | `{ showId, seatIds, userId, expiresAt }` | Broadcasts that seats are temporarily locked. |
| `seats_released` | Server | `{ showId, seatIds }` | Broadcasts when locks expire or are voluntarily released. |
| `seats_booked` | Server | `{ showId, seatIds }` | Broadcasts when booking is completed. |
| `active_viewers` | Server | `{ showId, count }` | Broadcasts active visitor count viewing the layout. |

---

## 🗂️ Database Schema Relationships

```
+------------+        +-------------+        +------------+
|   users    | ------ |  bookings   | ------ |   shows    |
+------------+        +-------------+        +------------+
                             |                     |
                      +-------------+        +------------+
                      |booking_seats|        |   movies   |
                      +-------------+        +------------+
                             |
                      +-------------+        +------------+
                      |    seats    | ------ |  theatres  |
                      +-------------+        +------------+
```

---

## 🏃 Setup & Running Guide (Docker Compose)

Ensure you have **Docker** and **Docker Compose** installed on your system.

### Step 1: Clone and Start Containers
From the root project directory (where `docker-compose.yml` resides), execute:
```bash
docker-compose up --build
```
This single command automatically pulls base alpine packages, compiles backend TypeScript codes, bundles next.js assets, stands up Postgres tables using `database/init.sql`, boots up Redis, and binds networking ports.

- **Frontend**: [http://localhost:3000](http://localhost:3000)
- **Backend API**: [http://localhost:5000](http://localhost:5000)
- **Postgres Database**: Port `5432`
- **Redis Cache**: Port `6379`

### Step 2: Access Platform Profiles
To immediately explore all flows (seat grid selectors, lock timers, payment gateways, admin consoles, and sales bar charts), use these pre-seeded accounts:

#### 1. Standard Client Profile
- **Email**: `jane@bookmyshow.com`
- **Password**: `password123`

#### 2. Platform Administrator Profile (Unlocks Admin Dashboard)
- **Email**: `admin@bookmyshow.com`
- **Password**: `password123`

---

## 🧪 Simulated Testing Vectors

1. **Successful Booking**: Login as Jane, navigate to a show (e.g. *Dune: Part Two* at 2 PM), select seats, reserve, and enter standard credit details. Confirm successful ticket generation with custom SVG QR code scanner details.
2. **Locked Seats Indication**: Lock seats on one tab/browser. Open another browser / incognito tab under a different profile. Observe those seats immediately turn **Red (Locked)** on the incognito grid without page reloading.
3. **Session Expiration Lock Reclaim**: Reserve seats, go to the payment screen, and let the 10-minute timer expire (or wait out the cleanup job cycle). The application will cleanly revoke reservations, reset Redis keys, and return seats to the "Available" pool.
4. **Checkout Payment Failure**: In the card field, enter card number starting with `4000 0000 0000 0000` (e.g. `4000 0000 0000 0000`). Submit checkout. Observe the bank gateway simulation trigger transaction failures, updating SQL records to `FAILED`, deleting Redis locks, and broadcasting seat releases.
