import { Router } from 'express';
import { userController } from '../controllers/userController';
import { authenticate } from '../middleware/auth';
import { apiRateLimiter } from '../middleware/rateLimiter';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// 所有用户相关路由都需要认证
router.use(authenticate);
router.use(apiRateLimiter);

/**
 * 获取用户资料
 * GET /api/users/profile
 */
router.get('/profile', asyncHandler(userController.getProfile));

/**
 * 更新用户资料
 * PUT /api/users/profile
 */
router.put('/profile', asyncHandler(userController.updateProfile));

/**
 * 上传头像
 * POST /api/users/avatar
 */
router.post('/avatar', asyncHandler(userController.uploadAvatar));

/**
 * 记录体重
 * POST /api/users/weight
 */
router.post('/weight', asyncHandler(userController.recordWeight));

/**
 * 获取体重记录
 * GET /api/users/weight/history
 */
router.get('/weight/history', asyncHandler(userController.getWeightHistory));

/**
 * 获取用户统计
 * GET /api/users/stats
 */
router.get('/stats', asyncHandler(userController.getUserStats));

/**
 * 删除账户
 * DELETE /api/users/account
 */
router.delete('/account', asyncHandler(userController.deleteAccount));

export default router;


