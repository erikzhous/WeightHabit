import { Router } from 'express';
import { checkinController } from '../controllers/checkinController';
import { authenticate } from '../middleware/auth';
import { apiRateLimiter } from '../middleware/rateLimiter';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// 所有打卡相关路由都需要认证
router.use(authenticate);
router.use(apiRateLimiter);

/**
 * 完成任务打卡
 * POST /api/checkin/complete
 */
router.post('/complete', asyncHandler(checkinController.completeTask));

/**
 * 取消任务完成
 * POST /api/checkin/uncomplete
 */
router.post('/uncomplete', asyncHandler(checkinController.uncompleteTask));

/**
 * 获取打卡记录
 * GET /api/checkin/records?start_date=2024-01-01&end_date=2024-01-31
 */
router.get('/records', asyncHandler(checkinController.getCheckinRecords));

/**
 * 获取打卡统计
 * GET /api/checkin/stats
 */
router.get('/stats', asyncHandler(checkinController.getCheckinStats));

/**
 * 获取连续打卡信息
 * GET /api/checkin/streak
 */
router.get('/streak', asyncHandler(checkinController.getStreakInfo));

/**
 * 补签打卡
 * POST /api/checkin/makeup
 */
router.post('/makeup', asyncHandler(checkinController.makeupCheckin));

export default router;


