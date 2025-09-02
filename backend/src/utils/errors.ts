/**
 * 自定义应用错误类
 */
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

/**
 * 验证错误
 */
export class ValidationError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

/**
 * 认证错误
 */
export class AuthenticationError extends AppError {
  constructor(message: string = '认证失败') {
    super(message, 401);
  }
}

/**
 * 授权错误
 */
export class AuthorizationError extends AppError {
  constructor(message: string = '权限不足') {
    super(message, 403);
  }
}

/**
 * 资源不存在错误
 */
export class NotFoundError extends AppError {
  constructor(resource: string = '资源') {
    super(`${resource}不存在`, 404);
  }
}

/**
 * 冲突错误
 */
export class ConflictError extends AppError {
  constructor(message: string) {
    super(message, 409);
  }
}

/**
 * 服务器错误
 */
export class InternalServerError extends AppError {
  constructor(message: string = '服务器内部错误') {
    super(message, 500);
  }
}

/**
 * 业务逻辑错误
 */
export class BusinessError extends AppError {
  constructor(message: string, statusCode: number = 400) {
    super(message, statusCode);
  }
}

/**
 * 外部服务错误
 */
export class ExternalServiceError extends AppError {
  constructor(service: string, message: string = '外部服务调用失败') {
    super(`${service}: ${message}`, 503);
  }
}

/**
 * 速率限制错误
 */
export class RateLimitError extends AppError {
  constructor(message: string = '请求过于频繁') {
    super(message, 429);
  }
}

/**
 * 文件上传错误
 */
export class FileUploadError extends AppError {
  constructor(message: string) {
    super(message, 400);
  }
}

/**
 * 数据库错误处理器
 */
export const handleDatabaseError = (error: any): AppError => {
  // PostgreSQL 错误代码
  switch (error.code) {
    case '23505': // 唯一约束违反
      if (error.constraint?.includes('phone')) {
        return new ConflictError('手机号码已被注册');
      }
      if (error.constraint?.includes('email')) {
        return new ConflictError('邮箱地址已被注册');
      }
      return new ConflictError('数据已存在');
    
    case '23503': // 外键约束违反
      return new ValidationError('关联数据不存在');
    
    case '23514': // 检查约束违反
      return new ValidationError('数据格式不正确');
    
    case '42P01': // 表不存在
      return new InternalServerError('数据表不存在');
    
    case 'ECONNREFUSED':
      return new InternalServerError('数据库连接失败');
    
    default:
      console.error('Database error:', error);
      return new InternalServerError('数据库操作失败');
  }
};

/**
 * Redis错误处理器
 */
export const handleRedisError = (error: any): AppError => {
  console.error('Redis error:', error);
  
  if (error.code === 'ECONNREFUSED') {
    return new InternalServerError('缓存服务连接失败');
  }
  
  return new InternalServerError('缓存操作失败');
};

/**
 * 创建错误响应
 */
export const createErrorResponse = (error: Error) => {
  let statusCode = 500;
  let message = '服务器内部错误';

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  }

  return {
    success: false,
    message,
    timestamp: new Date().toISOString(),
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  };
};

export default {
  AppError,
  ValidationError,
  AuthenticationError,
  AuthorizationError,
  NotFoundError,
  ConflictError,
  InternalServerError,
  BusinessError,
  ExternalServiceError,
  RateLimitError,
  FileUploadError,
  handleDatabaseError,
  handleRedisError,
  createErrorResponse,
};


