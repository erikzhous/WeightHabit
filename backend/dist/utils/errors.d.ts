/**
 * 自定义应用错误类
 */
export declare class AppError extends Error {
    statusCode: number;
    isOperational: boolean;
    constructor(message: string, statusCode: number);
}
/**
 * 验证错误
 */
export declare class ValidationError extends AppError {
    constructor(message: string);
}
/**
 * 认证错误
 */
export declare class AuthenticationError extends AppError {
    constructor(message?: string);
}
/**
 * 授权错误
 */
export declare class AuthorizationError extends AppError {
    constructor(message?: string);
}
/**
 * 资源不存在错误
 */
export declare class NotFoundError extends AppError {
    constructor(resource?: string);
}
/**
 * 冲突错误
 */
export declare class ConflictError extends AppError {
    constructor(message: string);
}
/**
 * 服务器错误
 */
export declare class InternalServerError extends AppError {
    constructor(message?: string);
}
/**
 * 业务逻辑错误
 */
export declare class BusinessError extends AppError {
    constructor(message: string, statusCode?: number);
}
/**
 * 外部服务错误
 */
export declare class ExternalServiceError extends AppError {
    constructor(service: string, message?: string);
}
/**
 * 速率限制错误
 */
export declare class RateLimitError extends AppError {
    constructor(message?: string);
}
/**
 * 文件上传错误
 */
export declare class FileUploadError extends AppError {
    constructor(message: string);
}
/**
 * 数据库错误处理器
 */
export declare const handleDatabaseError: (error: any) => AppError;
/**
 * Redis错误处理器
 */
export declare const handleRedisError: (error: any) => AppError;
/**
 * 创建错误响应
 */
export declare const createErrorResponse: (error: Error) => {
    stack?: string | undefined;
    success: boolean;
    message: string;
    timestamp: string;
};
declare const _default: {
    AppError: typeof AppError;
    ValidationError: typeof ValidationError;
    AuthenticationError: typeof AuthenticationError;
    AuthorizationError: typeof AuthorizationError;
    NotFoundError: typeof NotFoundError;
    ConflictError: typeof ConflictError;
    InternalServerError: typeof InternalServerError;
    BusinessError: typeof BusinessError;
    ExternalServiceError: typeof ExternalServiceError;
    RateLimitError: typeof RateLimitError;
    FileUploadError: typeof FileUploadError;
    handleDatabaseError: (error: any) => AppError;
    handleRedisError: (error: any) => AppError;
    createErrorResponse: (error: Error) => {
        stack?: string | undefined;
        success: boolean;
        message: string;
        timestamp: string;
    };
};
export default _default;
//# sourceMappingURL=errors.d.ts.map