"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CACHE_EXPIRY = exports.CACHE_KEYS = exports.redisConfig = exports.RedisConfig = void 0;
const redis_1 = require("redis");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
class RedisConfig {
    constructor() {
        this.client = (0, redis_1.createClient)({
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
    static getInstance() {
        if (!RedisConfig.instance) {
            RedisConfig.instance = new RedisConfig();
        }
        return RedisConfig.instance;
    }
    setupEventHandlers() {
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
    async connect() {
        try {
            if (!this.client.isOpen) {
                await this.client.connect();
            }
        }
        catch (error) {
            console.error('Failed to connect to Redis:', error);
            throw error;
        }
    }
    async disconnect() {
        try {
            if (this.client.isOpen) {
                await this.client.quit();
            }
        }
        catch (error) {
            console.error('Error disconnecting from Redis:', error);
        }
    }
    getClient() {
        return this.client;
    }
    // 缓存操作辅助方法
    async set(key, value, expireInSeconds) {
        try {
            if (expireInSeconds) {
                await this.client.setEx(key, expireInSeconds, value);
            }
            else {
                await this.client.set(key, value);
            }
        }
        catch (error) {
            console.error('Redis SET error:', error);
            throw error;
        }
    }
    async get(key) {
        try {
            return await this.client.get(key);
        }
        catch (error) {
            console.error('Redis GET error:', error);
            throw error;
        }
    }
    async del(key) {
        try {
            return await this.client.del(key);
        }
        catch (error) {
            console.error('Redis DEL error:', error);
            throw error;
        }
    }
    async exists(key) {
        try {
            return await this.client.exists(key);
        }
        catch (error) {
            console.error('Redis EXISTS error:', error);
            throw error;
        }
    }
    // 设置过期时间
    async expire(key, seconds) {
        try {
            const result = await this.client.expire(key, seconds);
            return result === 1;
        }
        catch (error) {
            console.error('Redis EXPIRE error:', error);
            throw error;
        }
    }
    // 增量操作
    async incr(key) {
        try {
            return await this.client.incr(key);
        }
        catch (error) {
            console.error('Redis INCR error:', error);
            throw error;
        }
    }
    // Hash 操作
    async hSet(key, field, value) {
        try {
            return await this.client.hSet(key, field, value);
        }
        catch (error) {
            console.error('Redis HSET error:', error);
            throw error;
        }
    }
    async hGet(key, field) {
        try {
            return await this.client.hGet(key, field);
        }
        catch (error) {
            console.error('Redis HGET error:', error);
            throw error;
        }
    }
    async hGetAll(key) {
        try {
            return await this.client.hGetAll(key);
        }
        catch (error) {
            console.error('Redis HGETALL error:', error);
            throw error;
        }
    }
}
exports.RedisConfig = RedisConfig;
// 导出单例实例
exports.redisConfig = RedisConfig.getInstance();
// 缓存键前缀
exports.CACHE_KEYS = {
    USER_SESSION: 'session:user:',
    DAILY_TASKS: 'daily_tasks:',
    LEADERBOARD: 'leaderboard:',
    USER_PROFILE: 'profile:user:',
    SMS_VERIFICATION: 'sms:verification:',
    RATE_LIMIT: 'rate_limit:',
};
// 缓存过期时间（秒）
exports.CACHE_EXPIRY = {
    USER_SESSION: 7 * 24 * 60 * 60, // 7天
    DAILY_TASKS: 24 * 60 * 60, // 1天
    LEADERBOARD: 5 * 60, // 5分钟
    USER_PROFILE: 30 * 60, // 30分钟
    SMS_VERIFICATION: 5 * 60, // 5分钟
    RATE_LIMIT: 15 * 60, // 15分钟
};
exports.default = exports.redisConfig;
//# sourceMappingURL=redis.js.map