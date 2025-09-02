import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { redisConfig, CACHE_KEYS, CACHE_EXPIRY } from '../config/redis';
import { JwtPayload, AuthenticatedRequest, User } from '../types';
import { AppError } from '../utils/errors';

/**
 * JWT认证中间件
 * 验证用户身份并将用户信息添加到请求对象中
 */
export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 从请求头获取token
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('访问令牌缺失', 401);
    }

    const token = authHeader.substring(7); // 移除 "Bearer " 前缀

    if (!token) {
      throw new AppError('访问令牌无效', 401);
    }

    // 验证JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
    
    if (!decoded.user_id) {
      throw new AppError('令牌格式无效', 401);
    }

    // 检查Redis中的用户会话
    const sessionKey = `${CACHE_KEYS.USER_SESSION}${decoded.user_id}`;
    const sessionData = await redisConfig.get(sessionKey);

    if (!sessionData) {
      throw new AppError('会话已过期，请重新登录', 401);
    }

    // 尝试从缓存获取用户信息
    const userCacheKey = `${CACHE_KEYS.USER_PROFILE}${decoded.user_id}`;
    let userData = await redisConfig.get(userCacheKey);
    let user: User;

    if (userData) {
      user = JSON.parse(userData);
    } else {
      // 从数据库获取用户信息
      const result = await pool.query(
        `SELECT id, phone, email, nickname, avatar, gender, age, 
                current_weight, target_weight, target_date, exercise_level,
                dietary_preferences, sleep_time, wake_time, is_active,
                created_at, updated_at
         FROM users 
         WHERE id = $1 AND is_active = true`,
        [decoded.user_id]
      );

      if (result.rows.length === 0) {
        throw new AppError('用户不存在或已被禁用', 401);
      }

      user = result.rows[0];
      
      // 缓存用户信息
      await redisConfig.set(
        userCacheKey,
        JSON.stringify(user),
        CACHE_EXPIRY.USER_PROFILE
      );
    }

    // 更新会话过期时间
    await redisConfig.expire(sessionKey, CACHE_EXPIRY.USER_SESSION);

    // 将用户信息添加到请求对象
    req.user = user;
    req.user_id = user.id;

    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return next(new AppError('访问令牌无效', 401));
    }
    if (error instanceof jwt.TokenExpiredError) {
      return next(new AppError('访问令牌已过期', 401));
    }
    next(error);
  }
};

/**
 * 可选认证中间件
 * 如果提供了token则验证，否则继续执行
 */
export const optionalAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    // 如果提供了token，则进行验证
    await authenticate(req, res, next);
  } catch (error) {
    // 可选认证失败时不阻止请求，但记录错误
    console.warn('Optional authentication failed:', error);
    next();
  }
};

/**
 * 管理员权限验证中间件
 */
export const requireAdmin = (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void => {
  if (!req.user) {
    return next(new AppError('需要管理员权限', 403));
  }

  // 这里可以添加管理员权限检查逻辑
  // 例如检查用户角色或特定权限
  
  next();
};

/**
 * 生成JWT token
 */
export const generateToken = (userId: string, phone?: string, email?: string): string => {
  const payload: Partial<JwtPayload> = {
    user_id: userId,
    phone,
    email,
  };

  return jwt.sign(
    payload,
    process.env.JWT_SECRET!,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
      issuer: 'weighthabit',
      audience: 'weighthabit-app',
    }
  );
};

/**
 * 创建用户会话
 */
export const createUserSession = async (userId: string, token: string): Promise<void> => {
  const sessionKey = `${CACHE_KEYS.USER_SESSION}${userId}`;
  const sessionData = {
    token,
    created_at: new Date().toISOString(),
    last_activity: new Date().toISOString(),
  };

  await redisConfig.set(
    sessionKey,
    JSON.stringify(sessionData),
    CACHE_EXPIRY.USER_SESSION
  );
};

/**
 * 删除用户会话
 */
export const destroyUserSession = async (userId: string): Promise<void> => {
  const sessionKey = `${CACHE_KEYS.USER_SESSION}${userId}`;
  await redisConfig.del(sessionKey);
  
  // 同时清除用户缓存
  const userCacheKey = `${CACHE_KEYS.USER_PROFILE}${userId}`;
  await redisConfig.del(userCacheKey);
};

/**
 * 验证用户是否为资源所有者
 */
export const requireOwnership = (resourceUserIdField: string = 'user_id') => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('认证失败', 401));
    }

    const resourceUserId = req.params[resourceUserIdField] || req.body[resourceUserIdField];
    
    if (resourceUserId && resourceUserId !== req.user.id) {
      return next(new AppError('无权限访问此资源', 403));
    }

    next();
  };
};

/**
 * 速率限制检查
 */
export const checkRateLimit = (action: string, maxAttempts: number = 5, windowMs: number = 15 * 60 * 1000) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const identifier = req.user?.id || req.ip;
      const key = `${CACHE_KEYS.RATE_LIMIT}${action}:${identifier}`;
      
      const attempts = await redisConfig.incr(key);
      
      if (attempts === 1) {
        await redisConfig.expire(key, Math.floor(windowMs / 1000));
      }
      
      if (attempts > maxAttempts) {
        throw new AppError(`操作过于频繁，请稍后再试`, 429);
      }
      
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default {
  authenticate,
  optionalAuth,
  requireAdmin,
  requireOwnership,
  generateToken,
  createUserSession,
  destroyUserSession,
  checkRateLimit,
};

