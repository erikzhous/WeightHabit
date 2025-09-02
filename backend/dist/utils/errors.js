"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createErrorResponse = exports.handleRedisError = exports.handleDatabaseError = exports.FileUploadError = exports.RateLimitError = exports.ExternalServiceError = exports.BusinessError = exports.InternalServerError = exports.ConflictError = exports.NotFoundError = exports.AuthorizationError = exports.AuthenticationError = exports.ValidationError = exports.AppError = void 0;
/**
 * 自定义应用错误类
 */
class AppError extends Error {
    constructor(message, statusCode) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Error.captureStackTrace(this, this.constructor);
    }
}
exports.AppError = AppError;
/**
 * 验证错误
 */
class ValidationError extends AppError {
    constructor(message) {
        super(message, 400);
    }
}
exports.ValidationError = ValidationError;
/**
 * 认证错误
 */
class AuthenticationError extends AppError {
    constructor(message = '认证失败') {
        super(message, 401);
    }
}
exports.AuthenticationError = AuthenticationError;
/**
 * 授权错误
 */
class AuthorizationError extends AppError {
    constructor(message = '权限不足') {
        super(message, 403);
    }
}
exports.AuthorizationError = AuthorizationError;
/**
 * 资源不存在错误
 */
class NotFoundError extends AppError {
    constructor(resource = '资源') {
        super(`${resource}不存在`, 404);
    }
}
exports.NotFoundError = NotFoundError;
/**
 * 冲突错误
 */
class ConflictError extends AppError {
    constructor(message) {
        super(message, 409);
    }
}
exports.ConflictError = ConflictError;
/**
 * 服务器错误
 */
class InternalServerError extends AppError {
    constructor(message = '服务器内部错误') {
        super(message, 500);
    }
}
exports.InternalServerError = InternalServerError;
/**
 * 业务逻辑错误
 */
class BusinessError extends AppError {
    constructor(message, statusCode = 400) {
        super(message, statusCode);
    }
}
exports.BusinessError = BusinessError;
/**
 * 外部服务错误
 */
class ExternalServiceError extends AppError {
    constructor(service, message = '外部服务调用失败') {
        super(`${service}: ${message}`, 503);
    }
}
exports.ExternalServiceError = ExternalServiceError;
/**
 * 速率限制错误
 */
class RateLimitError extends AppError {
    constructor(message = '请求过于频繁') {
        super(message, 429);
    }
}
exports.RateLimitError = RateLimitError;
/**
 * 文件上传错误
 */
class FileUploadError extends AppError {
    constructor(message) {
        super(message, 400);
    }
}
exports.FileUploadError = FileUploadError;
/**
 * 数据库错误处理器
 */
const handleDatabaseError = (error) => {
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
exports.handleDatabaseError = handleDatabaseError;
/**
 * Redis错误处理器
 */
const handleRedisError = (error) => {
    console.error('Redis error:', error);
    if (error.code === 'ECONNREFUSED') {
        return new InternalServerError('缓存服务连接失败');
    }
    return new InternalServerError('缓存操作失败');
};
exports.handleRedisError = handleRedisError;
/**
 * 创建错误响应
 */
const createErrorResponse = (error) => {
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
exports.createErrorResponse = createErrorResponse;
exports.default = {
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
    handleDatabaseError: exports.handleDatabaseError,
    handleRedisError: exports.handleRedisError,
    createErrorResponse: exports.createErrorResponse,
};
//# sourceMappingURL=errors.js.map