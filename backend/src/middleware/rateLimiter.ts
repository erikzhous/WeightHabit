import { Request, Response, NextFunction } from 'express';
import { redisConfig, CACHE_KEYS } from '../config/redis';
import { AppError } from '../utils/errors';
import { logSecurityEvent } from './logger';

interface RateLimitConfig {
  windowMs: number; // 时间窗口（毫秒）
  maxRequests: number; // 最大请求数
  message?: string; // 限制提示信息
  skipIf?: (req: Request) => boolean; // 跳过条件
  keyGenerator?: (req: Request) => string; // 键生成器
}

/**
 * 基于Redis的速率限制中间件
 */
export const createRateLimiter = (config: RateLimitConfig) => {
  const {
    windowMs,
    maxRequests,
    message = '请求过于频繁，请稍后再试',
    skipIf,
    keyGenerator = (req: Request) => req.ip,
  } = config;

  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // 检查是否跳过限制
      if (skipIf && skipIf(req)) {
        return next();
      }

      const key = `${CACHE_KEYS.RATE_LIMIT}${keyGenerator(req)}`;
      const windowInSeconds = Math.floor(windowMs / 1000);

      // 获取当前请求计数
      const current = await redisConfig.incr(key);

      // 如果是第一次请求，设置过期时间
      if (current === 1) {
        await redisConfig.expire(key, windowInSeconds);
      }

      // 检查是否超出限制
      if (current > maxRequests) {
        // 记录安全事件
        logSecurityEvent('rate_limit_exceeded', {
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          url: req.url,
          method: req.method,
          count: current,
          limit: maxRequests,
        }, 'medium');

        // 获取剩余时间
        const ttl = await redisConfig.getClient().ttl(key);
        
        res.set({
          'X-RateLimit-Limit': maxRequests.toString(),
          'X-RateLimit-Remaining': '0',
          'X-RateLimit-Reset': new Date(Date.now() + ttl * 1000).toISOString(),
        });

        throw new AppError(message, 429);
      }

      // 设置响应头
      const remaining = Math.max(0, maxRequests - current);
      const resetTime = await redisConfig.getClient().ttl(key);
      
      res.set({
        'X-RateLimit-Limit': maxRequests.toString(),
        'X-RateLimit-Remaining': remaining.toString(),
        'X-RateLimit-Reset': new Date(Date.now() + resetTime * 1000).toISOString(),
      });

      next();
    } catch (error) {
      next(error);
    }
  };
};

/**
 * 全局速率限制
 * 每个IP每15分钟最多100个请求
 */
export const rateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15分钟
  maxRequests: 100,
  message: '请求过于频繁，请稍后再试',
  skipIf: (req: Request) => {
    // 跳过健康检查端点
    return req.url === '/health';
  },
});

/**
 * 认证相关的严格速率限制
 * 每个IP每小时最多10次登录尝试
 */
export const authRateLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000, // 1小时
  maxRequests: 10,
  message: '登录尝试过于频繁，请稍后再试',
  keyGenerator: (req: Request) => `auth:${req.ip}`,
});

/**
 * 发送验证码的速率限制
 * 每个手机号每分钟最多1次，每小时最多5次
 */
export const smsRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1分钟
  maxRequests: 1,
  message: '验证码发送过于频繁，请稍后再试',
  keyGenerator: (req: Request) => `sms:${req.body.phone || req.ip}`,
});

/**
 * 上传文件的速率限制
 * 每个用户每分钟最多10次上传
 */
export const uploadRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1分钟
  maxRequests: 10,
  message: '文件上传过于频繁，请稍后再试',
  keyGenerator: (req: Request) => {
    const userId = (req as any).user_id || req.ip;
    return `upload:${userId}`;
  },
});

/**
 * API密集操作的速率限制
 * 每个用户每分钟最多30次API调用
 */
export const apiRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1分钟
  maxRequests: 30,
  message: 'API调用过于频繁，请稍后再试',
  keyGenerator: (req: Request) => {
    const userId = (req as any).user_id || req.ip;
    return `api:${userId}`;
  },
});

/**
 * 社交功能的速率限制
 * 防止垃圾信息和过度互动
 */
export const socialRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1分钟
  maxRequests: 20,
  message: '操作过于频繁，请稍后再试',
  keyGenerator: (req: Request) => {
    const userId = (req as any).user_id || req.ip;
    return `social:${userId}`;
  },
});

/**
 * 搜索功能的速率限制
 * 防止搜索滥用
 */
export const searchRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1分钟
  maxRequests: 50,
  message: '搜索过于频繁，请稍后再试',
  keyGenerator: (req: Request) => {
    const userId = (req as any).user_id || req.ip;
    return `search:${userId}`;
  },
});

/**
 * 检查特定操作的速率限制
 */
export const checkActionRateLimit = async (
  identifier: string,
  action: string,
  maxAttempts: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetTime: Date }> => {
  const key = `${CACHE_KEYS.RATE_LIMIT}${action}:${identifier}`;
  const windowInSeconds = Math.floor(windowMs / 1000);

  const current = await redisConfig.incr(key);

  if (current === 1) {
    await redisConfig.expire(key, windowInSeconds);
  }

  const ttl = await redisConfig.getClient().ttl(key);
  const resetTime = new Date(Date.now() + ttl * 1000);
  const remaining = Math.max(0, maxAttempts - current);

  return {
    allowed: current <= maxAttempts,
    remaining,
    resetTime,
  };
};

/**
 * 重置特定用户的速率限制
 * 用于管理员操作或特殊情况
 */
export const resetRateLimit = async (
  identifier: string,
  action?: string
): Promise<void> => {
  if (action) {
    const key = `${CACHE_KEYS.RATE_LIMIT}${action}:${identifier}`;
    await redisConfig.del(key);
  } else {
    // 重置所有相关的速率限制
    const pattern = `${CACHE_KEYS.RATE_LIMIT}*:${identifier}`;
    const keys = await redisConfig.getClient().keys(pattern);
    
    if (keys.length > 0) {
      await redisConfig.getClient().del(keys);
    }
  }
};

export default {
  createRateLimiter,
  rateLimiter,
  authRateLimiter,
  smsRateLimiter,
  uploadRateLimiter,
  apiRateLimiter,
  socialRateLimiter,
  searchRateLimiter,
  checkActionRateLimit,
  resetRateLimit,
};

