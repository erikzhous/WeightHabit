"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const validation_1 = require("../utils/validation");
const errors_1 = require("../utils/errors");
const auth_1 = require("../middleware/auth");
const logger_1 = require("../middleware/logger");
class AuthController {
    /**
     * 用户注册
     */
    async register(req, res) {
        try {
            const validatedData = (0, validation_1.validateSchema)(validation_1.userRegistrationSchema, req.body);
            // 检查密码和第三方登录
            if (!validatedData.password && !validatedData.wechat_openid && !validatedData.apple_user_id) {
                throw new errors_1.ValidationError('必须提供密码或第三方登录信息');
            }
            // 加密密码
            let passwordHash;
            if (validatedData.password) {
                const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
                passwordHash = await bcryptjs_1.default.hash(validatedData.password, saltRounds);
            }
            // 创建用户
            const insertQuery = `
        INSERT INTO users (
          phone, email, nickname, gender, age, current_weight, target_weight,
          target_date, exercise_level, dietary_preferences, sleep_time, wake_time,
          password_hash, wechat_openid, apple_user_id
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        RETURNING id, phone, email, nickname, avatar, gender, age, 
                  current_weight, target_weight, target_date, exercise_level,
                  dietary_preferences, sleep_time, wake_time, created_at
      `;
            const values = [
                validatedData.phone || null,
                validatedData.email || null,
                validatedData.nickname,
                validatedData.gender || null,
                validatedData.age || null,
                validatedData.current_weight || null,
                validatedData.target_weight || null,
                validatedData.target_date || null,
                validatedData.exercise_level || 'none',
                validatedData.dietary_preferences || null,
                validatedData.sleep_time || null,
                validatedData.wake_time || null,
                passwordHash,
                validatedData.wechat_openid || null,
                validatedData.apple_user_id || null,
            ];
            const result = await database_1.pool.query(insertQuery, values);
            const user = result.rows[0];
            // 生成JWT令牌
            const token = (0, auth_1.generateToken)(user.id, user.phone, user.email);
            // 创建用户会话
            await (0, auth_1.createUserSession)(user.id, token);
            // 记录用户活动
            (0, logger_1.logUserActivity)(user.id, 'user_registered', {
                method: validatedData.phone ? 'phone' :
                    validatedData.email ? 'email' :
                        validatedData.wechat_openid ? 'wechat' : 'apple',
            });
            const response = {
                success: true,
                message: '注册成功',
                data: { user, token },
                timestamp: new Date(),
            };
            res.status(201).json(response);
        }
        catch (error) {
            if (error.code && (error.code === '23505' || error.code === '23503')) {
                throw (0, errors_1.handleDatabaseError)(error);
            }
            throw error;
        }
    }
    /**
     * 用户登录
     */
    async login(req, res) {
        try {
            const validatedData = (0, validation_1.validateSchema)(validation_1.userLoginSchema, req.body);
            if (!validatedData.password) {
                throw new errors_1.ValidationError('密码是必填项');
            }
            // 查询用户
            let query;
            let identifier;
            if (validatedData.phone) {
                query = 'SELECT * FROM users WHERE phone = $1 AND is_active = true';
                identifier = validatedData.phone;
            }
            else if (validatedData.email) {
                query = 'SELECT * FROM users WHERE email = $1 AND is_active = true';
                identifier = validatedData.email;
            }
            else {
                throw new errors_1.ValidationError('必须提供手机号或邮箱');
            }
            const result = await database_1.pool.query(query, [identifier]);
            if (result.rows.length === 0) {
                (0, logger_1.logSecurityEvent)('login_attempt_invalid_user', {
                    identifier,
                    ip: req.ip,
                    userAgent: req.get('User-Agent'),
                });
                throw new errors_1.AuthenticationError('用户名或密码错误');
            }
            const user = result.rows[0];
            // 验证密码
            if (!user.password_hash) {
                throw new errors_1.AuthenticationError('该账户未设置密码，请使用其他登录方式');
            }
            const isPasswordValid = await bcryptjs_1.default.compare(validatedData.password, user.password_hash);
            if (!isPasswordValid) {
                (0, logger_1.logSecurityEvent)('login_attempt_invalid_password', {
                    userId: user.id,
                    identifier,
                    ip: req.ip,
                    userAgent: req.get('User-Agent'),
                });
                throw new errors_1.AuthenticationError('用户名或密码错误');
            }
            // 生成JWT令牌
            const token = (0, auth_1.generateToken)(user.id, user.phone, user.email);
            // 创建用户会话
            await (0, auth_1.createUserSession)(user.id, token);
            // 删除敏感信息
            delete user.password_hash;
            // 记录用户活动
            (0, logger_1.logUserActivity)(user.id, 'user_logged_in', {
                method: 'password',
                ip: req.ip,
            });
            const response = {
                success: true,
                message: '登录成功',
                data: { user, token },
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 发送验证码
     */
    async sendVerification(req, res) {
        try {
            const { phone } = (0, validation_1.validateSchema)({ phone: validation_1.phoneSchema }, req.body);
            // 生成6位验证码
            const code = Math.floor(100000 + Math.random() * 900000).toString();
            // 存储验证码到Redis（5分钟过期）
            const cacheKey = `${redis_1.CACHE_KEYS.SMS_VERIFICATION}${phone}`;
            await redis_1.redisConfig.set(cacheKey, code, redis_1.CACHE_EXPIRY.SMS_VERIFICATION);
            // TODO: 接入短信服务发送验证码
            // await smsService.send(phone, code);
            // 开发环境返回验证码
            const responseData = process.env.NODE_ENV === 'development' ? { code } : undefined;
            (0, logger_1.logUserActivity)('system', 'verification_code_sent', { phone });
            const response = {
                success: true,
                message: '验证码已发送',
                data: responseData,
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 验证码登录
     */
    async loginWithCode(req, res) {
        try {
            const { phone, verification_code } = (0, validation_1.validateSchema)({
                phone: validation_1.phoneSchema,
                verification_code: validation_1.verificationCodeSchema,
            }, req.body);
            // 验证验证码
            const cacheKey = `${redis_1.CACHE_KEYS.SMS_VERIFICATION}${phone}`;
            const storedCode = await redis_1.redisConfig.get(cacheKey);
            if (!storedCode || storedCode !== verification_code) {
                (0, logger_1.logSecurityEvent)('invalid_verification_code', {
                    phone,
                    provided_code: verification_code,
                    ip: req.ip,
                });
                throw new errors_1.AuthenticationError('验证码错误或已过期');
            }
            // 查询或创建用户
            let result = await database_1.pool.query('SELECT * FROM users WHERE phone = $1 AND is_active = true', [phone]);
            let user;
            if (result.rows.length === 0) {
                // 自动注册用户
                const insertResult = await database_1.pool.query(`
          INSERT INTO users (phone, nickname) 
          VALUES ($1, $2)
          RETURNING id, phone, email, nickname, avatar, gender, age, 
                    current_weight, target_weight, target_date, exercise_level,
                    dietary_preferences, sleep_time, wake_time, created_at
        `, [phone, `用户${phone.slice(-4)}`]);
                user = insertResult.rows[0];
                (0, logger_1.logUserActivity)(user.id, 'user_auto_registered', { phone });
            }
            else {
                user = result.rows[0];
                delete user.password_hash;
            }
            // 清除验证码
            await redis_1.redisConfig.del(cacheKey);
            // 生成JWT令牌
            const token = (0, auth_1.generateToken)(user.id, user.phone, user.email);
            // 创建用户会话
            await (0, auth_1.createUserSession)(user.id, token);
            (0, logger_1.logUserActivity)(user.id, 'user_logged_in', {
                method: 'verification_code',
                ip: req.ip,
            });
            const response = {
                success: true,
                message: '登录成功',
                data: { user, token },
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 微信登录
     */
    async wechatLogin(req, res) {
        try {
            const { wechat_code } = req.body;
            if (!wechat_code) {
                throw new errors_1.ValidationError('微信授权码是必填项');
            }
            // TODO: 调用微信API获取用户信息
            // const wechatUser = await wechatService.getUserInfo(wechat_code);
            // 模拟微信用户信息
            const wechatUser = {
                openid: 'mock_openid_' + Date.now(),
                nickname: '微信用户',
                avatar: '',
            };
            // 查询或创建用户
            let result = await database_1.pool.query('SELECT * FROM users WHERE wechat_openid = $1 AND is_active = true', [wechatUser.openid]);
            let user;
            if (result.rows.length === 0) {
                // 创建新用户
                const insertResult = await database_1.pool.query(`
          INSERT INTO users (wechat_openid, nickname, avatar) 
          VALUES ($1, $2, $3)
          RETURNING id, phone, email, nickname, avatar, gender, age, 
                    current_weight, target_weight, target_date, exercise_level,
                    dietary_preferences, sleep_time, wake_time, created_at
        `, [wechatUser.openid, wechatUser.nickname, wechatUser.avatar]);
                user = insertResult.rows[0];
                (0, logger_1.logUserActivity)(user.id, 'user_registered', { method: 'wechat' });
            }
            else {
                user = result.rows[0];
                delete user.password_hash;
            }
            // 生成JWT令牌
            const token = (0, auth_1.generateToken)(user.id, user.phone, user.email);
            // 创建用户会话
            await (0, auth_1.createUserSession)(user.id, token);
            (0, logger_1.logUserActivity)(user.id, 'user_logged_in', {
                method: 'wechat',
                ip: req.ip,
            });
            const response = {
                success: true,
                message: '微信登录成功',
                data: { user, token },
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * Apple登录
     */
    async appleLogin(req, res) {
        try {
            const { apple_identity_token } = req.body;
            if (!apple_identity_token) {
                throw new errors_1.ValidationError('Apple身份令牌是必填项');
            }
            // TODO: 验证Apple身份令牌
            // const appleUser = await appleService.verifyToken(apple_identity_token);
            // 模拟Apple用户信息
            const appleUser = {
                user_id: 'mock_apple_id_' + Date.now(),
                email: 'user@example.com',
                name: 'Apple用户',
            };
            // 查询或创建用户
            let result = await database_1.pool.query('SELECT * FROM users WHERE apple_user_id = $1 AND is_active = true', [appleUser.user_id]);
            let user;
            if (result.rows.length === 0) {
                // 创建新用户
                const insertResult = await database_1.pool.query(`
          INSERT INTO users (apple_user_id, email, nickname) 
          VALUES ($1, $2, $3)
          RETURNING id, phone, email, nickname, avatar, gender, age, 
                    current_weight, target_weight, target_date, exercise_level,
                    dietary_preferences, sleep_time, wake_time, created_at
        `, [appleUser.user_id, appleUser.email, appleUser.name]);
                user = insertResult.rows[0];
                (0, logger_1.logUserActivity)(user.id, 'user_registered', { method: 'apple' });
            }
            else {
                user = result.rows[0];
                delete user.password_hash;
            }
            // 生成JWT令牌
            const token = (0, auth_1.generateToken)(user.id, user.phone, user.email);
            // 创建用户会话
            await (0, auth_1.createUserSession)(user.id, token);
            (0, logger_1.logUserActivity)(user.id, 'user_logged_in', {
                method: 'apple',
                ip: req.ip,
            });
            const response = {
                success: true,
                message: 'Apple登录成功',
                data: { user, token },
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 刷新令牌
     */
    async refreshToken(req, res) {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                throw new errors_1.AuthenticationError('访问令牌缺失');
            }
            const token = authHeader.substring(7);
            // 验证令牌（允许过期）
            let decoded;
            try {
                decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
            }
            catch (error) {
                if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
                    decoded = jsonwebtoken_1.default.decode(token);
                }
                else {
                    throw new errors_1.AuthenticationError('令牌无效');
                }
            }
            // 检查用户会话
            const sessionKey = `${redis_1.CACHE_KEYS.USER_SESSION}${decoded.user_id}`;
            const sessionExists = await redis_1.redisConfig.exists(sessionKey);
            if (!sessionExists) {
                throw new errors_1.AuthenticationError('会话已过期');
            }
            // 查询用户信息
            const result = await database_1.pool.query('SELECT * FROM users WHERE id = $1 AND is_active = true', [decoded.user_id]);
            if (result.rows.length === 0) {
                throw new errors_1.AuthenticationError('用户不存在');
            }
            const user = result.rows[0];
            delete user.password_hash;
            // 生成新令牌
            const newToken = (0, auth_1.generateToken)(user.id, user.phone, user.email);
            // 更新用户会话
            await (0, auth_1.createUserSession)(user.id, newToken);
            (0, logger_1.logUserActivity)(user.id, 'token_refreshed', { ip: req.ip });
            const response = {
                success: true,
                message: '令牌刷新成功',
                data: { user, token: newToken },
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 退出登录
     */
    async logout(req, res) {
        try {
            const authHeader = req.headers.authorization;
            if (authHeader && authHeader.startsWith('Bearer ')) {
                const token = authHeader.substring(7);
                try {
                    const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
                    // 删除用户会话
                    await (0, auth_1.destroyUserSession)(decoded.user_id);
                    (0, logger_1.logUserActivity)(decoded.user_id, 'user_logged_out', { ip: req.ip });
                }
                catch (error) {
                    // 令牌无效时也允许退出
                }
            }
            const response = {
                success: true,
                message: '退出登录成功',
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 重置密码
     */
    async resetPassword(req, res) {
        try {
            const validatedData = (0, validation_1.validateSchema)(validation_1.passwordResetSchema, req.body);
            // 验证验证码
            const cacheKey = `${redis_1.CACHE_KEYS.SMS_VERIFICATION}${validatedData.phone}`;
            const storedCode = await redis_1.redisConfig.get(cacheKey);
            if (!storedCode || storedCode !== validatedData.verification_code) {
                throw new errors_1.AuthenticationError('验证码错误或已过期');
            }
            // 加密新密码
            const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
            const passwordHash = await bcryptjs_1.default.hash(validatedData.new_password, saltRounds);
            // 更新密码
            const result = await database_1.pool.query('UPDATE users SET password_hash = $1, updated_at = NOW() WHERE phone = $2 AND is_active = true RETURNING id', [passwordHash, validatedData.phone]);
            if (result.rows.length === 0) {
                throw new errors_1.AuthenticationError('用户不存在');
            }
            const userId = result.rows[0].id;
            // 清除验证码
            await redis_1.redisConfig.del(cacheKey);
            // 清除所有会话（强制重新登录）
            await (0, auth_1.destroyUserSession)(userId);
            (0, logger_1.logUserActivity)(userId, 'password_reset', { ip: req.ip });
            (0, logger_1.logSecurityEvent)('password_reset_completed', { userId, phone: validatedData.phone });
            const response = {
                success: true,
                message: '密码重置成功，请重新登录',
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 验证令牌
     */
    async verifyToken(req, res) {
        try {
            const authHeader = req.headers.authorization;
            if (!authHeader || !authHeader.startsWith('Bearer ')) {
                throw new errors_1.AuthenticationError('访问令牌缺失');
            }
            const token = authHeader.substring(7);
            // 验证JWT令牌
            const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
            // 检查用户会话
            const sessionKey = `${redis_1.CACHE_KEYS.USER_SESSION}${decoded.user_id}`;
            const sessionExists = await redis_1.redisConfig.exists(sessionKey);
            if (!sessionExists) {
                throw new errors_1.AuthenticationError('会话已过期');
            }
            // 查询用户信息
            const result = await database_1.pool.query('SELECT id, phone, email, nickname, avatar, is_active FROM users WHERE id = $1', [decoded.user_id]);
            if (result.rows.length === 0 || !result.rows[0].is_active) {
                throw new errors_1.AuthenticationError('用户不存在或已被禁用');
            }
            const user = result.rows[0];
            const response = {
                success: true,
                message: '令牌有效',
                data: { user, valid: true },
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            if (error instanceof jsonwebtoken_1.default.JsonWebTokenError || error instanceof jsonwebtoken_1.default.TokenExpiredError) {
                const response = {
                    success: true,
                    message: '令牌无效',
                    data: { valid: false },
                    timestamp: new Date(),
                };
                return res.json(response);
            }
            throw error;
        }
    }
}
exports.authController = new AuthController();
//# sourceMappingURL=authController.js.map