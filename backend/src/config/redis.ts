import { createClient, RedisClientType } from 'redis';
import dotenv from 'dotenv';

dotenv.config();

export class RedisConfig {
  private static instance: RedisConfig;
  private client: RedisClientType;

  private constructor() {
    this.client = createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        connectTimeout: 5000,
        lazyConnect: true,
      },
    });

    this.setupEventHandlers();
  }

  public static getInstance(): RedisConfig {
    if (!RedisConfig.instance) {
      RedisConfig.instance = new RedisConfig();
    }
    return RedisConfig.instance;
  }

  private setupEventHandlers(): void {
    this.client.on('error', (err) => {
      console.error('Redis Client Error:', err);
    });

    this.client.on('connect', () => {
      console.log('✅ Redis connected');
    });

    this.client.on('ready', () => {
      console.log('✅ Redis ready');
    });

    this.client.on('end', () => {
      console.log('Redis connection ended');
    });
  }

  public async connect(): Promise<void> {
    try {
      if (!this.client.isOpen) {
        await this.client.connect();
      }
    } catch (error) {
      console.error('Failed to connect to Redis:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.client.isOpen) {
        await this.client.quit();
      }
    } catch (error) {
      console.error('Error disconnecting from Redis:', error);
    }
  }

  public getClient(): RedisClientType {
    return this.client;
  }

  // 缓存操作辅助方法
  public async set(key: string, value: string, expireInSeconds?: number): Promise<void> {
    try {
      if (expireInSeconds) {
        await this.client.setEx(key, expireInSeconds, value);
      } else {
        await this.client.set(key, value);
      }
    } catch (error) {
      console.error('Redis SET error:', error);
      throw error;
    }
  }

  public async get(key: string): Promise<string | null> {
    try {
      return await this.client.get(key);
    } catch (error) {
      console.error('Redis GET error:', error);
      throw error;
    }
  }

  public async del(key: string): Promise<number> {
    try {
      return await this.client.del(key);
    } catch (error) {
      console.error('Redis DEL error:', error);
      throw error;
    }
  }

  public async exists(key: string): Promise<number> {
    try {
      return await this.client.exists(key);
    } catch (error) {
      console.error('Redis EXISTS error:', error);
      throw error;
    }
  }

  // 设置过期时间
  public async expire(key: string, seconds: number): Promise<boolean> {
    try {
      const result = await this.client.expire(key, seconds);
      return result === 1;
    } catch (error) {
      console.error('Redis EXPIRE error:', error);
      throw error;
    }
  }

  // 增量操作
  public async incr(key: string): Promise<number> {
    try {
      return await this.client.incr(key);
    } catch (error) {
      console.error('Redis INCR error:', error);
      throw error;
    }
  }

  // Hash 操作
  public async hSet(key: string, field: string, value: string): Promise<number> {
    try {
      return await this.client.hSet(key, field, value);
    } catch (error) {
      console.error('Redis HSET error:', error);
      throw error;
    }
  }

  public async hGet(key: string, field: string): Promise<string | undefined> {
    try {
      return await this.client.hGet(key, field);
    } catch (error) {
      console.error('Redis HGET error:', error);
      throw error;
    }
  }

  public async hGetAll(key: string): Promise<Record<string, string>> {
    try {
      return await this.client.hGetAll(key);
    } catch (error) {
      console.error('Redis HGETALL error:', error);
      throw error;
    }
  }
}

// 导出单例实例
export const redisConfig = RedisConfig.getInstance();

// 缓存键前缀
export const CACHE_KEYS = {
  USER_SESSION: 'session:user:',
  DAILY_TASKS: 'daily_tasks:',
  LEADERBOARD: 'leaderboard:',
  USER_PROFILE: 'profile:user:',
  SMS_VERIFICATION: 'sms:verification:',
  RATE_LIMIT: 'rate_limit:',
} as const;

// 缓存过期时间（秒）
export const CACHE_EXPIRY = {
  USER_SESSION: 7 * 24 * 60 * 60, // 7天
  DAILY_TASKS: 24 * 60 * 60, // 1天
  LEADERBOARD: 5 * 60, // 5分钟
  USER_PROFILE: 30 * 60, // 30分钟
  SMS_VERIFICATION: 5 * 60, // 5分钟
  RATE_LIMIT: 15 * 60, // 15分钟
} as const;

export default redisConfig;

