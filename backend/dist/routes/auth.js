"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const rateLimiter_1 = require("../middleware/rateLimiter");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
/**
 * 用户注册
 * POST /api/auth/register
 */
router.post('/register', rateLimiter_1.authRateLimiter, (0, errorHandler_1.asyncHandler)(authController_1.authController.register));
/**
 * 用户登录
 * POST /api/auth/login
 */
router.post('/login', rateLimiter_1.authRateLimiter, (0, errorHandler_1.asyncHandler)(authController_1.authController.login));
/**
 * 发送验证码
 * POST /api/auth/send-verification
 */
router.post('/send-verification', rateLimiter_1.smsRateLimiter, (0, errorHandler_1.asyncHandler)(authController_1.authController.sendVerification));
/**
 * 验证码登录
 * POST /api/auth/login-with-code
 */
router.post('/login-with-code', rateLimiter_1.authRateLimiter, (0, errorHandler_1.asyncHandler)(authController_1.authController.loginWithCode));
/**
 * 微信登录
 * POST /api/auth/wechat-login
 */
router.post('/wechat-login', rateLimiter_1.authRateLimiter, (0, errorHandler_1.asyncHandler)(authController_1.authController.wechatLogin));
/**
 * Apple登录
 * POST /api/auth/apple-login
 */
router.post('/apple-login', rateLimiter_1.authRateLimiter, (0, errorHandler_1.asyncHandler)(authController_1.authController.appleLogin));
/**
 * 刷新令牌
 * POST /api/auth/refresh
 */
router.post('/refresh', (0, errorHandler_1.asyncHandler)(authController_1.authController.refreshToken));
/**
 * 退出登录
 * POST /api/auth/logout
 */
router.post('/logout', (0, errorHandler_1.asyncHandler)(authController_1.authController.logout));
/**
 * 重置密码
 * POST /api/auth/reset-password
 */
router.post('/reset-password', rateLimiter_1.authRateLimiter, (0, errorHandler_1.asyncHandler)(authController_1.authController.resetPassword));
/**
 * 验证令牌
 * POST /api/auth/verify-token
 */
router.post('/verify-token', (0, errorHandler_1.asyncHandler)(authController_1.authController.verifyToken));
exports.default = router;
//# sourceMappingURL=auth.js.map