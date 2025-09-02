import { Request, Response, NextFunction } from 'express';
import winston from 'winston';
import path from 'path';

// 创建logger实例
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({
      format: 'YYYY-MM-DD HH:mm:ss'
    }),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'weighthabit-api' },
  transports: [
    // 错误日志文件
    new winston.transports.File({
      filename: path.join('logs', 'error.log'),
      level: 'error',
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 5,
    }),
    // 所有日志文件
    new winston.transports.File({
      filename: path.join('logs', 'combined.log'),
      maxsize: 10 * 1024 * 1024, // 10MB
      maxFiles: 10,
    }),
  ],
});

// 开发环境添加控制台输出
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize(),
      winston.format.simple()
    )
  }));
}

/**
 * 请求日志中间件
 */
export const requestLogger = (req: Request, res: Response, next: NextFunction): void => {
  const start = Date.now();
  
  // 记录请求开始
  const requestInfo = {
    method: req.method,
    url: req.url,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    contentLength: req.get('Content-Length'),
    userId: (req as any).user_id,
  };

  logger.info('Request started', requestInfo);

  // 监听响应结束
  res.on('finish', () => {
    const duration = Date.now() - start;
    const responseInfo = {
      ...requestInfo,
      statusCode: res.statusCode,
      contentLength: res.get('Content-Length'),
      duration: `${duration}ms`,
    };

    // 根据状态码决定日志级别
    if (res.statusCode >= 500) {
      logger.error('Request completed with server error', responseInfo);
    } else if (res.statusCode >= 400) {
      logger.warn('Request completed with client error', responseInfo);
    } else {
      logger.info('Request completed successfully', responseInfo);
    }
  });

  next();
};

/**
 * 记录用户活动
 */
export const logUserActivity = (
  userId: string,
  action: string,
  details?: Record<string, any>
): void => {
  logger.info('User activity', {
    userId,
    action,
    details,
    timestamp: new Date().toISOString(),
  });
};

/**
 * 记录业务事件
 */
export const logBusinessEvent = (
  event: string,
  data: Record<string, any>
): void => {
  logger.info('Business event', {
    event,
    data,
    timestamp: new Date().toISOString(),
  });
};

/**
 * 记录安全事件
 */
export const logSecurityEvent = (
  event: string,
  data: Record<string, any>,
  severity: 'low' | 'medium' | 'high' = 'medium'
): void => {
  const logData = {
    event,
    severity,
    data,
    timestamp: new Date().toISOString(),
  };

  if (severity === 'high') {
    logger.error('Security event', logData);
  } else if (severity === 'medium') {
    logger.warn('Security event', logData);
  } else {
    logger.info('Security event', logData);
  }
};

/**
 * 记录性能指标
 */
export const logPerformance = (
  operation: string,
  duration: number,
  metadata?: Record<string, any>
): void => {
  logger.info('Performance metric', {
    operation,
    duration: `${duration}ms`,
    metadata,
    timestamp: new Date().toISOString(),
  });
};

/**
 * 记录数据库操作
 */
export const logDatabaseOperation = (
  operation: string,
  table: string,
  duration?: number,
  error?: Error
): void => {
  const logData = {
    operation,
    table,
    duration: duration ? `${duration}ms` : undefined,
    timestamp: new Date().toISOString(),
  };

  if (error) {
    logger.error('Database operation failed', {
      ...logData,
      error: error.message,
      stack: error.stack,
    });
  } else {
    logger.info('Database operation completed', logData);
  }
};

/**
 * 记录外部API调用
 */
export const logExternalAPICall = (
  service: string,
  endpoint: string,
  method: string,
  statusCode?: number,
  duration?: number,
  error?: Error
): void => {
  const logData = {
    service,
    endpoint,
    method,
    statusCode,
    duration: duration ? `${duration}ms` : undefined,
    timestamp: new Date().toISOString(),
  };

  if (error || (statusCode && statusCode >= 400)) {
    logger.error('External API call failed', {
      ...logData,
      error: error?.message,
    });
  } else {
    logger.info('External API call completed', logData);
  }
};

/**
 * 创建日志目录
 */
import fs from 'fs';

const logsDir = path.join(process.cwd(), 'logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

export {
  logger,
};

export default {
  logger,
  requestLogger,
  logUserActivity,
  logBusinessEvent,
  logSecurityEvent,
  logPerformance,
  logDatabaseOperation,
  logExternalAPICall,
};

