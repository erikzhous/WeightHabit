"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// 所有排行榜相关路由都需要认证
router.use(auth_1.authenticate);
router.use(rateLimiter_1.apiRateLimiter);
/**
 * 获取排行榜
 * GET /api/leaderboard?type=daily&friends_only=false
 */
router.get('/', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({
        success: true,
        message: '排行榜功能开发中',
        data: {
            data: [],
            pagination: {
                page: 1,
                limit: 20,
                total: 0,
                total_pages: 0,
                has_next: false,
                has_prev: false,
            }
        }
    });
}));
/**
 * 获取我的排名
 * GET /api/leaderboard/my-rank?type=daily
 */
router.get('/my-rank', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({
        success: true,
        message: '我的排名功能开发中',
        data: { rank: 0, points: 0 }
    });
}));
exports.default = router;
//# sourceMappingURL=leaderboard.js.map