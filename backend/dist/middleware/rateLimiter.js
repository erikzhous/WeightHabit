"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetRateLimit = exports.checkActionRateLimit = exports.searchRateLimiter = exports.socialRateLimiter = exports.apiRateLimiter = exports.uploadRateLimiter = exports.smsRateLimiter = exports.authRateLimiter = exports.rateLimiter = exports.createRateLimiter = void 0;
const redis_1 = require("../config/redis");
const errors_1 = require("../utils/errors");
const logger_1 = require("./logger");
/**
 * 基于Redis的速率限制中间件
 */
const createRateLimiter = (config) => {
    const { windowMs, maxRequests, message = '请求过于频繁，请稍后再试', skipIf, keyGenerator = (req) => req.ip, } = config;
    return async (req, res, next) => {
        try {
            // 检查是否跳过限制
            if (skipIf && skipIf(req)) {
                return next();
            }
            const key = `${redis_1.CACHE_KEYS.RATE_LIMIT}${keyGenerator(req)}`;
            const windowInSeconds = Math.floor(windowMs / 1000);
            // 获取当前请求计数
            const current = await redis_1.redisConfig.incr(key);
            // 如果是第一次请求，设置过期时间
            if (current === 1) {
                await redis_1.redisConfig.expire(key, windowInSeconds);
            }
            // 检查是否超出限制
            if (current > maxRequests) {
                // 记录安全事件
                (0, logger_1.logSecurityEvent)('rate_limit_exceeded', {
                    ip: req.ip,
                    userAgent: req.get('User-Agent'),
                    url: req.url,
                    method: req.method,
                    count: current,
                    limit: maxRequests,
                }, 'medium');
                // 获取剩余时间
                const ttl = await redis_1.redisConfig.getClient().ttl(key);
                res.set({
                    'X-RateLimit-Limit': maxRequests.toString(),
                    'X-RateLimit-Remaining': '0',
                    'X-RateLimit-Reset': new Date(Date.now() + ttl * 1000).toISOString(),
                });
                throw new errors_1.AppError(message, 429);
            }
            // 设置响应头
            const remaining = Math.max(0, maxRequests - current);
            const resetTime = await redis_1.redisConfig.getClient().ttl(key);
            res.set({
                'X-RateLimit-Limit': maxRequests.toString(),
                'X-RateLimit-Remaining': remaining.toString(),
                'X-RateLimit-Reset': new Date(Date.now() + resetTime * 1000).toISOString(),
            });
            next();
        }
        catch (error) {
            next(error);
        }
    };
};
exports.createRateLimiter = createRateLimiter;
/**
 * 全局速率限制
 * 每个IP每15分钟最多100个请求
 */
exports.rateLimiter = (0, exports.createRateLimiter)({
    windowMs: 15 * 60 * 1000, // 15分钟
    maxRequests: 100,
    message: '请求过于频繁，请稍后再试',
    skipIf: (req) => {
        // 跳过健康检查端点
        return req.url === '/health';
    },
});
/**
 * 认证相关的严格速率限制
 * 每个IP每小时最多10次登录尝试
 */
exports.authRateLimiter = (0, exports.createRateLimiter)({
    windowMs: 60 * 60 * 1000, // 1小时
    maxRequests: 10,
    message: '登录尝试过于频繁，请稍后再试',
    keyGenerator: (req) => `auth:${req.ip}`,
});
/**
 * 发送验证码的速率限制
 * 每个手机号每分钟最多1次，每小时最多5次
 */
exports.smsRateLimiter = (0, exports.createRateLimiter)({
    windowMs: 60 * 1000, // 1分钟
    maxRequests: 1,
    message: '验证码发送过于频繁，请稍后再试',
    keyGenerator: (req) => `sms:${req.body.phone || req.ip}`,
});
/**
 * 上传文件的速率限制
 * 每个用户每分钟最多10次上传
 */
exports.uploadRateLimiter = (0, exports.createRateLimiter)({
    windowMs: 60 * 1000, // 1分钟
    maxRequests: 10,
    message: '文件上传过于频繁，请稍后再试',
    keyGenerator: (req) => {
        const userId = req.user_id || req.ip;
        return `upload:${userId}`;
    },
});
/**
 * API密集操作的速率限制
 * 每个用户每分钟最多30次API调用
 */
exports.apiRateLimiter = (0, exports.createRateLimiter)({
    windowMs: 60 * 1000, // 1分钟
    maxRequests: 30,
    message: 'API调用过于频繁，请稍后再试',
    keyGenerator: (req) => {
        const userId = req.user_id || req.ip;
        return `api:${userId}`;
    },
});
/**
 * 社交功能的速率限制
 * 防止垃圾信息和过度互动
 */
exports.socialRateLimiter = (0, exports.createRateLimiter)({
    windowMs: 60 * 1000, // 1分钟
    maxRequests: 20,
    message: '操作过于频繁，请稍后再试',
    keyGenerator: (req) => {
        const userId = req.user_id || req.ip;
        return `social:${userId}`;
    },
});
/**
 * 搜索功能的速率限制
 * 防止搜索滥用
 */
exports.searchRateLimiter = (0, exports.createRateLimiter)({
    windowMs: 60 * 1000, // 1分钟
    maxRequests: 50,
    message: '搜索过于频繁，请稍后再试',
    keyGenerator: (req) => {
        const userId = req.user_id || req.ip;
        return `search:${userId}`;
    },
});
/**
 * 检查特定操作的速率限制
 */
const checkActionRateLimit = async (identifier, action, maxAttempts, windowMs) => {
    const key = `${redis_1.CACHE_KEYS.RATE_LIMIT}${action}:${identifier}`;
    const windowInSeconds = Math.floor(windowMs / 1000);
    const current = await redis_1.redisConfig.incr(key);
    if (current === 1) {
        await redis_1.redisConfig.expire(key, windowInSeconds);
    }
    const ttl = await redis_1.redisConfig.getClient().ttl(key);
    const resetTime = new Date(Date.now() + ttl * 1000);
    const remaining = Math.max(0, maxAttempts - current);
    return {
        allowed: current <= maxAttempts,
        remaining,
        resetTime,
    };
};
exports.checkActionRateLimit = checkActionRateLimit;
/**
 * 重置特定用户的速率限制
 * 用于管理员操作或特殊情况
 */
const resetRateLimit = async (identifier, action) => {
    if (action) {
        const key = `${redis_1.CACHE_KEYS.RATE_LIMIT}${action}:${identifier}`;
        await redis_1.redisConfig.del(key);
    }
    else {
        // 重置所有相关的速率限制
        const pattern = `${redis_1.CACHE_KEYS.RATE_LIMIT}*:${identifier}`;
        const keys = await redis_1.redisConfig.getClient().keys(pattern);
        if (keys.length > 0) {
            await redis_1.redisConfig.getClient().del(keys);
        }
    }
};
exports.resetRateLimit = resetRateLimit;
exports.default = {
    createRateLimiter: exports.createRateLimiter,
    rateLimiter: exports.rateLimiter,
    authRateLimiter: exports.authRateLimiter,
    smsRateLimiter: exports.smsRateLimiter,
    uploadRateLimiter: exports.uploadRateLimiter,
    apiRateLimiter: exports.apiRateLimiter,
    socialRateLimiter: exports.socialRateLimiter,
    searchRateLimiter: exports.searchRateLimiter,
    checkActionRateLimit: exports.checkActionRateLimit,
    resetRateLimit: exports.resetRateLimit,
};
//# sourceMappingURL=rateLimiter.js.map