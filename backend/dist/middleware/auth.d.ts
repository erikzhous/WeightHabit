import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../types';
/**
 * JWT认证中间件
 * 验证用户身份并将用户信息添加到请求对象中
 */
export declare const authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
/**
 * 可选认证中间件
 * 如果提供了token则验证，否则继续执行
 */
export declare const optionalAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
/**
 * 管理员权限验证中间件
 */
export declare const requireAdmin: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * 生成JWT token
 */
export declare const generateToken: (userId: string, phone?: string, email?: string) => string;
/**
 * 创建用户会话
 */
export declare const createUserSession: (userId: string, token: string) => Promise<void>;
/**
 * 删除用户会话
 */
export declare const destroyUserSession: (userId: string) => Promise<void>;
/**
 * 验证用户是否为资源所有者
 */
export declare const requireOwnership: (resourceUserIdField?: string) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * 速率限制检查
 */
export declare const checkRateLimit: (action: string, maxAttempts?: number, windowMs?: number) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
declare const _default: {
    authenticate: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
    optionalAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
    requireAdmin: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
    requireOwnership: (resourceUserIdField?: string) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
    generateToken: (userId: string, phone?: string, email?: string) => string;
    createUserSession: (userId: string, token: string) => Promise<void>;
    destroyUserSession: (userId: string) => Promise<void>;
    checkRateLimit: (action: string, maxAttempts?: number, windowMs?: number) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => Promise<void>;
};
export default _default;
//# sourceMappingURL=auth.d.ts.map