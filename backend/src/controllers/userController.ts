import { Response } from 'express';
import { pool } from '../config/database';
import { redisConfig, CACHE_KEYS, CACHE_EXPIRY } from '../config/redis';
import { 
  validateSchema, 
  userUpdateSchema,
  weightRecordSchema,
  dateRangeSchema,
  paginationSchema 
} from '../utils/validation';
import { 
  AppError, 
  NotFoundError,
  BusinessError 
} from '../utils/errors';
import { logUserActivity } from '../middleware/logger';
import { AuthenticatedRequest, ApiResponse, User, WeightRecord, UserStats } from '../types';

class UserController {
  /**
   * 获取用户资料
   */
  async getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;

      // 尝试从缓存获取
      const cacheKey = `${CACHE_KEYS.USER_PROFILE}${userId}`;
      const cachedProfile = await redisConfig.get(cacheKey);

      if (cachedProfile) {
        const response: ApiResponse<User> = {
          success: true,
          message: '获取用户资料成功',
          data: JSON.parse(cachedProfile),
          timestamp: new Date(),
        };
        return res.json(response);
      }

      // 从数据库获取
      const query = `
        SELECT id, phone, email, nickname, avatar, gender, age, 
               current_weight, target_weight, target_date, exercise_level,
               dietary_preferences, sleep_time, wake_time, is_active,
               created_at, updated_at
        FROM users 
        WHERE id = $1 AND is_active = true
      `;

      const result = await pool.query(query, [userId]);

      if (result.rows.length === 0) {
        throw new NotFoundError('用户');
      }

      const user = result.rows[0];

      // 缓存用户资料
      await redisConfig.set(
        cacheKey,
        JSON.stringify(user),
        CACHE_EXPIRY.USER_PROFILE
      );

