import Joi from 'joi';
import { ValidationError } from './errors';

/**
 * 通用验证函数
 */
export const validateSchema = (schema: Joi.ObjectSchema, data: any): any => {
  const { error, value } = schema.validate(data, {
    abortEarly: false,
    stripUnknown: true,
  });

  if (error) {
    const message = error.details.map(detail => detail.message).join(', ');
    throw new ValidationError(message);
  }

  return value;
};

/**
 * 用户注册验证
 */
export const userRegistrationSchema = Joi.object({
  phone: Joi.string()
    .pattern(/^1[3-9]\d{9}$/)
    .messages({
      'string.pattern.base': '请输入有效的手机号码',
    }),
  email: Joi.string()
    .email()
    .messages({
      'string.email': '请输入有效的邮箱地址',
    }),
  nickname: Joi.string()
    .min(1)
    .max(50)
    .required()
    .messages({
      'string.min': '昵称不能为空',
      'string.max': '昵称不能超过50个字符',
      'any.required': '昵称是必填项',
    }),
  password: Joi.string()
    .min(6)
    .max(20)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d@$!%*?&]{6,}$/)
    .messages({
      'string.min': '密码至少需要6个字符',
      'string.max': '密码不能超过20个字符',
      'string.pattern.base': '密码必须包含大小写字母和数字',
    }),
  gender: Joi.string()
    .valid('male', 'female', 'other')
    .messages({
      'any.only': '性别只能是 male、female 或 other',
    }),
  age: Joi.number()
    .integer()
    .min(12)
    .max(120)
    .messages({
      'number.min': '年龄不能小于12岁',
      'number.max': '年龄不能大于120岁',
    }),
  current_weight: Joi.number()
    .positive()
    .max(500)
    .messages({
      'number.positive': '体重必须是正数',
      'number.max': '体重不能超过500kg',
    }),
  target_weight: Joi.number()
    .positive()
    .max(500)
    .messages({
      'number.positive': '目标体重必须是正数',
      'number.max': '目标体重不能超过500kg',
    }),
  target_date: Joi.date()
    .min('now')
    .messages({
      'date.min': '目标日期不能是过去的日期',
    }),
  exercise_level: Joi.string()
    .valid('none', 'light', 'medium', 'heavy')
    .default('none')
    .messages({
      'any.only': '运动水平只能是 none、light、medium 或 heavy',
    }),
  dietary_preferences: Joi.array()
    .items(Joi.string())
    .max(10)
    .messages({
      'array.max': '饮食偏好最多选择10项',
    }),
  sleep_time: Joi.string()
    .pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .messages({
      'string.pattern.base': '请输入有效的时间格式 (HH:MM)',
    }),
  wake_time: Joi.string()
    .pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .messages({
      'string.pattern.base': '请输入有效的时间格式 (HH:MM)',
    }),
  wechat_openid: Joi.string(),
  apple_user_id: Joi.string(),
}).or('phone', 'email', 'wechat_openid', 'apple_user_id').messages({
  'object.missing': '必须提供手机号、邮箱、微信或Apple ID中的一种',
});

/**
 * 用户登录验证
 */
export const userLoginSchema = Joi.object({
  phone: Joi.string().pattern(/^1[3-9]\d{9}$/),
  email: Joi.string().email(),
  password: Joi.string(),
  verification_code: Joi.string().length(6).pattern(/^\d{6}$/),
  wechat_code: Joi.string(),
  apple_identity_token: Joi.string(),
}).or('phone', 'email', 'wechat_code', 'apple_identity_token').messages({
  'object.missing': '必须提供手机号、邮箱、微信或Apple登录信息',
});

/**
 * 任务选择验证
 */
export const taskSelectionSchema = Joi.object({
  task_ids: Joi.array()
    .items(Joi.string().uuid())
    .min(1)
    .max(3)
    .required()
    .messages({
      'array.min': '至少选择1个任务',
      'array.max': '最多选择3个任务',
      'any.required': '任务列表是必填项',
    }),
  date: Joi.date().default(() => new Date()),
});

/**
 * 任务完成验证
 */
