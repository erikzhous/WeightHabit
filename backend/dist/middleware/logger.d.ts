import { Request, Response, NextFunction } from 'express';
import winston from 'winston';
declare const logger: winston.Logger;
/**
 * 请求日志中间件
 */
export declare const requestLogger: (req: Request, res: Response, next: NextFunction) => void;
/**
 * 记录用户活动
 */
export declare const logUserActivity: (userId: string, action: string, details?: Record<string, any>) => void;
/**
 * 记录业务事件
 */
export declare const logBusinessEvent: (event: string, data: Record<string, any>) => void;
/**
 * 记录安全事件
 */
export declare const logSecurityEvent: (event: string, data: Record<string, any>, severity?: "low" | "medium" | "high") => void;
/**
 * 记录性能指标
 */
export declare const logPerformance: (operation: string, duration: number, metadata?: Record<string, any>) => void;
/**
 * 记录数据库操作
 */
export declare const logDatabaseOperation: (operation: string, table: string, duration?: number, error?: Error) => void;
/**
 * 记录外部API调用
 */
export declare const logExternalAPICall: (service: string, endpoint: string, method: string, statusCode?: number, duration?: number, error?: Error) => void;
export { logger, };
declare const _default: {
    logger: winston.Logger;
    requestLogger: (req: Request, res: Response, next: NextFunction) => void;
    logUserActivity: (userId: string, action: string, details?: Record<string, any>) => void;
    logBusinessEvent: (event: string, data: Record<string, any>) => void;
    logSecurityEvent: (event: string, data: Record<string, any>, severity?: "low" | "medium" | "high") => void;
    logPerformance: (operation: string, duration: number, metadata?: Record<string, any>) => void;
    logDatabaseOperation: (operation: string, table: string, duration?: number, error?: Error) => void;
    logExternalAPICall: (service: string, endpoint: string, method: string, statusCode?: number, duration?: number, error?: Error) => void;
};
export default _default;
//# sourceMappingURL=logger.d.ts.map