      const response: ApiResponse<User> = {
        success: true,
        message: '获取用户资料成功',
        data: user,
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 更新用户资料
   */
  async updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const validatedData = validateSchema(userUpdateSchema, req.body);

      // 构建更新字段
      const updateFields: string[] = [];
      const values: any[] = [];
      let paramIndex = 1;

      Object.entries(validatedData).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          updateFields.push(`${key} = $${paramIndex}`);
          values.push(value);
          paramIndex++;
        }
      });

      if (updateFields.length === 0) {
        throw new BusinessError('没有需要更新的字段');
      }

      updateFields.push(`updated_at = NOW()`);
      values.push(userId);

      const query = `
        UPDATE users 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex} AND is_active = true
        RETURNING id, phone, email, nickname, avatar, gender, age, 
                  current_weight, target_weight, target_date, exercise_level,
                  dietary_preferences, sleep_time, wake_time, is_active,
                  created_at, updated_at
      `;

      const result = await pool.query(query, values);

      if (result.rows.length === 0) {
        throw new NotFoundError('用户');
      }

      const updatedUser = result.rows[0];

      // 更新缓存
      const cacheKey = `${CACHE_KEYS.USER_PROFILE}${userId}`;
      await redisConfig.set(
        cacheKey,
        JSON.stringify(updatedUser),
        CACHE_EXPIRY.USER_PROFILE
      );

      logUserActivity(userId, 'profile_updated', {
        updatedFields: Object.keys(validatedData),
      });

      const response: ApiResponse<User> = {
        success: true,
        message: '用户资料更新成功',
        data: updatedUser,
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 上传头像
   */
  async uploadAvatar(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const { avatar_url } = req.body;

      if (!avatar_url) {
        throw new BusinessError('头像URL是必填项');
      }

      const query = `
        UPDATE users 
        SET avatar = $1, updated_at = NOW()
        WHERE id = $2 AND is_active = true
        RETURNING avatar
      `;

      const result = await pool.query(query, [avatar_url, userId]);

      if (result.rows.length === 0) {
        throw new NotFoundError('用户');
      }

      // 清除缓存
      const cacheKey = `${CACHE_KEYS.USER_PROFILE}${userId}`;
      await redisConfig.del(cacheKey);

      logUserActivity(userId, 'avatar_updated', {
        avatarUrl: avatar_url,
      });

      const response: ApiResponse<{ avatar: string }> = {
        success: true,
        message: '头像上传成功',
        data: { avatar: result.rows[0].avatar },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 记录体重
   */
  async recordWeight(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const validatedData = validateSchema(weightRecordSchema, req.body);

      const dateStr = validatedData.date.toISOString().split('T')[0];

      // 检查当日是否已有记录
      const existingQuery = `
        SELECT id FROM weight_records 
        WHERE user_id = $1 AND date = $2
      `;

      const existingResult = await pool.query(existingQuery, [userId, dateStr]);

      let query: string;
      let values: any[];

      if (existingResult.rows.length > 0) {
        // 更新现有记录
        query = `
          UPDATE weight_records 
          SET weight = $1, note = $2
          WHERE user_id = $3 AND date = $4
          RETURNING *
        `;
        values = [validatedData.weight, validatedData.note, userId, dateStr];
      } else {
        // 创建新记录
        query = `
          INSERT INTO weight_records (user_id, weight, date, note)
          VALUES ($1, $2, $3, $4)
          RETURNING *
        `;
        values = [userId, validatedData.weight, dateStr, validatedData.note];
      }

      const result = await pool.query(query, values);

      // 同时更新用户表中的当前体重
      await pool.query(
        'UPDATE users SET current_weight = $1, updated_at = NOW() WHERE id = $2',
        [validatedData.weight, userId]
      );

      // 清除用户缓存
      const cacheKey = `${CACHE_KEYS.USER_PROFILE}${userId}`;
      await redisConfig.del(cacheKey);

      logUserActivity(userId, 'weight_recorded', {
        weight: validatedData.weight,
        date: dateStr,
        note: validatedData.note,
      });

      const response: ApiResponse<WeightRecord> = {
        success: true,
        message: '体重记录成功',
        data: result.rows[0],
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取体重记录历史
   */
  async getWeightHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const { page, limit } = validateSchema(paginationSchema, req.query);
      const dateRange = validateSchema(dateRangeSchema, req.query);

      let whereClause = 'WHERE user_id = $1';
      const params: any[] = [userId];

      if (dateRange.start_date) {
        params.push(dateRange.start_date);
        whereClause += ` AND date >= $${params.length}`;
      }

      if (dateRange.end_date) {
        params.push(dateRange.end_date);
        whereClause += ` AND date <= $${params.length}`;
      }

      // 获取总数
      const countQuery = `SELECT COUNT(*) FROM weight_records ${whereClause}`;
      const countResult = await pool.query(countQuery, params);
      const total = parseInt(countResult.rows[0].count);

      // 获取记录
      const offset = (page - 1) * limit;
      params.push(limit, offset);

      const recordsQuery = `
        SELECT * FROM weight_records 
        ${whereClause}
        ORDER BY date DESC
        LIMIT $${params.length - 1} OFFSET $${params.length}
      `;

      const recordsResult = await pool.query(recordsQuery, params);

      // 计算体重变化
      const recordsWithChange = recordsResult.rows.map((record, index) => {
        const nextRecord = recordsResult.rows[index + 1];
        const weightChange = nextRecord ? record.weight - nextRecord.weight : 0;
        
        return {
          ...record,
          weight_change: parseFloat(weightChange.toFixed(2)),
        };
      });

      const response = {
        success: true,
        message: '获取体重记录成功',
        data: {
          data: recordsWithChange,
          pagination: {
            page,
            limit,
            total,
            total_pages: Math.ceil(total / limit),
            has_next: page * limit < total,
            has_prev: page > 1,
          },
        },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取用户统计
   */
  async getUserStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;

      // 获取打卡统计
      const checkinStatsQuery = `
        SELECT 
          COUNT(*) as total_checkins,
          COALESCE(MAX(streak_days), 0) as max_streak,
          COALESCE(SUM(points_earned), 0) as total_points
        FROM check_ins 
        WHERE user_id = $1
      `;

      const checkinStatsResult = await pool.query(checkinStatsQuery, [userId]);

      // 获取当前连续打卡天数
      const currentStreakQuery = `
        SELECT COALESCE(streak_days, 0) as current_streak 
        FROM check_ins 
        WHERE user_id = $1 AND date = CURRENT_DATE
      `;

      const streakResult = await pool.query(currentStreakQuery, [userId]);

      // 获取任务完成统计
      const taskStatsQuery = `
        SELECT 
          COUNT(*) FILTER (WHERE is_completed = true) as total_tasks_completed,
          COUNT(DISTINCT date) FILTER (WHERE is_completed = true) as active_days
        FROM daily_tasks 
        WHERE user_id = $1 AND is_selected = true
      `;

      const taskStatsResult = await pool.query(taskStatsQuery, [userId]);

      // 获取体重变化
      const weightStatsQuery = `
        SELECT 
          (SELECT weight FROM weight_records WHERE user_id = $1 ORDER BY date DESC LIMIT 1) as current_weight,
          (SELECT weight FROM weight_records WHERE user_id = $1 ORDER BY date ASC LIMIT 1) as initial_weight
      `;

      const weightStatsResult = await pool.query(weightStatsQuery, [userId]);

      // 获取成就数量
      const achievementStatsQuery = `
        SELECT COUNT(*) as achievements_count
        FROM user_achievements 
        WHERE user_id = $1
      `;

      const achievementStatsResult = await pool.query(achievementStatsQuery, [userId]);

      // 获取好友数量
      const friendsStatsQuery = `
        SELECT COUNT(*) as friends_count
        FROM friendships 
        WHERE (user_id = $1 OR friend_id = $1) AND status = 'accepted'
      `;

      const friendsStatsResult = await pool.query(friendsStatsQuery, [userId]);

      const checkinStats = checkinStatsResult.rows[0];
      const taskStats = taskStatsResult.rows[0];
      const weightStats = weightStatsResult.rows[0];
      const achievementStats = achievementStatsResult.rows[0];
      const friendsStats = friendsStatsResult.rows[0];

      const currentWeight = parseFloat(weightStats.current_weight || 0);
      const initialWeight = parseFloat(weightStats.initial_weight || 0);
      const weightLoss = initialWeight > 0 ? initialWeight - currentWeight : 0;

      const stats: UserStats = {
        total_checkins: parseInt(checkinStats.total_checkins),
        current_streak: parseInt(streakResult.rows[0]?.current_streak || 0),
        max_streak: parseInt(checkinStats.max_streak),
        total_tasks_completed: parseInt(taskStats.total_tasks_completed),
        total_points: parseInt(checkinStats.total_points),
        weight_loss: parseFloat(weightLoss.toFixed(2)),
        achievements_count: parseInt(achievementStats.achievements_count),
        friends_count: parseInt(friendsStats.friends_count),
      };

      const response: ApiResponse<UserStats> = {
        success: true,
        message: '获取用户统计成功',
        data: stats,
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 删除账户
   */
  async deleteAccount(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const { confirmation } = req.body;

      if (confirmation !== 'DELETE_MY_ACCOUNT') {
        throw new BusinessError('请输入确认文本：DELETE_MY_ACCOUNT');
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // 软删除用户（设置为不活跃）
        await client.query(
          'UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1',
          [userId]
        );

        // 删除用户会话
        const sessionKey = `${CACHE_KEYS.USER_SESSION}${userId}`;
        await redisConfig.del(sessionKey);

        // 清除用户缓存
        const profileKey = `${CACHE_KEYS.USER_PROFILE}${userId}`;
        await redisConfig.del(profileKey);

        await client.query('COMMIT');

        logUserActivity(userId, 'account_deleted', {
          timestamp: new Date().toISOString(),
        });

        const response: ApiResponse = {
          success: true,
          message: '账户删除成功',
          timestamp: new Date(),
        };

        res.json(response);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      throw error;
    }
  }
}

export const userController = new UserController();