export const taskCompletionSchema = Joi.object({
  task_id: Joi.string()
    .uuid()
    .required()
    .messages({
      'any.required': '任务ID是必填项',
      'string.uuid': '任务ID格式无效',
    }),
  note: Joi.string()
    .max(500)
    .messages({
      'string.max': '备注不能超过500个字符',
    }),
  photo_url: Joi.string()
    .uri()
    .messages({
      'string.uri': '图片URL格式无效',
    }),
});

/**
 * 体重记录验证
 */
export const weightRecordSchema = Joi.object({
  weight: Joi.number()
    .positive()
    .max(500)
    .required()
    .messages({
      'number.positive': '体重必须是正数',
      'number.max': '体重不能超过500kg',
      'any.required': '体重是必填项',
    }),
  date: Joi.date().default(() => new Date()),
  note: Joi.string()
    .max(200)
    .messages({
      'string.max': '备注不能超过200个字符',
    }),
});

/**
 * 发布动态验证
 */
export const postSchema = Joi.object({
  content: Joi.string()
    .min(1)
    .max(2000)
    .required()
    .messages({
      'string.min': '内容不能为空',
      'string.max': '内容不能超过2000个字符',
      'any.required': '内容是必填项',
    }),
  images: Joi.array()
    .items(Joi.string().uri())
    .max(9)
    .messages({
      'array.max': '最多上传9张图片',
    }),
  post_type: Joi.string()
    .valid('checkin', 'experience', 'recipe', 'exercise')
    .default('checkin')
    .messages({
      'any.only': '动态类型只能是 checkin、experience、recipe 或 exercise',
    }),
  is_public: Joi.boolean().default(true),
});

/**
 * 评论验证
 */
export const commentSchema = Joi.object({
  content: Joi.string()
    .min(1)
    .max(500)
    .required()
    .messages({
      'string.min': '评论内容不能为空',
      'string.max': '评论内容不能超过500个字符',
      'any.required': '评论内容是必填项',
    }),
  parent_id: Joi.string().uuid(),
});

/**
 * 分页验证
 */
export const paginationSchema = Joi.object({
  page: Joi.number()
    .integer()
    .min(1)
    .default(1)
    .messages({
      'number.min': '页码必须大于0',
    }),
  limit: Joi.number()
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
export const dateRangeSchema = Joi.object({
  start_date: Joi.date(),
  end_date: Joi.date().min(Joi.ref('start_date')).messages({
    'date.min': '结束日期不能早于开始日期',
  }),
});

/**
 * 手机号验证
 */
export const phoneSchema = Joi.string()
  .pattern(/^1[3-9]\d{9}$/)
  .required()
  .messages({
    'string.pattern.base': '请输入有效的手机号码',
    'any.required': '手机号码是必填项',
  });

/**
 * 验证码验证
 */
export const verificationCodeSchema = Joi.string()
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
export const uuidSchema = Joi.string()
  .uuid()
  .required()
  .messages({
    'string.uuid': 'ID格式无效',
    'any.required': 'ID是必填项',
  });

/**
 * 用户资料更新验证
 */
export const userUpdateSchema = Joi.object({
  nickname: Joi.string().min(1).max(50),
  avatar: Joi.string().uri(),
  gender: Joi.string().valid('male', 'female', 'other'),
  age: Joi.number().integer().min(12).max(120),
  current_weight: Joi.number().positive().max(500),
  target_weight: Joi.number().positive().max(500),
  target_date: Joi.date().min('now'),
  exercise_level: Joi.string().valid('none', 'light', 'medium', 'heavy'),
  dietary_preferences: Joi.array().items(Joi.string()).max(10),
  sleep_time: Joi.string().pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
  wake_time: Joi.string().pattern(/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/),
});

/**
 * 密码重置验证
 */
export const passwordResetSchema = Joi.object({
  phone: phoneSchema,
  verification_code: verificationCodeSchema,
  new_password: Joi.string()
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

export default {
  validateSchema,
  userRegistrationSchema,
  userLoginSchema,
  taskSelectionSchema,
  taskCompletionSchema,
  weightRecordSchema,
  postSchema,
  commentSchema,
  paginationSchema,
  dateRangeSchema,
  phoneSchema,
  verificationCodeSchema,
  uuidSchema,
  userUpdateSchema,
  passwordResetSchema,
};


