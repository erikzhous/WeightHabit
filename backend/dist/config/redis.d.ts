import { RedisClientType } from 'redis';
export declare class RedisConfig {
    private static instance;
    private client;
    private constructor();
    static getInstance(): RedisConfig;
    private setupEventHandlers;
    connect(): Promise<void>;
    disconnect(): Promise<void>;
    getClient(): RedisClientType;
    set(key: string, value: string, expireInSeconds?: number): Promise<void>;
    get(key: string): Promise<string | null>;
    del(key: string): Promise<number>;
    exists(key: string): Promise<number>;
    expire(key: string, seconds: number): Promise<boolean>;
    incr(key: string): Promise<number>;
    hSet(key: string, field: string, value: string): Promise<number>;
    hGet(key: string, field: string): Promise<string | undefined>;
    hGetAll(key: string): Promise<Record<string, string>>;
}
export declare const redisConfig: RedisConfig;
export declare const CACHE_KEYS: {
    readonly USER_SESSION: "session:user:";
    readonly DAILY_TASKS: "daily_tasks:";
    readonly LEADERBOARD: "leaderboard:";
    readonly USER_PROFILE: "profile:user:";
    readonly SMS_VERIFICATION: "sms:verification:";
    readonly RATE_LIMIT: "rate_limit:";
};
export declare const CACHE_EXPIRY: {
    readonly USER_SESSION: number;
    readonly DAILY_TASKS: number;
    readonly LEADERBOARD: number;
    readonly USER_PROFILE: number;
    readonly SMS_VERIFICATION: number;
    readonly RATE_LIMIT: number;
};
export default redisConfig;
//# sourceMappingURL=redis.d.ts.map