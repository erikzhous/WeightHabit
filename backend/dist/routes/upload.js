"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const auth_1 = require("../middleware/auth");
const rateLimiter_1 = require("../middleware/rateLimiter");
const errorHandler_1 = require("../middleware/errorHandler");
const router = (0, express_1.Router)();
// 所有上传相关路由都需要认证
router.use(auth_1.authenticate);
router.use(rateLimiter_1.uploadRateLimiter);
/**
 * 上传图片
 * POST /api/upload/image
 */
router.post('/image', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    // TODO: 实现图片上传功能
    res.json({
        success: true,
        message: '图片上传功能开发中',
        data: {
            url: 'https://example.com/placeholder.jpg'
        }
    });
}));
/**
 * 获取上传签名（用于前端直传）
 * GET /api/upload/signature?type=image
 */
router.get('/signature', (0, errorHandler_1.asyncHandler)(async (req, res) => {
    // TODO: 实现上传签名功能
    res.json({
        success: true,
        message: '上传签名功能开发中',
        data: {
            signature: 'mock_signature',
            policy: 'mock_policy',
            upload_url: 'https://example.com/upload'
        }
    });
}));
exports.default = router;
//# sourceMappingURL=upload.js.map