import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
import { ApiResponse } from '../types';

/**
 * 全局错误处理中间件
 */
export const errorHandler = (
  error: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = 500;
  let message = '服务器内部错误';
  let isOperational = false;

  // 处理自定义应用错误
  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
    isOperational = error.isOperational;
  }
  // 处理数据库错误
  else if (error.name === 'QueryFailedError' || error.name === 'DatabaseError') {
    statusCode = 500;
    message = '数据库操作失败';
    
    // 开发环境显示详细错误信息
    if (process.env.NODE_ENV === 'development') {
      message = error.message;
    }
  }
  // 处理验证错误
  else if (error.name === 'ValidationError') {
    statusCode = 400;
    message = '数据验证失败';
    
    // 如果是Joi验证错误，提取详细信息
    if ('details' in error && Array.isArray((error as any).details)) {
      const details = (error as any).details;
      message = details.map((detail: any) => detail.message).join(', ');
    }
  }
  // 处理JWT错误
  else if (error.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = '访问令牌无效';
  }
  else if (error.name === 'TokenExpiredError') {
    statusCode = 401;
    message = '访问令牌已过期';
  }
  // 处理语法错误
  else if (error.name === 'SyntaxError' && 'body' in error) {
    statusCode = 400;
    message = '请求格式错误';
  }
  // 处理文件上传错误
  else if (error.name === 'MulterError') {
    statusCode = 400;
    const multerError = error as any;
    
    switch (multerError.code) {
      case 'LIMIT_FILE_SIZE':
        message = '文件大小超出限制';
        break;
      case 'LIMIT_FILE_COUNT':
        message = '文件数量超出限制';
        break;
      case 'LIMIT_UNEXPECTED_FILE':
        message = '不支持的文件类型';
        break;
      default:
        message = '文件上传失败';
    }
  }
  // 处理其他已知错误
  else if (error.message) {
    // 在开发环境中显示原始错误信息
    if (process.env.NODE_ENV === 'development') {
      message = error.message;
    }
  }

  // 记录错误日志
  if (!isOperational || statusCode >= 500) {
    console.error('Error Details:', {
      message: error.message,
      stack: error.stack,
      statusCode,
      url: req.url,
      method: req.method,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      userId: (req as any).user_id,
      timestamp: new Date().toISOString(),
    });
  }

  // 构造错误响应
  const errorResponse: ApiResponse = {
    success: false,
    message,
    timestamp: new Date(),
  };

  // 在开发环境中包含错误堆栈
  if (process.env.NODE_ENV === 'development') {
    errorResponse.error = error.stack;
  }

  // 发送错误响应
  res.status(statusCode).json(errorResponse);
};

/**
 * 404 错误处理中间件
 */
export const notFound = (req: Request, res: Response, next: NextFunction): void => {
  const error = new AppError(`路径 ${req.originalUrl} 不存在`, 404);
  next(error);
};

/**
 * 异步错误处理包装器
 * 用于包装异步路由处理器，自动捕获Promise rejection
 */
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};

/**
 * 验证错误处理
 */
export const validationError = (message: string): AppError => {
  return new AppError(message, 400);
};

/**
 * 认证错误处理
 */
export const authError = (message: string = '认证失败'): AppError => {
  return new AppError(message, 401);
};

/**
 * 权限错误处理
 */
export const permissionError = (message: string = '权限不足'): AppError => {
  return new AppError(message, 403);
};

/**
 * 资源不存在错误处理
 */
export const notFoundError = (resource: string = '资源'): AppError => {
  return new AppError(`${resource}不存在`, 404);
};

/**
 * 冲突错误处理
 */
export const conflictError = (message: string): AppError => {
  return new AppError(message, 409);
};

/**
 * 服务器错误处理
 */
export const serverError = (message: string = '服务器内部错误'): AppError => {
  return new AppError(message, 500);
};

export default {
  errorHandler,
  notFound,
  asyncHandler,
  validationError,
  authError,
  permissionError,
  notFoundError,
  conflictError,
  serverError,
};

