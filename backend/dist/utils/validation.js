"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.passwordResetSchema = exports.userUpdateSchema = exports.uuidSchema = exports.verificationCodeSchema = exports.phoneSchema = exports.dateRangeSchema = exports.paginationSchema = exports.commentSchema = exports.postSchema = exports.weightRecordSchema = exports.taskCompletionSchema = exports.taskSelectionSchema = exports.userLoginSchema = exports.userRegistrationSchema = exports.validateSchema = void 0;
const joi_1 = __importDefault(require("joi"));
const errors_1 = require("./errors");
/**
 * 通用验证函数
 */
const validateSchema = (schema, data) => {
    const { error, value } = schema.validate(data, {
        abortEarly: false,
        stripUnknown: true,
    });
    if (error) {
        const message = error.details.map(detail => detail.message).join(', ');
        throw new errors_1.ValidationError(message);
    }
    return value;
};
exports.validateSchema = validateSchema;
/**
 * 用户注册验证
 */
exports.userRegistrationSchema = joi_1.default.object({
    phone: joi_1.default.string()
        .pattern(/^1[3-9]\d{9}$/)
        .messages({
        'string.pattern.base': '请输入有效的手机号码',
    }),
    email: joi_1.default.string()
        .email()
        .messages({
        'string.email': '请输入有效的邮箱地址',
    }),
    nickname: joi_1.default.string()
        .min(1)
        .max(50)
        .required()
        .messages({
        'string.min': '昵称不能为空',
        'string.max': '昵称不能超过50个字符',
        'any.required': '昵称是必填项',
    }),
    password: joi_1.default.string()
        .min(6)
        .max(20)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{6,}$/)
        .messages({
        'string.min': '密码至少需要6个字符',
        'string.max': '密码不能超过20个字符',
        'string.pattern.base': '密码必须包含大小写字母和数字',
    }),
    gender: joi_1.default.string()
        .valid('male', 'female', 'other')
        .messages({
        'any.only': '性别只能是 male、female 或 other',
    }),
    age: joi_1.default.number()
        .integer()
        .min(12)
        .max(120)
        .messages({
        'number.min': '年龄不能小于12岁',
        'number.max': '年龄不能大于120岁',
    }),
    current_weight: joi_1.default.number()
        .positive()
        .max(500)
        .messages({
        'number.positive': '体重必须是正数',
        'number.max': '体重不能超过500kg',
    }),
    target_weight: joi_1.default.number()
        .positive()
        .max(500)
        .messages({
        'number.positive': '目标体重必须是正数',
        'number.max': '目标体重不能超过500kg',
    }),
    target_date: joi_1.default.date()
        .min('now')
        .messages({
        'date.min': '目标日期不能是过去的日期',
    }),
    exercise_level: joi_1.default.string()
        .valid('none', 'light', 'medium', 'heavy')
        .default('none')
        .messages({
        'any.only': '运动水平只能是 none、light、medium 或 heavy',
    }),
    dietary_preferences: joi_1.default.array()
        .items(joi_1.default.string())
        .max(10)
        .messages({
        'array.max': '饮食偏好最多选择10项',
    }),
    sleep_time: joi_1.default.string()
        .pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .messages({
        'string.pattern.base': '请输入有效的时间格式 (HH:MM)',
    }),
    wake_time: joi_1.default.string()
        .pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
        .messages({
        'string.pattern.base': '请输入有效的时间格式 (HH:MM)',
    }),
    wechat_openid: joi_1.default.string(),
    apple_user_id: joi_1.default.string(),
}).or('phone', 'email', 'wechat_openid', 'apple_user_id').messages({
    'object.missing': '必须提供手机号、邮箱、微信或Apple ID中的一种',
});
/**
 * 用户登录验证
 */
exports.userLoginSchema = joi_1.default.object({
    phone: joi_1.default.string().pattern(/^1[3-9]\d{9}$/),
    email: joi_1.default.string().email(),
    password: joi_1.default.string(),
    verification_code: joi_1.default.string().length(6).pattern(/^\d{6}$/),
    wechat_code: joi_1.default.string(),
    apple_identity_token: joi_1.default.string(),
}).or('phone', 'email', 'wechat_code', 'apple_identity_token').messages({
    'object.missing': '必须提供手机号、邮箱、微信或Apple登录信息',
});
/**
 * 任务选择验证
 */
exports.taskSelectionSchema = joi_1.default.object({
    task_ids: joi_1.default.array()
        .items(joi_1.default.string().uuid())
        .min(1)
        .max(3)
        .required()
        .messages({
        'array.min': '至少选择1个任务',
        'array.max': '最多选择3个任务',
        'any.required': '任务列表是必填项',
    }),
    date: joi_1.default.date().default(() => new Date()),
});
/**
 * 任务完成验证
 */
exports.taskCompletionSchema = joi_1.default.object({
    task_id: joi_1.default.string()
        .uuid()
        .required()
        .messages({
        'any.required': '任务ID是必填项',
        'string.uuid': '任务ID格式无效',
    }),
    note: joi_1.default.string()
        .max(500)
        .messages({
        'string.max': '备注不能超过500个字符',
    }),
    photo_url: joi_1.default.string()
        .uri()
        .messages({
        'string.uri': '图片URL格式无效',
    }),
});
/**
 * 体重记录验证
 */
