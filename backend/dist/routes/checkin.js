"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const checkinController_1 = require("../controllers/checkinController");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// 所有打卡相关路由都需要认证
router.use(auth_1.authenticate);
router.use(rateLimiter_1.apiRateLimiter);
/**
 * 完成任务打卡
 * POST /api/checkin/complete
 */
router.post('/complete', (0, errorHandler_1.asyncHandler)(checkinController_1.checkinController.completeTask));
/**
 * 取消任务完成
 * POST /api/checkin/uncomplete
 */
router.post('/uncomplete', (0, errorHandler_1.asyncHandler)(checkinController_1.checkinController.uncompleteTask));
/**
 * 获取打卡记录
 * GET /api/checkin/records?start_date=2024-01-01&end_date=2024-01-31
 */
router.get('/records', (0, errorHandler_1.asyncHandler)(checkinController_1.checkinController.getCheckinRecords));
/**
 * 获取打卡统计
 * GET /api/checkin/stats
 */
router.get('/stats', (0, errorHandler_1.asyncHandler)(checkinController_1.checkinController.getCheckinStats));
/**
 * 获取连续打卡信息
 * GET /api/checkin/streak
 */
router.get('/streak', (0, errorHandler_1.asyncHandler)(checkinController_1.checkinController.getStreakInfo));
/**
 * 补签打卡
 * POST /api/checkin/makeup
 */
router.post('/makeup', (0, errorHandler_1.asyncHandler)(checkinController_1.checkinController.makeupCheckin));
exports.default = router;
//# sourceMappingURL=checkin.js.map