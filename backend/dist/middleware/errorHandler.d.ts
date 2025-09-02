import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';
/**
 * 全局错误处理中间件
 */
export declare const errorHandler: (error: Error, req: Request, res: Response, next: NextFunction) => void;
/**
 * 404 错误处理中间件
 */
export declare const notFound: (req: Request, res: Response, next: NextFunction) => void;
/**
 * 异步错误处理包装器
 * 用于包装异步路由处理器，自动捕获Promise rejection
 */
export declare const asyncHandler: (fn: Function) => (req: Request, res: Response, next: NextFunction) => void;
/**
 * 验证错误处理
 */
export declare const validationError: (message: string) => AppError;
/**
 * 认证错误处理
 */
export declare const authError: (message?: string) => AppError;
/**
 * 权限错误处理
 */
export declare const permissionError: (message?: string) => AppError;
/**
 * 资源不存在错误处理
 */
export declare const notFoundError: (resource?: string) => AppError;
/**
 * 冲突错误处理
 */
export declare const conflictError: (message: string) => AppError;
/**
 * 服务器错误处理
 */
export declare const serverError: (message?: string) => AppError;
declare const _default: {
    errorHandler: (error: Error, req: Request, res: Response, next: NextFunction) => void;
    notFound: (req: Request, res: Response, next: NextFunction) => void;
    asyncHandler: (fn: Function) => (req: Request, res: Response, next: NextFunction) => void;
    validationError: (message: string) => AppError;
    authError: (message?: string) => AppError;
    permissionError: (message?: string) => AppError;
    notFoundError: (resource?: string) => AppError;
    conflictError: (message: string) => AppError;
    serverError: (message?: string) => AppError;
};
export default _default;
//# sourceMappingURL=errorHandler.d.ts.map