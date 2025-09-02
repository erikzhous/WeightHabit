"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// 所有社交相关路由都需要认证
router.use(auth_1.authenticate);
router.use(rateLimiter_1.apiRateLimiter);
/**
 * 搜索用户
 * GET /api/social/search?q=keyword
 */
router.get('/search', rateLimiter_1.socialRateLimiter, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({ success: true, message: '搜索功能开发中', data: [] });
}));
/**
 * 发送好友请求
 * POST /api/social/friends/request
 */
router.post('/friends/request', rateLimiter_1.socialRateLimiter, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({ success: true, message: '好友请求功能开发中' });
}));
/**
 * 获取好友列表
 * GET /api/social/friends
 */
router.get('/friends', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({ success: true, message: '好友列表功能开发中', data: [] });
}));
/**
 * 接受/拒绝好友请求
 * PUT /api/social/friends/:id
 */
router.put('/friends/:id', rateLimiter_1.socialRateLimiter, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({ success: true, message: '好友请求处理功能开发中' });
}));
/**
 * 删除好友
 * DELETE /api/social/friends/:id
 */
router.delete('/friends/:id', rateLimiter_1.socialRateLimiter, (0, errorHandler_1.asyncHandler)(async (req, res) => {
    res.json({ success: true, message: '删除好友功能开发中' });
}));
exports.default = router;
//# sourceMappingURL=social.js.map