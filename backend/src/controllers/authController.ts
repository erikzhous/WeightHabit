import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../config/database';
import { redisConfig, CACHE_KEYS, CACHE_EXPIRY } from '../config/redis';
import { 
  validateSchema, 
  userRegistrationSchema, 
  userLoginSchema,
  phoneSchema,
  verificationCodeSchema,
  passwordResetSchema 
} from '../utils/validation';
import { 
  AppError, 
  ValidationError, 
  AuthenticationError, 
  ConflictError,
  handleDatabaseError 
} from '../utils/errors';
import { 
  generateToken, 
  createUserSession, 
  destroyUserSession 
} from '../middleware/auth';
import { logUserActivity, logSecurityEvent } from '../middleware/logger';
import { ApiResponse, User, JwtPayload } from '../types';

class AuthController {
  /**
   * 用户注册
   */
  async register(req: Request, res: Response): Promise<void> {
    try {
      const validatedData = validateSchema(userRegistrationSchema, req.body);
      
      // 检查密码和第三方登录
      if (!validatedData.password && !validatedData.wechat_openid && !validatedData.apple_user_id) {
        throw new ValidationError('必须提供密码或第三方登录信息');
      }

      // 加密密码
      let passwordHash: string | undefined;
      if (validatedData.password) {
        const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
        passwordHash = await bcrypt.hash(validatedData.password, saltRounds);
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

      const result = await pool.query(insertQuery, values);
      const user = result.rows[0];

      // 生成JWT令牌
      const token = generateToken(user.id, user.phone, user.email);
      
      // 创建用户会话
      await createUserSession(user.id, token);

      // 记录用户活动
      logUserActivity(user.id, 'user_registered', {
        method: validatedData.phone ? 'phone' : 
                validatedData.email ? 'email' : 
                validatedData.wechat_openid ? 'wechat' : 'apple',
      });

      const response: ApiResponse<{ user: User; token: string }> = {
        success: true,
        message: '注册成功',
        data: { user, token },
        timestamp: new Date(),
      };

      res.status(201).json(response);
    } catch (error) {
      if (error.code && (error.code === '23505' || error.code === '23503')) {
        throw handleDatabaseError(error);
      }
      throw error;
    }
  }

  /**
   * 用户登录
   */
  async login(req: Request, res: Response): Promise<void> {
    try {
      const validatedData = validateSchema(userLoginSchema, req.body);

      if (!validatedData.password) {
        throw new ValidationError('密码是必填项');
      }

      // 查询用户
      let query: string;
      let identifier: string;

      if (validatedData.phone) {
        query = 'SELECT * FROM users WHERE phone = $1 AND is_active = true';
        identifier = validatedData.phone;
      } else if (validatedData.email) {
        query = 'SELECT * FROM users WHERE email = $1 AND is_active = true';
        identifier = validatedData.email;
      } else {
        throw new ValidationError('必须提供手机号或邮箱');
      }

      const result = await pool.query(query, [identifier]);

      if (result.rows.length === 0) {
        logSecurityEvent('login_attempt_invalid_user', {
          identifier,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
        });
        throw new AuthenticationError('用户名或密码错误');
      }

      const user = result.rows[0];

      // 验证密码
      if (!user.password_hash) {
        throw new AuthenticationError('该账户未设置密码，请使用其他登录方式');
      }

      const isPasswordValid = await bcrypt.compare(validatedData.password, user.password_hash);

      if (!isPasswordValid) {
        logSecurityEvent('login_attempt_invalid_password', {
          userId: user.id,
          identifier,
          ip: req.ip,
          userAgent: req.get('User-Agent'),
        });
        throw new AuthenticationError('用户名或密码错误');
      }

      // 生成JWT令牌
      const token = generateToken(user.id, user.phone, user.email);
      
      // 创建用户会话
      await createUserSession(user.id, token);

      // 删除敏感信息
      delete user.password_hash;

      // 记录用户活动
      logUserActivity(user.id, 'user_logged_in', {
        method: 'password',
        ip: req.ip,
      });

      const response: ApiResponse<{ user: User; token: string }> = {
        success: true,
        message: '登录成功',
        data: { user, token },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 发送验证码
   */
  async sendVerification(req: Request, res: Response): Promise<void> {
    try {
      const { phone } = validateSchema({ phone: phoneSchema }, req.body);

      // 生成6位验证码
      const code = Math.floor(100000 + Math.random() * 900000).toString();

      // 存储验证码到Redis（5分钟过期）
      const cacheKey = `${CACHE_KEYS.SMS_VERIFICATION}${phone}`;
      await redisConfig.set(cacheKey, code, CACHE_EXPIRY.SMS_VERIFICATION);

      // TODO: 接入短信服务发送验证码
      // await smsService.send(phone, code);

      // 开发环境返回验证码
      const responseData = process.env.NODE_ENV === 'development' ? { code } : undefined;

      logUserActivity('system', 'verification_code_sent', { phone });

      const response: ApiResponse = {
        success: true,
        message: '验证码已发送',
        data: responseData,
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 验证码登录
   */
  async loginWithCode(req: Request, res: Response): Promise<void> {
    try {
      const { phone, verification_code } = validateSchema({
        phone: phoneSchema,
        verification_code: verificationCodeSchema,
      }, req.body);

      // 验证验证码
      const cacheKey = `${CACHE_KEYS.SMS_VERIFICATION}${phone}`;
      const storedCode = await redisConfig.get(cacheKey);

      if (!storedCode || storedCode !== verification_code) {
        logSecurityEvent('invalid_verification_code', {
          phone,
          provided_code: verification_code,
          ip: req.ip,
        });
        throw new AuthenticationError('验证码错误或已过期');
      }

      // 查询或创建用户
      let result = await pool.query(
        'SELECT * FROM users WHERE phone = $1 AND is_active = true',
        [phone]
      );

      let user: User;

      if (result.rows.length === 0) {
        // 自动注册用户
        const insertResult = await pool.query(`
          INSERT INTO users (phone, nickname) 
          VALUES ($1, $2)
          RETURNING id, phone, email, nickname, avatar, gender, age, 
                    current_weight, target_weight, target_date, exercise_level,
                    dietary_preferences, sleep_time, wake_time, created_at
        `, [phone, `用户${phone.slice(-4)}`]);
        
        user = insertResult.rows[0];
        
        logUserActivity(user.id, 'user_auto_registered', { phone });
      } else {
        user = result.rows[0];
        delete user.password_hash;
      }

      // 清除验证码
      await redisConfig.del(cacheKey);

      // 生成JWT令牌
      const token = generateToken(user.id, user.phone, user.email);
      
      // 创建用户会话
      await createUserSession(user.id, token);

      logUserActivity(user.id, 'user_logged_in', {
        method: 'verification_code',
        ip: req.ip,
      });

      const response: ApiResponse<{ user: User; token: string }> = {
        success: true,
        message: '登录成功',
        data: { user, token },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 微信登录
   */
  async wechatLogin(req: Request, res: Response): Promise<void> {
    try {
      const { wechat_code } = req.body;

      if (!wechat_code) {
        throw new ValidationError('微信授权码是必填项');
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
      let result = await pool.query(
        'SELECT * FROM users WHERE wechat_openid = $1 AND is_active = true',
        [wechatUser.openid]
      );

      let user: User;

      if (result.rows.length === 0) {
        // 创建新用户
        const insertResult = await pool.query(`
          INSERT INTO users (wechat_openid, nickname, avatar) 
          VALUES ($1, $2, $3)
          RETURNING id, phone, email, nickname, avatar, gender, age, 
                    current_weight, target_weight, target_date, exercise_level,
                    dietary_preferences, sleep_time, wake_time, created_at
        `, [wechatUser.openid, wechatUser.nickname, wechatUser.avatar]);
        
        user = insertResult.rows[0];
        
        logUserActivity(user.id, 'user_registered', { method: 'wechat' });
      } else {
        user = result.rows[0];
        delete user.password_hash;
      }

      // 生成JWT令牌
      const token = generateToken(user.id, user.phone, user.email);
      
      // 创建用户会话
      await createUserSession(user.id, token);

      logUserActivity(user.id, 'user_logged_in', {
        method: 'wechat',
        ip: req.ip,
      });

      const response: ApiResponse<{ user: User; token: string }> = {
        success: true,
        message: '微信登录成功',
        data: { user, token },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * Apple登录
   */
  async appleLogin(req: Request, res: Response): Promise<void> {
    try {
      const { apple_identity_token } = req.body;

      if (!apple_identity_token) {
        throw new ValidationError('Apple身份令牌是必填项');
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
      let result = await pool.query(
        'SELECT * FROM users WHERE apple_user_id = $1 AND is_active = true',
        [appleUser.user_id]
      );

      let user: User;

      if (result.rows.length === 0) {
        // 创建新用户
        const insertResult = await pool.query(`
          INSERT INTO users (apple_user_id, email, nickname) 
          VALUES ($1, $2, $3)
          RETURNING id, phone, email, nickname, avatar, gender, age, 
                    current_weight, target_weight, target_date, exercise_level,
                    dietary_preferences, sleep_time, wake_time, created_at
        `, [appleUser.user_id, appleUser.email, appleUser.name]);
        
        user = insertResult.rows[0];
        
        logUserActivity(user.id, 'user_registered', { method: 'apple' });
      } else {
        user = result.rows[0];
        delete user.password_hash;
      }

      // 生成JWT令牌
      const token = generateToken(user.id, user.phone, user.email);
      
      // 创建用户会话
      await createUserSession(user.id, token);

      logUserActivity(user.id, 'user_logged_in', {
        method: 'apple',
        ip: req.ip,
      });

      const response: ApiResponse<{ user: User; token: string }> = {
        success: true,
        message: 'Apple登录成功',
        data: { user, token },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 刷新令牌
   */
  async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AuthenticationError('访问令牌缺失');
      }

      const token = authHeader.substring(7);
      
      // 验证令牌（允许过期）
      let decoded: JwtPayload;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
      } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
          decoded = jwt.decode(token) as JwtPayload;
        } else {
          throw new AuthenticationError('令牌无效');
        }
      }

      // 检查用户会话
      const sessionKey = `${CACHE_KEYS.USER_SESSION}${decoded.user_id}`;
      const sessionExists = await redisConfig.exists(sessionKey);

      if (!sessionExists) {
        throw new AuthenticationError('会话已过期');
      }

      // 查询用户信息
      const result = await pool.query(
        'SELECT * FROM users WHERE id = $1 AND is_active = true',
        [decoded.user_id]
      );

      if (result.rows.length === 0) {
        throw new AuthenticationError('用户不存在');
      }

      const user = result.rows[0];
      delete user.password_hash;

      // 生成新令牌
      const newToken = generateToken(user.id, user.phone, user.email);
      
      // 更新用户会话
      await createUserSession(user.id, newToken);

      logUserActivity(user.id, 'token_refreshed', { ip: req.ip });

      const response: ApiResponse<{ user: User; token: string }> = {
        success: true,
        message: '令牌刷新成功',
        data: { user, token: newToken },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 退出登录
   */
  async logout(req: Request, res: Response): Promise<void> {
    try {
      const authHeader = req.headers.authorization;
      
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        
        try {
          const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;
          
          // 删除用户会话
          await destroyUserSession(decoded.user_id);
          
          logUserActivity(decoded.user_id, 'user_logged_out', { ip: req.ip });
        } catch (error) {
          // 令牌无效时也允许退出
        }
      }

      const response: ApiResponse = {
        success: true,
        message: '退出登录成功',
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 重置密码
   */
  async resetPassword(req: Request, res: Response): Promise<void> {
    try {
      const validatedData = validateSchema(passwordResetSchema, req.body);

      // 验证验证码
      const cacheKey = `${CACHE_KEYS.SMS_VERIFICATION}${validatedData.phone}`;
      const storedCode = await redisConfig.get(cacheKey);

      if (!storedCode || storedCode !== validatedData.verification_code) {
        throw new AuthenticationError('验证码错误或已过期');
      }

      // 加密新密码
      const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
      const passwordHash = await bcrypt.hash(validatedData.new_password, saltRounds);

      // 更新密码
      const result = await pool.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE phone = $2 AND is_active = true RETURNING id',
        [passwordHash, validatedData.phone]
      );

      if (result.rows.length === 0) {
        throw new AuthenticationError('用户不存在');
      }

      const userId = result.rows[0].id;

      // 清除验证码
      await redisConfig.del(cacheKey);

      // 清除所有会话（强制重新登录）
      await destroyUserSession(userId);

      logUserActivity(userId, 'password_reset', { ip: req.ip });
      logSecurityEvent('password_reset_completed', { userId, phone: validatedData.phone });

      const response: ApiResponse = {
        success: true,
        message: '密码重置成功，请重新登录',
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 验证令牌
   */
  async verifyToken(req: Request, res: Response): Promise<void> {
    try {
      const authHeader = req.headers.authorization;
      
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AuthenticationError('访问令牌缺失');
      }

      const token = authHeader.substring(7);
      
      // 验证JWT令牌
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as JwtPayload;

      // 检查用户会话
      const sessionKey = `${CACHE_KEYS.USER_SESSION}${decoded.user_id}`;
      const sessionExists = await redisConfig.exists(sessionKey);

      if (!sessionExists) {
        throw new AuthenticationError('会话已过期');
      }

      // 查询用户信息
      const result = await pool.query(
        'SELECT id, phone, email, nickname, avatar, is_active FROM users WHERE id = $1',
        [decoded.user_id]
      );

      if (result.rows.length === 0 || !result.rows[0].is_active) {
        throw new AuthenticationError('用户不存在或已被禁用');
      }

      const user = result.rows[0];

      const response: ApiResponse<{ user: User; valid: boolean }> = {
        success: true,
        message: '令牌有效',
        data: { user, valid: true },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
        const response: ApiResponse<{ valid: boolean }> = {
          success: true,
          message: '令牌无效',
          data: { valid: false },
          timestamp: new Date(),
        };
        res.json(response);
        return;
      }
      throw error;
    }
  }
}

export const authController = new AuthController();
