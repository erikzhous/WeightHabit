"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const taskController_1 = require("../controllers/taskController");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// 所有任务相关路由都需要认证
router.use(auth_1.authenticate);
router.use(rateLimiter_1.apiRateLimiter);
/**
 * 获取每日任务
 * GET /api/tasks/daily?date=2024-01-15
 */
router.get('/daily', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.getDailyTasks));
/**
 * 选择每日任务
 * POST /api/tasks/select
 */
router.post('/select', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.selectTasks));
/**
 * 获取任务库
 * GET /api/tasks/library?category=diet&difficulty=easy
 */
router.get('/library', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.getTaskLibrary));
/**
 * 获取任务详情
 * GET /api/tasks/:id
 */
router.get('/:id', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.getTaskDetail));
/**
 * 获取用户任务历史
 * GET /api/tasks/history?start_date=2024-01-01&end_date=2024-01-31
 */
router.get('/history', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.getTaskHistory));
/**
 * 获取任务统计
 * GET /api/tasks/stats?period=weekly
 */
router.get('/stats', (0, errorHandler_1.asyncHandler)(taskController_1.taskController.getTaskStats));
exports.default = router;
//# sourceMappingURL=task.js.map