exports.weightRecordSchema = joi_1.default.object({
    weight: joi_1.default.number()
        .positive()
        .max(500)
        .required()
        .messages({
        'number.positive': '体重必须是正数',
        'number.max': '体重不能超过500kg',
        'any.required': '体重是必填项',
    }),
    date: joi_1.default.date().default(() => new Date()),
    note: joi_1.default.string()
        .max(200)
        .messages({
        'string.max': '备注不能超过200个字符',
    }),
});
/**
 * 发布动态验证
 */
exports.postSchema = joi_1.default.object({
    content: joi_1.default.string()
        .min(1)
        .max(2000)
        .required()
        .messages({
        'string.min': '内容不能为空',
        'string.max': '内容不能超过2000个字符',
        'any.required': '内容是必填项',
    }),
    images: joi_1.default.array()
        .items(joi_1.default.string().uri())
        .max(9)
        .messages({
        'array.max': '最多上传9张图片',
    }),
    post_type: joi_1.default.string()
        .valid('checkin', 'experience', 'recipe', 'exercise')
        .default('checkin')
        .messages({
        'any.only': '动态类型只能是 checkin、experience、recipe 或 exercise',
    }),
    is_public: joi_1.default.boolean().default(true),
});
/**
 * 评论验证
 */
exports.commentSchema = joi_1.default.object({
    content: joi_1.default.string()
        .min(1)
        .max(500)
        .required()
        .messages({
        'string.min': '评论内容不能为空',
        'string.max': '评论内容不能超过500个字符',
        'any.required': '评论内容是必填项',
    }),
    parent_id: joi_1.default.string().uuid(),
});
/**
 * 分页验证
 */
exports.paginationSchema = joi_1.default.object({
    page: joi_1.default.number()
        .integer()
        .min(1)
        .default(1)
        .messages({
        'number.min': '页码必须大于0',
    }),
    limit: joi_1.default.number()
        .integer()
        .min(1)
        .max(100)
        .default(20)
        .messages({
        'number.min': '每页数量必须大于0',
        'number.max': '每页数量不能超过100',
    }),
});
/**
 * 日期范围验证
 */
exports.dateRangeSchema = joi_1.default.object({
    start_date: joi_1.default.date(),
    end_date: joi_1.default.date().min(joi_1.default.ref('start_date')).messages({
        'date.min': '结束日期不能早于开始日期',
    }),
});
/**
 * 手机号验证
 */
exports.phoneSchema = joi_1.default.string()
    .pattern(/^1[3-9]\d{9}$/)
    .required()
    .messages({
    'string.pattern.base': '请输入有效的手机号码',
    'any.required': '手机号码是必填项',
});
/**
 * 验证码验证
 */
exports.verificationCodeSchema = joi_1.default.string()
    .length(6)
    .pattern(/^\d{6}$/)
    .required()
    .messages({
    'string.length': '验证码必须是6位数字',
    'string.pattern.base': '验证码只能包含数字',
    'any.required': '验证码是必填项',
});
/**
 * UUID验证
 */
exports.uuidSchema = joi_1.default.string()
    .uuid()
    .required()
    .messages({
    'string.uuid': 'ID格式无效',
    'any.required': 'ID是必填项',
});
/**
 * 用户资料更新验证
 */
exports.userUpdateSchema = joi_1.default.object({
    nickname: joi_1.default.string().min(1).max(50),
    avatar: joi_1.default.string().uri(),
    gender: joi_1.default.string().valid('male', 'female', 'other'),
    age: joi_1.default.number().integer().min(12).max(120),
    current_weight: joi_1.default.number().positive().max(500),
    target_weight: joi_1.default.number().positive().max(500),
    target_date: joi_1.default.date().min('now'),
    exercise_level: joi_1.default.string().valid('none', 'light', 'medium', 'heavy'),
    dietary_preferences: joi_1.default.array().items(joi_1.default.string()).max(10),
    sleep_time: joi_1.default.string().pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
    wake_time: joi_1.default.string().pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
});
/**
 * 密码重置验证
 */
exports.passwordResetSchema = joi_1.default.object({
    phone: exports.phoneSchema,
    verification_code: exports.verificationCodeSchema,
    new_password: joi_1.default.string()
        .min(6)
        .max(20)
        .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{6,}$/)
        .required()
        .messages({
        'string.min': '密码至少需要6个字符',
        'string.max': '密码不能超过20个字符',
        'string.pattern.base': '密码必须包含大小写字母和数字',
        'any.required': '新密码是必填项',
    }),
});
exports.default = {
    validateSchema: exports.validateSchema,
    userRegistrationSchema: exports.userRegistrationSchema,
    userLoginSchema: exports.userLoginSchema,
    taskSelectionSchema: exports.taskSelectionSchema,
    taskCompletionSchema: exports.taskCompletionSchema,
    weightRecordSchema: exports.weightRecordSchema,
    postSchema: exports.postSchema,
    commentSchema: exports.commentSchema,
    paginationSchema: exports.paginationSchema,
    dateRangeSchema: exports.dateRangeSchema,
    phoneSchema: exports.phoneSchema,
    verificationCodeSchema: exports.verificationCodeSchema,
    uuidSchema: exports.uuidSchema,
    userUpdateSchema: exports.userUpdateSchema,
    passwordResetSchema: exports.passwordResetSchema,
};
//# sourceMappingURL=validation.js.map