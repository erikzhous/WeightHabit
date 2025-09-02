"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.logger = exports.logExternalAPICall = exports.logDatabaseOperation = exports.logPerformance = exports.logSecurityEvent = exports.logBusinessEvent = exports.logUserActivity = exports.requestLogger = void 0;
const winston_1 = __importDefault(require("winston"));
const path_1 = __importDefault(require("path"));
// 创建logger实例
const logger = winston_1.default.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: winston_1.default.format.combine(winston_1.default.format.timestamp({
        format: 'YYYY-MM-DD HH:mm:ss'
    }), winston_1.default.format.errors({ stack: true }), winston_1.default.format.json()),
    defaultMeta: { service: 'weighthabit-api' },
    transports: [
        // 错误日志文件
        new winston_1.default.transports.File({
            filename: path_1.default.join('logs', 'error.log'),
            level: 'error',
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 5,
        }),
        // 所有日志文件
        new winston_1.default.transports.File({
            filename: path_1.default.join('logs', 'combined.log'),
            maxsize: 10 * 1024 * 1024, // 10MB
            maxFiles: 10,
        }),
    ],
});
exports.logger = logger;
// 开发环境添加控制台输出
if (process.env.NODE_ENV !== 'production') {
    logger.add(new winston_1.default.transports.Console({
        format: winston_1.default.format.combine(winston_1.default.format.colorize(), winston_1.default.format.simple())
    }));
}
/**
 * 请求日志中间件
 */
const requestLogger = (req, res, next) => {
    const start = Date.now();
    // 记录请求开始
    const requestInfo = {
        method: req.method,
        url: req.url,
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        contentLength: req.get('Content-Length'),
        userId: req.user_id,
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
        }
        else if (res.statusCode >= 400) {
            logger.warn('Request completed with client error', responseInfo);
        }
        else {
            logger.info('Request completed successfully', responseInfo);
        }
    });
    next();
};
exports.requestLogger = requestLogger;
/**
 * 记录用户活动
 */
const logUserActivity = (userId, action, details) => {
    logger.info('User activity', {
        userId,
        action,
        details,
        timestamp: new Date().toISOString(),
    });
};
exports.logUserActivity = logUserActivity;
/**
 * 记录业务事件
 */
const logBusinessEvent = (event, data) => {
    logger.info('Business event', {
        event,
        data,
        timestamp: new Date().toISOString(),
    });
};
exports.logBusinessEvent = logBusinessEvent;
/**
 * 记录安全事件
 */
const logSecurityEvent = (event, data, severity = 'medium') => {
    const logData = {
        event,
        severity,
        data,
        timestamp: new Date().toISOString(),
    };
    if (severity === 'high') {
        logger.error('Security event', logData);
    }
    else if (severity === 'medium') {
        logger.warn('Security event', logData);
    }
    else {
        logger.info('Security event', logData);
    }
};
exports.logSecurityEvent = logSecurityEvent;
/**
 * 记录性能指标
 */
const logPerformance = (operation, duration, metadata) => {
    logger.info('Performance metric', {
        operation,
        duration: `${duration}ms`,
        metadata,
        timestamp: new Date().toISOString(),
    });
};
exports.logPerformance = logPerformance;
/**
 * 记录数据库操作
 */
const logDatabaseOperation = (operation, table, duration, error) => {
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
    }
    else {
        logger.info('Database operation completed', logData);
    }
};
exports.logDatabaseOperation = logDatabaseOperation;
/**
 * 记录外部API调用
 */
const logExternalAPICall = (service, endpoint, method, statusCode, duration, error) => {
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
    }
    else {
        logger.info('External API call completed', logData);
    }
};
exports.logExternalAPICall = logExternalAPICall;
/**
 * 创建日志目录
 */
const fs_1 = __importDefault(require("fs"));
const logsDir = path_1.default.join(process.cwd(), 'logs');
if (!fs_1.default.existsSync(logsDir)) {
    fs_1.default.mkdirSync(logsDir, { recursive: true });
}
exports.default = {
    logger,
    requestLogger: exports.requestLogger,
    logUserActivity: exports.logUserActivity,
    logBusinessEvent: exports.logBusinessEvent,
    logSecurityEvent: exports.logSecurityEvent,
    logPerformance: exports.logPerformance,
    logDatabaseOperation: exports.logDatabaseOperation,
    logExternalAPICall: exports.logExternalAPICall,
};
//# sourceMappingURL=logger.js.map