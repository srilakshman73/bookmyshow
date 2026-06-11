import Redis from 'ioredis';
import dotenv from 'dotenv';

dotenv.config();

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// --- STATEFUL IN-MEMORY REDIS CACHE MOCK ---
class MockRedis {
  private store = new Map<string, { value: any; expiresAt: number }>();

  async get(key: string) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: any, pxOption?: string, ttl?: number) {
    const expiresAt = pxOption === 'PX' && ttl ? Date.now() + ttl : Infinity;
    this.store.set(key, { value, expiresAt });
    return 'OK';
  }

  async del(key: string) {
    this.store.delete(key);
    return 1;
  }

  async keys(pattern: string) {
    const now = Date.now();
    const result: string[] = [];
    const cleanPattern = pattern.replace(/\*/g, '');

    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
        continue;
      }
      if (key.includes(cleanPattern)) {
        result.push(key);
      }
    }
    return result;
  }

  async pttl(key: string) {
    const entry = this.store.get(key);
    if (!entry) return -2;
    const diff = entry.expiresAt - Date.now();
    if (diff <= 0) {
      this.store.delete(key);
      return -2;
    }
    return diff;
  }

  async eval(script: string, keysCount: number, ...args: string[]) {
    // 1. Lock script logic
    if (script.includes('Check if any of the seats are already locked') || script.includes('ARGV')) {
      const showId = args[0];
      const userId = args[1];
      const ttl = parseInt(args[2]);
      
      const seatIds = args.slice(3);

      for (const seatId of seatIds) {
        const key = `lock:show:${showId}:seat:${seatId}`;
        const val = await this.get(key);
        if (val !== null) {
          return 0; // Failed to lock
        }
      }

      for (const seatId of seatIds) {
        const key = `lock:show:${showId}:seat:${seatId}`;
        await this.set(key, userId, 'PX', ttl);
      }
      return 1; // Success
    }

    // 2. Release script logic
    if (script.includes('local showId = ARGV[1]') && script.includes('redis.call("DEL", key)')) {
      const showId = args[0];
      const userId = args[1];
      const seatIds = args.slice(2);
      let releasedCount = 0;

      for (const seatId of seatIds) {
        const key = `lock:show:${showId}:seat:${seatId}`;
        const val = await this.get(key);
        if (val === userId) {
          this.store.delete(key);
          releasedCount++;
        }
      }
      return releasedCount;
    }

    return 0;
  }

  pipeline() {
    const self = this;
    const queue: any[] = [];
    return {
      del(key: string) {
        queue.push(() => self.del(key));
        return this;
      },
      async exec() {
        for (const fn of queue) {
          await fn();
        }
        return [];
      }
    };
  }

  on(event: string, fn: any) {
    // console.log(`[MOCK REDIS] Event listener registered: ${event}`);
  }

  off() {}
}

const mockRedisInstance = new MockRedis();

// Dynamic conditional wrapper around standard client
let activeRedis: any;
let isMockActive = false;

try {
  const realRedis = new Redis(redisUrl, {
    maxRetriesPerRequest: 1,
    connectTimeout: 1000,
    retryStrategy() {
      // Do not retry endlessly; trigger error to shift to mock client quickly
      return null;
    },
  });

  realRedis.on('error', (err) => {
    if (!isMockActive) {
      console.log('⚠️ [REDIS] Cache Server offline. Seamlessly shifting to local in-memory lock services.');
      isMockActive = true;
    }
  });

  activeRedis = {
    async get(key: string) {
      if (isMockActive) return mockRedisInstance.get(key);
      try {
        return await realRedis.get(key);
      } catch {
        isMockActive = true;
        return mockRedisInstance.get(key);
      }
    },
    async set(key: string, value: any, pxOption?: string, ttl?: number) {
      if (isMockActive) return mockRedisInstance.set(key, value, pxOption, ttl);
      try {
        if (pxOption && ttl) {
          return await realRedis.set(key, value, pxOption as any, ttl as any);
        }
        return await realRedis.set(key, value);
      } catch {
        isMockActive = true;
        return mockRedisInstance.set(key, value, pxOption, ttl);
      }
    },
    async del(key: string) {
      if (isMockActive) return mockRedisInstance.del(key);
      try {
        return await realRedis.del(key);
      } catch {
        isMockActive = true;
        return mockRedisInstance.del(key);
      }
    },
    async keys(pattern: string) {
      if (isMockActive) return mockRedisInstance.keys(pattern);
      try {
        return await realRedis.keys(pattern);
      } catch {
        isMockActive = true;
        return mockRedisInstance.keys(pattern);
      }
    },
    async pttl(key: string) {
      if (isMockActive) return mockRedisInstance.pttl(key);
      try {
        return await realRedis.pttl(key);
      } catch {
        isMockActive = true;
        return mockRedisInstance.pttl(key);
      }
    },
    async eval(script: string, keysCount: number, ...args: string[]) {
      if (isMockActive) return mockRedisInstance.eval(script, keysCount, ...args);
      try {
        return await realRedis.eval(script, keysCount, ...args);
      } catch {
        isMockActive = true;
        return mockRedisInstance.eval(script, keysCount, ...args);
      }
    },
    pipeline() {
      if (isMockActive) return mockRedisInstance.pipeline();
      try {
        return realRedis.pipeline();
      } catch {
        isMockActive = true;
        return mockRedisInstance.pipeline();
      }
    },
    on(event: string, fn: any) {
      if (!isMockActive) {
        realRedis.on(event as any, fn);
      }
    }
  };
} catch (e) {
  console.log('⚠️ [REDIS] Failed to initialize standard client. Running 100% in-memory lock caches.');
  isMockActive = true;
  activeRedis = mockRedisInstance;
}

export const redis = activeRedis;
