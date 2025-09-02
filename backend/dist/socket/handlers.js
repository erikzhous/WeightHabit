"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initializeSocketHandlers = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const logger_1 = require("../middleware/logger");
/**
 * 初始化Socket.IO处理器
 */
const initializeSocketHandlers = (io) => {
    // 身份验证中间件
    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.replace('Bearer ', '');
            if (!token) {
                return next(new Error('认证失败：缺少令牌'));
            }
            const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
            socket.userId = decoded.user_id;
            next();
        }
        catch (error) {
            next(new Error('认证失败：令牌无效'));
        }
    });
    // 连接处理
    io.on('connection', (socket) => {
        console.log(`User ${socket.userId} connected`);
        // 用户加入个人房间
        if (socket.userId) {
            socket.join(`user:${socket.userId}`);
            (0, logger_1.logUserActivity)(socket.userId, 'socket_connected', {
                socketId: socket.id,
            });
        }
        // 实时打卡通知
        socket.on('checkin_completed', (data) => {
            if (socket.userId) {
                // 广播给用户的好友
                socket.broadcast.to(`user:${socket.userId}`).emit('friend_checkin', {
                    userId: socket.userId,
                    taskInfo: data,
                    timestamp: new Date(),
                });
            }
        });
        // 排行榜更新
        socket.on('join_leaderboard', () => {
            socket.join('leaderboard');
        });
        socket.on('leave_leaderboard', () => {
            socket.leave('leaderboard');
        });
        // 好友在线状态
        socket.on('get_online_friends', async () => {
            // TODO: 实现获取在线好友列表
            socket.emit('online_friends', []);
        });
        // 断开连接处理
        socket.on('disconnect', (reason) => {
            console.log(`User ${socket.userId} disconnected: ${reason}`);
            if (socket.userId) {
                (0, logger_1.logUserActivity)(socket.userId, 'socket_disconnected', {
                    socketId: socket.id,
                    reason,
                });
            }
        });
        // 错误处理
        socket.on('error', (error) => {
            console.error('Socket error:', error);
        });
    });
    /**
     * 发送排行榜更新通知
     */
    const broadcastLeaderboardUpdate = (data) => {
        io.to('leaderboard').emit('leaderboard_updated', data);
    };
    /**
     * 发送用户通知
     */
    const sendUserNotification = (userId, notification) => {
        io.to(`user:${userId}`).emit('notification', notification);
    };
    /**
     * 发送好友动态通知
     */
    const sendFriendActivity = (userIds, activity) => {
        userIds.forEach(userId => {
            io.to(`user:${userId}`).emit('friend_activity', activity);
        });
    };
    // 导出方法供其他模块使用
    io.broadcastLeaderboardUpdate = broadcastLeaderboardUpdate;
    io.sendUserNotification = sendUserNotification;
    io.sendFriendActivity = sendFriendActivity;
};
exports.initializeSocketHandlers = initializeSocketHandlers;
//# sourceMappingURL=handlers.js.map