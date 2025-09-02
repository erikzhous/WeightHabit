// 用户相关类型定义
export interface User {
  id: string;
  phone?: string;
  email?: string;
  nickname: string;
  avatar?: string;
  gender?: 'male' | 'female' | 'other';
  age?: number;
  current_weight?: number;
  target_weight?: number;
  target_date?: Date;
  exercise_level?: 'none' | 'light' | 'medium' | 'heavy';
  dietary_preferences?: string[];
  sleep_time?: string;
  wake_time?: string;
  password_hash?: string;
  wechat_openid?: string;
  apple_user_id?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface UserRegistration {
  phone?: string;
  email?: string;
  nickname: string;
  password?: string;
  gender?: 'male' | 'female' | 'other';
  age?: number;
  current_weight?: number;
  target_weight?: number;
  target_date?: Date;
  exercise_level?: 'none' | 'light' | 'medium' | 'heavy';
  dietary_preferences?: string[];
  sleep_time?: string;
  wake_time?: string;
  wechat_openid?: string;
  apple_user_id?: string;
}

export interface UserLogin {
  phone?: string;
  email?: string;
  password?: string;
  verification_code?: string;
  wechat_code?: string;
  apple_identity_token?: string;
}

// 任务相关类型定义
export interface Task {
  id: string;
  title: string;
  description?: string;
  category: 'diet' | 'exercise' | 'lifestyle';
  difficulty: 'easy' | 'medium' | 'hard';
  duration_minutes?: number;
  calories?: number;
  icon?: string;
  is_active: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface DailyTask {
  id: string;
  user_id: string;
  task_id: string;
  task?: Task;
  date: Date;
  is_selected: boolean;
  is_completed: boolean;
  completed_at?: Date;
  note?: string;
  photo_url?: string;
  created_at: Date;
  updated_at: Date;
}

export interface TaskSelection {
  task_ids: string[];
  date?: Date;
}

export interface TaskCompletion {
  task_id: string;
  note?: string;
  photo_url?: string;
}

// 打卡相关类型定义
export interface CheckIn {
  id: string;
  user_id: string;
  date: Date;
  tasks_completed: number;
  tasks_selected: number;
  streak_days: number;
  points_earned: number;
  total_points: number;
  created_at: Date;
  updated_at: Date;
}

// 社交相关类型定义
export interface Friendship {
  id: string;
  user_id: string;
  friend_id: string;
  friend?: User;
  status: 'pending' | 'accepted' | 'blocked';
  requested_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface LeaderboardEntry {
  id: string;
  user_id: string;
  user?: User;
  period_type: 'daily' | 'weekly' | 'monthly';
  period_date: Date;
  points: number;
  rank?: number;
  tasks_completed: number;
  streak_days: number;
  created_at: Date;
  updated_at: Date;
}

// 成就相关类型定义
export interface Achievement {
  id: string;
  name: string;
  description?: string;
  badge_icon?: string;
  condition_type: 'streak' | 'total_tasks' | 'weight_loss' | 'social';
  condition_value: number;
  points_reward: number;
  is_active: boolean;
  created_at: Date;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  achievement?: Achievement;
  achieved_at: Date;
}

// 体重记录相关类型定义
export interface WeightRecord {
  id: string;
  user_id: string;
  weight: number;
  date: Date;
  note?: string;
  created_at: Date;
}

// 社区动态相关类型定义
export interface Post {
  id: string;
  user_id: string;
  user?: User;
  content: string;
  images?: string[];
  post_type: 'checkin' | 'experience' | 'recipe' | 'exercise';
  likes_count: number;
  comments_count: number;
  is_public: boolean;
  is_liked?: boolean;
  created_at: Date;
  updated_at: Date;
}

export interface Like {
  id: string;
  user_id: string;
  post_id: string;
  created_at: Date;
}

export interface Comment {
  id: string;
  user_id: string;
  user?: User;
  post_id: string;
  parent_id?: string;
  content: string;
  created_at: Date;
  updated_at: Date;
}

// 通知相关类型定义
export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  content?: string;
  data?: Record<string, any>;
  is_read: boolean;
  created_at: Date;
}

// API 响应类型定义
export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
  timestamp: Date;
}

export interface PaginatedResponse<T = any> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
    has_next: boolean;
    has_prev: boolean;
  };
}

// JWT 载荷类型定义
export interface JwtPayload {
  user_id: string;
  phone?: string;
  email?: string;
  iat: number;
  exp: number;
}

// 请求扩展类型定义
export interface AuthenticatedRequest extends Express.Request {
  user?: User;
  user_id?: string;
  body: any;
  query: any;
  params: any;
  headers: any;
  ip: string;
}

// 查询参数类型定义
export interface PaginationQuery {
  page?: number;
  limit?: number;
}

export interface DateRangeQuery {
  start_date?: string;
  end_date?: string;
}

export interface LeaderboardQuery extends PaginationQuery {
  period_type?: 'daily' | 'weekly' | 'monthly';
  period_date?: string;
  friends_only?: boolean;
}

export interface PostQuery extends PaginationQuery {
  post_type?: 'checkin' | 'experience' | 'recipe' | 'exercise';
  user_id?: string;
}

// 统计数据类型定义
export interface UserStats {
  total_checkins: number;
  current_streak: number;
  max_streak: number;
  total_tasks_completed: number;
  total_points: number;
  weight_loss: number;
  achievements_count: number;
  friends_count: number;
}

export interface TaskStats {
  category: 'diet' | 'exercise' | 'lifestyle';
  completed_count: number;
  total_count: number;
  completion_rate: number;
}

// 错误类型定义
export class AppError extends Error {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// 环境变量类型定义
export interface EnvironmentConfig {
  PORT: number;
  NODE_ENV: string;
  DATABASE_URL: string;
  REDIS_URL: string;
  JWT_SECRET: string;
  JWT_EXPIRES_IN: string;
  UPLOAD_PATH: string;
  MAX_FILE_SIZE: number;
}
