"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRateLimit = exports.requireOwnership = exports.destroyUserSession = exports.createUserSession = exports.generateToken = exports.requireAdmin = exports.optionalAuth = exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const errors_1 = require("../utils/errors");
/**
 * JWT认证中间件
 * 验证用户身份并将用户信息添加到请求对象中
 */
const authenticate = async (req, res, next) => {
    try {
        // 从请求头获取token
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new errors_1.AppError('访问令牌缺失', 401);
        }
        const token = authHeader.substring(7); // 移除 "Bearer " 前缀
        if (!token) {
            throw new errors_1.AppError('访问令牌无效', 401);
        }
        // 验证JWT token
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        if (!decoded.user_id) {
            throw new errors_1.AppError('令牌格式无效', 401);
        }
        // 检查Redis中的用户会话
        const sessionKey = `${redis_1.CACHE_KEYS.USER_SESSION}${decoded.user_id}`;
        const sessionData = await redis_1.redisConfig.get(sessionKey);
        if (!sessionData) {
            throw new errors_1.AppError('会话已过期，请重新登录', 401);
        }
        // 尝试从缓存获取用户信息
        const userCacheKey = `${redis_1.CACHE_KEYS.USER_PROFILE}${decoded.user_id}`;
        let userData = await redis_1.redisConfig.get(userCacheKey);
        let user;
        if (userData) {
            user = JSON.parse(userData);
        }
        else {
            // 从数据库获取用户信息
            const result = await database_1.pool.query(`SELECT id, phone, email, nickname, avatar, gender, age, 
                current_weight, target_weight, target_date, exercise_level,
                dietary_preferences, sleep_time, wake_time, is_active,
                created_at, updated_at
         FROM users 
         WHERE id = $1 AND is_active = true`, [decoded.user_id]);
            if (result.rows.length === 0) {
                throw new errors_1.AppError('用户不存在或已被禁用', 401);
            }
            user = result.rows[0];
            // 缓存用户信息
            await redis_1.redisConfig.set(userCacheKey, JSON.stringify(user), redis_1.CACHE_EXPIRY.USER_PROFILE);
        }
        // 更新会话过期时间
        await redis_1.redisConfig.expire(sessionKey, redis_1.CACHE_EXPIRY.USER_SESSION);
        // 将用户信息添加到请求对象
        req.user = user;
        req.user_id = user.id;
        next();
    }
    catch (error) {
        if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
            return next(new errors_1.AppError('访问令牌无效', 401));
        }
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            return next(new errors_1.AppError('访问令牌已过期', 401));
        }
        next(error);
    }
};
exports.authenticate = authenticate;
/**
 * 可选认证中间件
 * 如果提供了token则验证，否则继续执行
 */
const optionalAuth = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next();
        }
        // 如果提供了token，则进行验证
        await (0, exports.authenticate)(req, res, next);
    }
    catch (error) {
        // 可选认证失败时不阻止请求，但记录错误
        console.warn('Optional authentication failed:', error);
        next();
    }
};
exports.optionalAuth = optionalAuth;
/**
 * 管理员权限验证中间件
 */
const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return next(new errors_1.AppError('需要管理员权限', 403));
    }
    // 这里可以添加管理员权限检查逻辑
    // 例如检查用户角色或特定权限
    next();
};
exports.requireAdmin = requireAdmin;
/**
 * 生成JWT token
 */
const generateToken = (userId, phone, email) => {
    const payload = {
        user_id: userId,
        phone,
        email,
    };
    return jsonwebtoken_1.default.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d',
        issuer: 'weighthabit',
        audience: 'weighthabit-app',
    });
};
exports.generateToken = generateToken;
/**
 * 创建用户会话
 */
const createUserSession = async (userId, token) => {
    const sessionKey = `${redis_1.CACHE_KEYS.USER_SESSION}${userId}`;
    const sessionData = {
        token,
        created_at: new Date().toISOString(),
        last_activity: new Date().toISOString(),
    };
    await redis_1.redisConfig.set(sessionKey, JSON.stringify(sessionData), redis_1.CACHE_EXPIRY.USER_SESSION);
};
exports.createUserSession = createUserSession;
/**
 * 删除用户会话
 */
const destroyUserSession = async (userId) => {
    const sessionKey = `${redis_1.CACHE_KEYS.USER_SESSION}${userId}`;
    await redis_1.redisConfig.del(sessionKey);
    // 同时清除用户缓存
    const userCacheKey = `${redis_1.CACHE_KEYS.USER_PROFILE}${userId}`;
    await redis_1.redisConfig.del(userCacheKey);
};
exports.destroyUserSession = destroyUserSession;
/**
 * 验证用户是否为资源所有者
 */
const requireOwnership = (resourceUserIdField = 'user_id') => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new errors_1.AppError('认证失败', 401));
        }
        const resourceUserId = req.params[resourceUserIdField] || req.body[resourceUserIdField];
        if (resourceUserId && resourceUserId !== req.user.id) {
            return next(new errors_1.AppError('无权限访问此资源', 403));
        }
        next();
    };
};
exports.requireOwnership = requireOwnership;
/**
 * 速率限制检查
 */
const checkRateLimit = (action, maxAttempts = 5, windowMs = 15 * 60 * 1000) => {
    return async (req, res, next) => {
        try {
            const identifier = req.user?.id || req.ip;
            const key = `${redis_1.CACHE_KEYS.RATE_LIMIT}${action}:${identifier}`;
            const attempts = await redis_1.redisConfig.incr(key);
            if (attempts === 1) {
                await redis_1.redisConfig.expire(key, Math.floor(windowMs / 1000));
            }
            if (attempts > maxAttempts) {
                throw new errors_1.AppError(`操作过于频繁，请稍后再试`, 429);
            }
            next();
        }
        catch (error) {
            next(error);
        }
    };
};
exports.checkRateLimit = checkRateLimit;
exports.default = {
    authenticate: exports.authenticate,
    optionalAuth: exports.optionalAuth,
    requireAdmin: exports.requireAdmin,
    requireOwnership: exports.requireOwnership,
    generateToken: exports.generateToken,
    createUserSession: exports.createUserSession,
    destroyUserSession: exports.destroyUserSession,
    checkRateLimit: exports.checkRateLimit,
};
//# sourceMappingURL=auth.js.map