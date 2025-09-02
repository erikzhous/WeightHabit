import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { apiRateLimiter, socialRateLimiter } from '../middleware/rateLimiter';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

// 所有社交相关路由都需要认证
router.use(authenticate);
router.use(apiRateLimiter);

/**
 * 搜索用户
 * GET /api/social/search?q=keyword
 */
router.get('/search', socialRateLimiter, asyncHandler(async (req, res) => {
  res.json({ success: true, message: '搜索功能开发中', data: [] });
}));

/**
 * 发送好友请求
 * POST /api/social/friends/request
 */
router.post('/friends/request', socialRateLimiter, asyncHandler(async (req, res) => {
  res.json({ success: true, message: '好友请求功能开发中' });
}));

/**
 * 获取好友列表
 * GET /api/social/friends
 */
router.get('/friends', asyncHandler(async (req, res) => {
  res.json({ success: true, message: '好友列表功能开发中', data: [] });
}));

/**
 * 接受/拒绝好友请求
 * PUT /api/social/friends/:id
 */
router.put('/friends/:id', socialRateLimiter, asyncHandler(async (req, res) => {
  res.json({ success: true, message: '好友请求处理功能开发中' });
}));

/**
 * 删除好友
 * DELETE /api/social/friends/:id
 */
router.delete('/friends/:id', socialRateLimiter, asyncHandler(async (req, res) => {
  res.json({ success: true, message: '删除好友功能开发中' });
}));

export default router;


