import { redis } from '../config/redis.js';

export class LockService {
  /**
   * Atomically acquires 10-minute locks for a set of seats.
   * Uses an atomic Lua script to ensure all-or-nothing locking under heavy traffic.
   */
  static async acquireLock(
    showId: string,
    seatIds: string[],
    userId: string,
    ttlMs: number = 600000 // Default 10 minutes (600,000ms)
  ): Promise<boolean> {
    if (seatIds.length === 0) return true;

    // Define the Lua script
    const lockScript = `
      local showId = ARGV[1]
      local userId = ARGV[2]
      local ttl = tonumber(ARGV[3])
      
      -- Check if any of the seats are already locked
      for i = 4, #ARGV do
          local seatId = ARGV[i]
          local key = "lock:show:" .. showId .. ":seat:" .. seatId
          if redis.call("EXISTS", key) == 1 then
              return 0 -- At least one seat is already locked
          end
      end
      
      -- Lock all seats if none are locked
      for i = 4, #ARGV do
          local seatId = ARGV[i]
          local key = "lock:show:" .. showId .. ":seat:" .. seatId
          redis.call("SET", key, userId, "PX", ttl)
      end
      
      return 1 -- Successfully locked all seats
    `;

    // Execute Lua script in ioredis
    const keys: string[] = []; // Lua parameters are all passed as arguments to simplify
    const args = [showId, userId, ttlMs.toString(), ...seatIds];

    const result = await redis.eval(lockScript, keys.length, ...keys, ...args);
    return result === 1;
  }

  /**
   * Atomically releases locks for a list of seats.
   * Ensures that a user can only release locks they actually own.
   */
  static async releaseLock(
    showId: string,
    seatIds: string[],
    userId: string
  ): Promise<number> {
    if (seatIds.length === 0) return 0;

    const releaseScript = `
      local showId = ARGV[1]
      local userId = ARGV[2]
      local releasedCount = 0
      
      for i = 3, #ARGV do
          local seatId = ARGV[i]
          local key = "lock:show:" .. showId .. ":seat:" .. seatId
          if redis.call("GET", key) == userId then
              redis.call("DEL", key)
              releasedCount = releasedCount + 1
          end
      end
      
      return releasedCount
    `;

    const keys: string[] = [];
    const args = [showId, userId, ...seatIds];

    const result = await redis.eval(releaseScript, keys.length, ...keys, ...args);
    return Number(result);
  }

  /**
   * Retrieves active locks for a specific show.
   * Returns a map of seatId -> { userId, expiresAt }
   */
  static async getLocksForShow(showId: string): Promise<Record<string, { userId: string; expiresMs: number }>> {
    // Scan or gather keys matching: lock:show:{showId}:seat:*
    const pattern = `lock:show:${showId}:seat:*`;
    const keys = await redis.keys(pattern);
    const locks: Record<string, { userId: string; expiresMs: number }> = {};

    for (const key of keys) {
      const seatId = key.split(':').pop();
      if (seatId) {
        const userId = await redis.get(key);
        const pttl = await redis.pttl(key); // Time to live in ms
        if (userId && pttl > 0) {
          locks[seatId] = {
            userId,
            expiresMs: Date.now() + pttl,
          };
        }
      }
    }

    return locks;
  }

  /**
   * Force releases seats irrespective of owner. (Useful when confirming payment or system admin tasks)
   */
  static async forceReleaseLock(showId: string, seatIds: string[]): Promise<void> {
    if (seatIds.length === 0) return;
    const pipeline = redis.pipeline();
    for (const seatId of seatIds) {
      pipeline.del(`lock:show:${showId}:seat:${seatId}`);
    }
    await pipeline.exec();
  }
}
