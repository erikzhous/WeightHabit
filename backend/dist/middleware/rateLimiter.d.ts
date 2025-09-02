import { Request, Response, NextFunction } from 'express';
interface RateLimitConfig {
    windowMs: number;
    maxRequests: number;
    message?: string;
    skipIf?: (req: Request) => boolean;
    keyGenerator?: (req: Request) => string;
}
/**
 * 基于Redis的速率限制中间件
 */
export declare const createRateLimiter: (config: RateLimitConfig) => (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 全局速率限制
 * 每个IP每15分钟最多100个请求
 */
export declare const rateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 认证相关的严格速率限制
 * 每个IP每小时最多10次登录尝试
 */
export declare const authRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 发送验证码的速率限制
 * 每个手机号每分钟最多1次，每小时最多5次
 */
export declare const smsRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 上传文件的速率限制
 * 每个用户每分钟最多10次上传
 */
export declare const uploadRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * API密集操作的速率限制
 * 每个用户每分钟最多30次API调用
 */
export declare const apiRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 社交功能的速率限制
 * 防止垃圾信息和过度互动
 */
export declare const socialRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 搜索功能的速率限制
 * 防止搜索滥用
 */
export declare const searchRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
/**
 * 检查特定操作的速率限制
 */
export declare const checkActionRateLimit: (identifier: string, action: string, maxAttempts: number, windowMs: number) => Promise<{
    allowed: boolean;
    remaining: number;
    resetTime: Date;
}>;
/**
 * 重置特定用户的速率限制
 * 用于管理员操作或特殊情况
 */
export declare const resetRateLimit: (identifier: string, action?: string) => Promise<void>;
declare const _default: {
    createRateLimiter: (config: RateLimitConfig) => (req: Request, res: Response, next: NextFunction) => Promise<void>;
    rateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    authRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    smsRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    uploadRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    apiRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    socialRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    searchRateLimiter: (req: Request, res: Response, next: NextFunction) => Promise<void>;
    checkActionRateLimit: (identifier: string, action: string, maxAttempts: number, windowMs: number) => Promise<{
        allowed: boolean;
        remaining: number;
        resetTime: Date;
    }>;
    resetRateLimit: (identifier: string, action?: string) => Promise<void>;
};
export default _default;
//# sourceMappingURL=rateLimiter.d.ts.map