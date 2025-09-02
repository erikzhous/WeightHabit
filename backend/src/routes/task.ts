import { Router } from 'express';
import { taskController } from '../controllers/taskController';
import { authenticate } from '../middleware/auth';
import { apiRateLimiter } from '../middleware/rateLimiter';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// 所有任务相关路由都需要认证
router.use(authenticate);
router.use(apiRateLimiter);

/**
 * 获取每日任务
 * GET /api/tasks/daily?date=2024-01-15
 */
router.get('/daily', asyncHandler(taskController.getDailyTasks));

/**
 * 选择每日任务
 * POST /api/tasks/select
 */
router.post('/select', asyncHandler(taskController.selectTasks));

/**
 * 获取任务库
 * GET /api/tasks/library?category=diet&difficulty=easy
 */
router.get('/library', asyncHandler(taskController.getTaskLibrary));

/**
 * 获取任务详情
 * GET /api/tasks/:id
 */
router.get('/:id', asyncHandler(taskController.getTaskDetail));

/**
 * 获取用户任务历史
 * GET /api/tasks/history?start_date=2024-01-01&end_date=2024-01-31
 */
router.get('/history', asyncHandler(taskController.getTaskHistory));

/**
 * 获取任务统计
 * GET /api/tasks/stats?period=weekly
 */
router.get('/stats', asyncHandler(taskController.getTaskStats));

export default router;


