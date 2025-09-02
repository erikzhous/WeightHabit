"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const dotenv_1 = __importDefault(require("dotenv"));
const http_1 = require("http");
const socket_io_1 = require("socket.io");
const database_1 = require("./config/database");
const redis_1 = require("./config/redis");
const errorHandler_1 = require("./middleware/errorHandler");
const logger_1 = require("./middleware/logger");
const rateLimiter_1 = require("./middleware/rateLimiter");
// 导入路由
const auth_1 = __importDefault(require("./routes/auth"));
const user_1 = __importDefault(require("./routes/user"));
const task_1 = __importDefault(require("./routes/task"));
const checkin_1 = __importDefault(require("./routes/checkin"));
const social_1 = __importDefault(require("./routes/social"));
const leaderboard_1 = __importDefault(require("./routes/leaderboard"));
const post_1 = __importDefault(require("./routes/post"));
const upload_1 = __importDefault(require("./routes/upload"));
// 导入Socket.io处理器
const handlers_1 = require("./socket/handlers");
// 加载环境变量
dotenv_1.default.config();
class Server {
    constructor() {
        this.app = (0, express_1.default)();
        this.port = parseInt(process.env.PORT || '3000');
        this.server = (0, http_1.createServer)(this.app);
        // 初始化Socket.IO
        this.io = new socket_io_1.Server(this.server, {
            cors: {
                origin: process.env.FRONTEND_URL || "*",
                methods: ["GET", "POST"]
            }
        });
        this.initializeMiddleware();
        this.initializeRoutes();
        this.initializeErrorHandling();
        this.initializeSocket();
    }
    initializeMiddleware() {
        // 安全中间件
        this.app.use((0, helmet_1.default)({
            crossOriginResourcePolicy: { policy: "cross-origin" }
        }));
        // CORS配置
        this.app.use((0, cors_1.default)({
            origin: process.env.FRONTEND_URL || "*",
            credentials: true,
            methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
            allowedHeaders: ['Content-Type', 'Authorization']
        }));
        // 请求体解析
        this.app.use(express_1.default.json({ limit: '10mb' }));
        this.app.use(express_1.default.urlencoded({ extended: true, limit: '10mb' }));
        // 请求日志
        this.app.use(logger_1.requestLogger);
        // 速率限制
        this.app.use(rateLimiter_1.rateLimiter);
        // 静态文件服务
        this.app.use('/uploads', express_1.default.static('uploads'));
    }
    initializeRoutes() {
        // 健康检查
        this.app.get('/health', (req, res) => {
            res.json({
                status: 'OK',
                timestamp: new Date().toISOString(),
                uptime: process.uptime(),
                environment: process.env.NODE_ENV
            });
        });
        // API路由
        this.app.use('/api/auth', auth_1.default);
        this.app.use('/api/users', user_1.default);
        this.app.use('/api/tasks', task_1.default);
        this.app.use('/api/checkin', checkin_1.default);
        this.app.use('/api/social', social_1.default);
        this.app.use('/api/leaderboard', leaderboard_1.default);
        this.app.use('/api/posts', post_1.default);
        this.app.use('/api/upload', upload_1.default);
        // API文档
        this.app.get('/api', (req, res) => {
            res.json({
                name: 'WeightHabit API',
                version: '1.0.0',
                description: '减肥习惯养成APP后端API服务',
                endpoints: {
                    auth: '/api/auth',
                    users: '/api/users',
                    tasks: '/api/tasks',
                    checkin: '/api/checkin',
                    social: '/api/social',
                    leaderboard: '/api/leaderboard',
                    posts: '/api/posts',
                    upload: '/api/upload'
                }
            });
        });
    }
    initializeErrorHandling() {
        // 404处理
        this.app.use(errorHandler_1.notFound);
        // 全局错误处理
        this.app.use(errorHandler_1.errorHandler);
    }
    initializeSocket() {
        // 初始化Socket.IO处理器
        (0, handlers_1.initializeSocketHandlers)(this.io);
    }
    async start() {
        try {
            // 测试数据库连接
            const dbConnected = await (0, database_1.testConnection)();
            if (!dbConnected) {
                throw new Error('Database connection failed');
            }
            // 连接Redis
            await redis_1.redisConfig.connect();
            // 启动服务器
            this.server.listen(this.port, () => {
                console.log(`
🚀 WeightHabit API Server is running!
📍 Local:            http://localhost:${this.port}
🌍 Environment:      ${process.env.NODE_ENV || 'development'}
📊 Health Check:     http://localhost:${this.port}/health
📚 API Docs:         http://localhost:${this.port}/api
⚡ Socket.IO:        enabled
        `);
            });
            // 优雅关闭处理
            this.setupGracefulShutdown();
        }
        catch (error) {
            console.error('❌ Failed to start server:', error);
            process.exit(1);
        }
    }
    setupGracefulShutdown() {
        const shutdown = async (signal) => {
            console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
            // 停止接受新连接
            this.server.close(async () => {
                console.log('📡 HTTP server closed');
                try {
                    // 关闭Socket.IO
                    this.io.close();
                    console.log('🔌 Socket.IO closed');
                    // 关闭Redis连接
                    await redis_1.redisConfig.disconnect();
                    console.log('📦 Redis disconnected');
                    console.log('✅ Graceful shutdown completed');
                    process.exit(0);
                }
                catch (error) {
                    console.error('❌ Error during shutdown:', error);
                    process.exit(1);
                }
            });
            // 强制退出超时
            setTimeout(() => {
                console.error('⏰ Shutdown timeout exceeded, forcing exit');
                process.exit(1);
            }, 30000);
        };
        process.on('SIGTERM', () => shutdown('SIGTERM'));
        process.on('SIGINT', () => shutdown('SIGINT'));
    }
    getApp() {
        return this.app;
    }
    getIO() {
        return this.io;
    }
}
// 创建并启动服务器
const server = new Server();
// 仅在直接运行此文件时启动服务器
if (require.main === module) {
    server.start().catch((error) => {
        console.error('Failed to start server:', error);
        process.exit(1);
    });
}
exports.default = server;
//# sourceMappingURL=server.js.map