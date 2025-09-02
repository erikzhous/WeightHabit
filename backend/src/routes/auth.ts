import { Router } from 'express';
import { authController } from '../controllers/authController';
import { authRateLimiter, smsRateLimiter } from '../middleware/rateLimiter';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

/**
 * 用户注册
 * POST /api/auth/register
 */
router.post('/register', authRateLimiter, asyncHandler(authController.register));

/**
 * 用户登录
 * POST /api/auth/login
 */
router.post('/login', authRateLimiter, asyncHandler(authController.login));

/**
 * 发送验证码
 * POST /api/auth/send-verification
 */
router.post('/send-verification', smsRateLimiter, asyncHandler(authController.sendVerification));

/**
 * 验证码登录
 * POST /api/auth/login-with-code
 */
router.post('/login-with-code', authRateLimiter, asyncHandler(authController.loginWithCode));

/**
 * 微信登录
 * POST /api/auth/wechat-login
 */
router.post('/wechat-login', authRateLimiter, asyncHandler(authController.wechatLogin));

/**
 * Apple登录
 * POST /api/auth/apple-login
 */
router.post('/apple-login', authRateLimiter, asyncHandler(authController.appleLogin));

/**
 * 刷新令牌
 * POST /api/auth/refresh
 */
router.post('/refresh', asyncHandler(authController.refreshToken));

/**
 * 退出登录
 * POST /api/auth/logout
 */
router.post('/logout', asyncHandler(authController.logout));

/**
 * 重置密码
 * POST /api/auth/reset-password
 */
router.post('/reset-password', authRateLimiter, asyncHandler(authController.resetPassword));

/**
 * 验证令牌
 * POST /api/auth/verify-token
 */
router.post('/verify-token', asyncHandler(authController.verifyToken));

export default router;


