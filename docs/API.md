# WeightHabit API 文档

## 基础信息

- **API 版本**: v1.0.0
- **基础URL**: `http://localhost:3000/api`
- **认证方式**: JWT Bearer Token
- **响应格式**: JSON

## 认证

所有需要认证的API请求都需要在请求头中包含JWT令牌：

```
Authorization: Bearer <token>
```

## 通用响应格式

### 成功响应
```json
{
  "success": true,
  "message": "操作成功",
  "data": {},
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

### 错误响应
```json
{
  "success": false,
  "message": "错误信息",
  "error": "详细错误信息",
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

## API 接口

### 认证模块 (`/auth`)

#### 1. 用户注册
- **POST** `/auth/register`
- **描述**: 用户注册
- **认证**: 不需要

**请求参数**:
```json
{
  "phone": "13800138001",
  "nickname": "用户昵称",
  "password": "password123",
  "gender": "male",
  "age": 25,
  "current_weight": 70.5,
  "target_weight": 60.0,
  "exercise_level": "light"
}
```

**响应**:
```json
{
  "success": true,
  "message": "注册成功",
  "data": {
    "user": {
      "id": "uuid",
      "nickname": "用户昵称",
      "phone": "13800138001",
      ...
    },
    "token": "jwt_token"
  }
}
```

#### 2. 用户登录
- **POST** `/auth/login`
- **描述**: 用户登录
- **认证**: 不需要

**请求参数**:
```json
{
  "phone": "13800138001",
  "password": "password123"
}
```

#### 3. 发送验证码
- **POST** `/auth/send-verification`
- **描述**: 发送手机验证码

**请求参数**:
```json
{
  "phone": "13800138001"
}
```

#### 4. 验证码登录
- **POST** `/auth/login-with-code`
- **描述**: 使用验证码登录

**请求参数**:
```json
{
  "phone": "13800138001",
  "verification_code": "123456"
}
```

#### 5. 退出登录
- **POST** `/auth/logout`
- **描述**: 用户退出登录
- **认证**: 需要

### 用户模块 (`/users`)

#### 1. 获取用户资料
- **GET** `/users/profile`
- **描述**: 获取当前用户资料
- **认证**: 需要

#### 2. 更新用户资料
- **PUT** `/users/profile`
- **描述**: 更新用户资料
- **认证**: 需要

**请求参数**:
```json
{
  "nickname": "新昵称",
  "current_weight": 68.0,
  "target_weight": 58.0
}
```

#### 3. 记录体重
- **POST** `/users/weight`
- **描述**: 记录体重数据
- **认证**: 需要

**请求参数**:
```json
{
  "weight": 68.5,
  "date": "2024-01-15",
  "note": "今天感觉不错"
}
```

### 任务模块 (`/tasks`)

#### 1. 获取每日任务
- **GET** `/tasks/daily?date=2024-01-15`
- **描述**: 获取指定日期的每日任务
- **认证**: 需要

**响应**:
```json
{
  "success": true,
  "data": {
    "tasks": [
      {
        "id": "uuid",
        "task": {
          "title": "餐前喝水",
          "description": "午餐前喝300ml水",
          "category": "diet",
          "difficulty": "easy"
        },
        "is_selected": true,
        "is_completed": false
      }
    ],
    "date": "2024-01-15",
    "selected_count": 3
  }
}
```

#### 2. 选择任务
- **POST** `/tasks/select`
- **描述**: 选择每日任务（最多3个）
- **认证**: 需要

**请求参数**:
```json
{
  "task_ids": ["uuid1", "uuid2", "uuid3"]
}
```

#### 3. 获取任务库
- **GET** `/tasks/library?category=diet&difficulty=easy`
- **描述**: 获取任务库
- **认证**: 需要

### 打卡模块 (`/checkin`)

#### 1. 完成任务打卡
- **POST** `/checkin/complete`
- **描述**: 完成任务打卡
- **认证**: 需要

**请求参数**:
```json
{
  "task_id": "uuid",
  "note": "完成了！",
  "photo_url": "https://example.com/photo.jpg"
}
```

**响应**:
```json
{
  "success": true,
  "data": {
    "points_earned": 10,
    "completed_count": 1,
    "selected_count": 3,
    "all_completed": false
  }
}
```

#### 2. 取消任务完成
- **POST** `/checkin/uncomplete`
- **描述**: 取消任务完成状态
- **认证**: 需要

#### 3. 获取打卡统计
- **GET** `/checkin/stats`
- **描述**: 获取用户打卡统计数据
- **认证**: 需要

**响应**:
```json
{
  "success": true,
  "data": {
    "total_checkins": 30,
    "current_streak": 7,
    "max_streak": 15,
    "total_points": 450,
    "avg_completion_rate": "85.5"
  }
}
```

### 社交模块 (`/social`)

#### 1. 搜索用户
- **GET** `/social/search?q=keyword`
- **描述**: 搜索用户
- **认证**: 需要

#### 2. 发送好友请求
- **POST** `/social/friends/request`
- **描述**: 发送好友请求
- **认证**: 需要

#### 3. 获取好友列表
- **GET** `/social/friends`
- **描述**: 获取好友列表
- **认证**: 需要

### 排行榜模块 (`/leaderboard`)

#### 1. 获取排行榜
- **GET** `/leaderboard?type=weekly&friends_only=false`
- **描述**: 获取排行榜数据
- **认证**: 需要

**参数**:
- `type`: 排行榜类型 (`daily`, `weekly`, `monthly`)
- `friends_only`: 是否只显示好友排行
- `page`: 页码
- `limit`: 每页数量

### 动态模块 (`/posts`)

#### 1. 获取动态列表
- **GET** `/posts?type=all&page=1&limit=20`
- **描述**: 获取动态列表
- **认证**: 需要

#### 2. 发布动态
- **POST** `/posts`
- **描述**: 发布新动态
- **认证**: 需要

**请求参数**:
```json
{
  "content": "今天完成了所有任务！",
  "images": ["https://example.com/photo1.jpg"],
  "post_type": "checkin",
  "is_public": true
}
```

## 错误码

| 状态码 | 说明 |
|--------|------|
| 200 | 请求成功 |
| 400 | 请求参数错误 |
| 401 | 未认证或认证失败 |
| 403 | 权限不足 |
| 404 | 资源不存在 |
| 429 | 请求过于频繁 |
| 500 | 服务器内部错误 |

## 速率限制

- 全局速率限制: 每个IP每15分钟最多100个请求
- 认证相关: 每个IP每小时最多10次登录尝试
- 短信验证码: 每个手机号每分钟最多1次
- 文件上传: 每个用户每分钟最多10次

## 分页

支持分页的接口使用以下参数：
- `page`: 页码，从1开始
- `limit`: 每页数量，最大100

响应格式：
```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 100,
    "total_pages": 5,
    "has_next": true,
    "has_prev": false
  }
}
```


