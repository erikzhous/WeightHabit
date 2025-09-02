import Joi from 'joi';
/**
 * 通用验证函数
 */
export declare const validateSchema: (schema: Joi.ObjectSchema, data: any) => any;
/**
 * 用户注册验证
 */
export declare const userRegistrationSchema: Joi.ObjectSchema<any>;
/**
 * 用户登录验证
 */
export declare const userLoginSchema: Joi.ObjectSchema<any>;
/**
 * 任务选择验证
 */
export declare const taskSelectionSchema: Joi.ObjectSchema<any>;
/**
 * 任务完成验证
 */
export declare const taskCompletionSchema: Joi.ObjectSchema<any>;
/**
 * 体重记录验证
 */
export declare const weightRecordSchema: Joi.ObjectSchema<any>;
/**
 * 发布动态验证
 */
export declare const postSchema: Joi.ObjectSchema<any>;
/**
 * 评论验证
 */
export declare const commentSchema: Joi.ObjectSchema<any>;
/**
 * 分页验证
 */
export declare const paginationSchema: Joi.ObjectSchema<any>;
/**
 * 日期范围验证
 */
export declare const dateRangeSchema: Joi.ObjectSchema<any>;
/**
 * 手机号验证
 */
export declare const phoneSchema: Joi.StringSchema<string>;
/**
 * 验证码验证
 */
export declare const verificationCodeSchema: Joi.StringSchema<string>;
/**
 * UUID验证
 */
export declare const uuidSchema: Joi.StringSchema<string>;
/**
 * 用户资料更新验证
 */
export declare const userUpdateSchema: Joi.ObjectSchema<any>;
/**
 * 密码重置验证
 */
export declare const passwordResetSchema: Joi.ObjectSchema<any>;
declare const _default: {
    validateSchema: (schema: Joi.ObjectSchema, data: any) => any;
    userRegistrationSchema: Joi.ObjectSchema<any>;
    userLoginSchema: Joi.ObjectSchema<any>;
    taskSelectionSchema: Joi.ObjectSchema<any>;
    taskCompletionSchema: Joi.ObjectSchema<any>;
    weightRecordSchema: Joi.ObjectSchema<any>;
    postSchema: Joi.ObjectSchema<any>;
    commentSchema: Joi.ObjectSchema<any>;
    paginationSchema: Joi.ObjectSchema<any>;
    dateRangeSchema: Joi.ObjectSchema<any>;
    phoneSchema: Joi.StringSchema<string>;
    verificationCodeSchema: Joi.StringSchema<string>;
    uuidSchema: Joi.StringSchema<string>;
    userUpdateSchema: Joi.ObjectSchema<any>;
    passwordResetSchema: Joi.ObjectSchema<any>;
};
export default _default;
//# sourceMappingURL=validation.d.ts.map