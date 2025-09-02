import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';

import { testConnection } from './config/database';
import { redisConfig } from './config/redis';
import { errorHandler, notFound } from './middleware/errorHandler';
import { requestLogger } from './middleware/logger';
import { rateLimiter } from './middleware/rateLimiter';

// 导入路由
import authRoutes from './routes/auth';
import userRoutes from './routes/user';
import taskRoutes from './routes/task';
import checkinRoutes from './routes/checkin';
import socialRoutes from './routes/social';
import leaderboardRoutes from './routes/leaderboard';
import postRoutes from './routes/post';
import uploadRoutes from './routes/upload';

// 导入Socket.io处理器
import { initializeSocketHandlers } from './socket/handlers';

// 加载环境变量
dotenv.config();

class Server {
  private app: express.Application;
  private server: any;
  private io: SocketIOServer;
  private port: number;

  constructor() {
    this.app = express();
    this.port = parseInt(process.env.PORT || '3000');
    this.server = createServer(this.app);
    
    // 初始化Socket.IO
    this.io = new SocketIOServer(this.server, {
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

  private initializeMiddleware(): void {
    // 安全中间件
    this.app.use(helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }
    }));

    // CORS配置
    this.app.use(cors({
      origin: process.env.FRONTEND_URL || "*",
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization']
    }));

    // 请求体解析
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // 请求日志
    this.app.use(requestLogger);

    // 速率限制
    this.app.use(rateLimiter);

    // 静态文件服务
    this.app.use('/uploads', express.static('uploads'));
  }

  private initializeRoutes(): void {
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
    this.app.use('/api/auth', authRoutes);
    this.app.use('/api/users', userRoutes);
    this.app.use('/api/tasks', taskRoutes);
    this.app.use('/api/checkin', checkinRoutes);
    this.app.use('/api/social', socialRoutes);
    this.app.use('/api/leaderboard', leaderboardRoutes);
    this.app.use('/api/posts', postRoutes);
    this.app.use('/api/upload', uploadRoutes);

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

  private initializeErrorHandling(): void {
    // 404处理
    this.app.use(notFound);
    
    // 全局错误处理
    this.app.use(errorHandler);
  }

  private initializeSocket(): void {
    // 初始化Socket.IO处理器
    initializeSocketHandlers(this.io);
  }

  public async start(): Promise<void> {
    try {
      // 测试数据库连接
      const dbConnected = await testConnection();
      if (!dbConnected) {
        throw new Error('Database connection failed');
      }

      // 连接Redis
      await redisConfig.connect();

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

    } catch (error) {
      console.error('❌ Failed to start server:', error);
      process.exit(1);
    }
  }

  private setupGracefulShutdown(): void {
    const shutdown = async (signal: string) => {
      console.log(`\n🛑 Received ${signal}. Starting graceful shutdown...`);
      
      // 停止接受新连接
      this.server.close(async () => {
        console.log('📡 HTTP server closed');
        
        try {
          // 关闭Socket.IO
          this.io.close();
          console.log('🔌 Socket.IO closed');
          
          // 关闭Redis连接
          await redisConfig.disconnect();
          console.log('📦 Redis disconnected');
          
          console.log('✅ Graceful shutdown completed');
          process.exit(0);
        } catch (error) {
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

  public getApp(): express.Application {
    return this.app;
  }

  public getIO(): SocketIOServer {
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

export default server;

