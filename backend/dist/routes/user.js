"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController_1 = require("../controllers/userController");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// 所有用户相关路由都需要认证
router.use(auth_1.authenticate);
router.use(rateLimiter_1.apiRateLimiter);
/**
 * 获取用户资料
 * GET /api/users/profile
 */
router.get('/profile', (0, errorHandler_1.asyncHandler)(userController_1.userController.getProfile));
/**
 * 更新用户资料
 * PUT /api/users/profile
 */
router.put('/profile', (0, errorHandler_1.asyncHandler)(userController_1.userController.updateProfile));
/**
 * 上传头像
 * POST /api/users/avatar
 */
router.post('/avatar', (0, errorHandler_1.asyncHandler)(userController_1.userController.uploadAvatar));
/**
 * 记录体重
 * POST /api/users/weight
 */
router.post('/weight', (0, errorHandler_1.asyncHandler)(userController_1.userController.recordWeight));
/**
 * 获取体重记录
 * GET /api/users/weight/history
 */
router.get('/weight/history', (0, errorHandler_1.asyncHandler)(userController_1.userController.getWeightHistory));
/**
 * 获取用户统计
 * GET /api/users/stats
 */
router.get('/stats', (0, errorHandler_1.asyncHandler)(userController_1.userController.getUserStats));
/**
 * 删除账户
 * DELETE /api/users/account
 */
router.delete('/account', (0, errorHandler_1.asyncHandler)(userController_1.userController.deleteAccount));
exports.default = router;
//# sourceMappingURL=user.js.map