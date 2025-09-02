import { Response } from 'express';
import { pool } from '../config/database';
import { redisConfig, CACHE_KEYS, CACHE_EXPIRY } from '../config/redis';
import { 
  validateSchema, 
  taskSelectionSchema,
  paginationSchema,
  dateRangeSchema,
  uuidSchema 
} from '../utils/validation';
import { 
  AppError, 
  ValidationError, 
  NotFoundError,
  BusinessError 
} from '../utils/errors';
import { logUserActivity, logBusinessEvent } from '../middleware/logger';
import { AuthenticatedRequest, ApiResponse, Task, DailyTask, PaginatedResponse } from '../types';

class TaskController {
  /**
   * 获取每日任务
   */
  async getDailyTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const date = req.query.date ? new Date(req.query.date as string) : new Date();
      
      // 格式化日期为 YYYY-MM-DD
      const dateStr = date.toISOString().split('T')[0];

      // 尝试从缓存获取
      const cacheKey = `${CACHE_KEYS.DAILY_TASKS}${userId}:${dateStr}`;
      const cachedTasks = await redisConfig.get(cacheKey);

      if (cachedTasks) {
        const response: ApiResponse<{ tasks: DailyTask[]; date: string; selected_count: number }> = {
          success: true,
          message: '获取每日任务成功',
          data: JSON.parse(cachedTasks),
          timestamp: new Date(),
        };
        return res.json(response);
      }

      // 检查当日是否已生成任务
      const existingTasksQuery = `
        SELECT dt.*, t.title, t.description, t.category, t.difficulty, 
               t.duration_minutes, t.calories, t.icon
        FROM daily_tasks dt
        JOIN tasks t ON dt.task_id = t.id
        WHERE dt.user_id = $1 AND dt.date = $2
        ORDER BY dt.created_at
      `;

      let result = await pool.query(existingTasksQuery, [userId, dateStr]);

      // 如果没有任务，生成新的每日任务
      if (result.rows.length === 0) {
        await this.generateDailyTasks(userId, dateStr);
        result = await pool.query(existingTasksQuery, [userId, dateStr]);
      }

      const tasks = result.rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        task_id: row.task_id,
        task: {
          id: row.task_id,
          title: row.title,
          description: row.description,
          category: row.category,
          difficulty: row.difficulty,
          duration_minutes: row.duration_minutes,
          calories: row.calories,
          icon: row.icon,
        },
        date: row.date,
        is_selected: row.is_selected,
        is_completed: row.is_completed,
        completed_at: row.completed_at,
        note: row.note,
        photo_url: row.photo_url,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));

      const selectedCount = tasks.filter(task => task.is_selected).length;

      const responseData = {
        tasks,
        date: dateStr,
        selected_count: selectedCount,
      };

      // 缓存结果
      await redisConfig.set(
        cacheKey,
        JSON.stringify(responseData),
        CACHE_EXPIRY.DAILY_TASKS
      );

      const response: ApiResponse<typeof responseData> = {
        success: true,
        message: '获取每日任务成功',
        data: responseData,
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 选择每日任务
   */
  async selectTasks(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const validatedData = validateSchema(taskSelectionSchema, req.body);
      
      const dateStr = validatedData.date.toISOString().split('T')[0];

      // 检查任务是否存在且属于当前用户
      const checkQuery = `
        SELECT id, task_id, is_selected, is_completed 
        FROM daily_tasks 
        WHERE user_id = $1 AND date = $2 AND task_id = ANY($3)
      `;

      const checkResult = await pool.query(checkQuery, [
        userId, 
        dateStr, 
        validatedData.task_ids
      ]);

      if (checkResult.rows.length !== validatedData.task_ids.length) {
        throw new ValidationError('部分任务不存在或不属于当前用户');
      }

      // 检查是否有已完成的任务
      const completedTasks = checkResult.rows.filter(row => row.is_completed);
      if (completedTasks.length > 0) {
        throw new BusinessError('不能修改已完成任务的选择状态');
      }

      // 开始事务
      const client = await pool.connect();
      try {
        await client.query('BEGIN');

        // 重置当日所有任务的选择状态
        await client.query(
          'UPDATE daily_tasks SET is_selected = false WHERE user_id = $1 AND date = $2',
          [userId, dateStr]
        );

        // 设置选中的任务
        await client.query(
          `UPDATE daily_tasks 
           SET is_selected = true, updated_at = NOW() 
           WHERE user_id = $1 AND date = $2 AND task_id = ANY($3)`,
          [userId, dateStr, validatedData.task_ids]
        );

        await client.query('COMMIT');

        // 清除缓存
        const cacheKey = `${CACHE_KEYS.DAILY_TASKS}${userId}:${dateStr}`;
        await redisConfig.del(cacheKey);

        logUserActivity(userId, 'tasks_selected', {
          date: dateStr,
          task_ids: validatedData.task_ids,
          count: validatedData.task_ids.length,
        });

        const response: ApiResponse = {
          success: true,
          message: '任务选择成功',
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

  /**
   * 获取任务库
   */
  async getTaskLibrary(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { page, limit } = validateSchema(paginationSchema, req.query);
      const { category, difficulty } = req.query;

      let whereClause = 'WHERE is_active = true';
      const params: any[] = [];

      if (category) {
        params.push(category);
        whereClause += ` AND category = $${params.length}`;
      }

      if (difficulty) {
        params.push(difficulty);
        whereClause += ` AND difficulty = $${params.length}`;
      }

      // 获取总数
      const countQuery = `SELECT COUNT(*) FROM tasks ${whereClause}`;
      const countResult = await pool.query(countQuery, params);
      const total = parseInt(countResult.rows[0].count);

      // 获取任务列表
      const offset = (page - 1) * limit;
      params.push(limit, offset);

      const tasksQuery = `
        SELECT id, title, description, category, difficulty, 
               duration_minutes, calories, icon, created_at
        FROM tasks 
        ${whereClause}
        ORDER BY category, difficulty, created_at
        LIMIT $${params.length - 1} OFFSET $${params.length}
      `;

      const tasksResult = await pool.query(tasksQuery, params);

      const response: PaginatedResponse<Task> = {
        data: tasksResult.rows,
        pagination: {
          page,
          limit,
          total,
          total_pages: Math.ceil(total / limit),
          has_next: page * limit < total,
          has_prev: page > 1,
        },
      };

      res.json({
        success: true,
        message: '获取任务库成功',
        data: response,
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取任务详情
   */
  async getTaskDetail(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const taskId = validateSchema({ id: uuidSchema }, { id: req.params.id }).id;

      const query = `
        SELECT id, title, description, category, difficulty, 
               duration_minutes, calories, icon, is_active, created_at
        FROM tasks 
        WHERE id = $1 AND is_active = true
      `;

      const result = await pool.query(query, [taskId]);

      if (result.rows.length === 0) {
        throw new NotFoundError('任务');
      }

      const response: ApiResponse<Task> = {
        success: true,
        message: '获取任务详情成功',
        data: result.rows[0],
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取用户任务历史
   */
  async getTaskHistory(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const { page, limit } = validateSchema(paginationSchema, req.query);
      const dateRange = validateSchema(dateRangeSchema, req.query);

      let whereClause = 'WHERE dt.user_id = $1';
      const params: any[] = [userId];

      if (dateRange.start_date) {
        params.push(dateRange.start_date);
        whereClause += ` AND dt.date >= $${params.length}`;
      }

      if (dateRange.end_date) {
        params.push(dateRange.end_date);
        whereClause += ` AND dt.date <= $${params.length}`;
      }

      // 获取总数
      const countQuery = `
        SELECT COUNT(*) 
        FROM daily_tasks dt 
        ${whereClause} AND dt.is_selected = true
      `;
      const countResult = await pool.query(countQuery, params);
      const total = parseInt(countResult.rows[0].count);

      // 获取历史记录
      const offset = (page - 1) * limit;
      params.push(limit, offset);

      const historyQuery = `
        SELECT dt.*, t.title, t.description, t.category, t.difficulty, 
               t.duration_minutes, t.calories, t.icon
        FROM daily_tasks dt
        JOIN tasks t ON dt.task_id = t.id
        ${whereClause} AND dt.is_selected = true
        ORDER BY dt.date DESC, dt.completed_at DESC NULLS LAST
        LIMIT $${params.length - 1} OFFSET $${params.length}
      `;

      const historyResult = await pool.query(historyQuery, params);

      const tasks = historyResult.rows.map(row => ({
        id: row.id,
        user_id: row.user_id,
        task_id: row.task_id,
        task: {
          id: row.task_id,
          title: row.title,
          description: row.description,
          category: row.category,
          difficulty: row.difficulty,
          duration_minutes: row.duration_minutes,
          calories: row.calories,
          icon: row.icon,
        },
        date: row.date,
        is_selected: row.is_selected,
        is_completed: row.is_completed,
        completed_at: row.completed_at,
        note: row.note,
        photo_url: row.photo_url,
        created_at: row.created_at,
        updated_at: row.updated_at,
      }));

      const response: PaginatedResponse<DailyTask> = {
        data: tasks,
        pagination: {
          page,
          limit,
          total,
          total_pages: Math.ceil(total / limit),
          has_next: page * limit < total,
          has_prev: page > 1,
        },
      };

      res.json({
        success: true,
        message: '获取任务历史成功',
        data: response,
        timestamp: new Date(),
      });
    } catch (error) {
      throw error;
    }
  }

  /**
   * 获取任务统计
   */
  async getTaskStats(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      const period = req.query.period || 'weekly';

      let dateCondition = '';
      const params = [userId];

      switch (period) {
        case 'daily':
          dateCondition = "AND dt.date = CURRENT_DATE";
          break;
        case 'weekly':
          dateCondition = "AND dt.date >= CURRENT_DATE - INTERVAL '7 days'";
          break;
        case 'monthly':
          dateCondition = "AND dt.date >= CURRENT_DATE - INTERVAL '30 days'";
          break;
        default:
          dateCondition = "AND dt.date >= CURRENT_DATE - INTERVAL '7 days'";
      }

      // 获取各类别任务统计
      const statsQuery = `
        SELECT 
          t.category,
          COUNT(*) FILTER (WHERE dt.is_selected = true) as total_count,
          COUNT(*) FILTER (WHERE dt.is_completed = true) as completed_count,
          ROUND(
            COUNT(*) FILTER (WHERE dt.is_completed = true) * 100.0 / 
            NULLIF(COUNT(*) FILTER (WHERE dt.is_selected = true), 0), 
            2
          ) as completion_rate
        FROM daily_tasks dt
        JOIN tasks t ON dt.task_id = t.id
        WHERE dt.user_id = $1 ${dateCondition}
        GROUP BY t.category
        ORDER BY t.category
      `;

      const statsResult = await pool.query(statsQuery, params);

      // 获取总体统计
      const overallQuery = `
        SELECT 
          COUNT(*) FILTER (WHERE dt.is_selected = true) as total_selected,
          COUNT(*) FILTER (WHERE dt.is_completed = true) as total_completed,
          COUNT(DISTINCT dt.date) FILTER (WHERE dt.is_completed = true) as active_days,
          ROUND(
            COUNT(*) FILTER (WHERE dt.is_completed = true) * 100.0 / 
            NULLIF(COUNT(*) FILTER (WHERE dt.is_selected = true), 0), 
            2
          ) as overall_completion_rate
        FROM daily_tasks dt
        WHERE dt.user_id = $1 ${dateCondition}
      `;

      const overallResult = await pool.query(overallQuery, params);

      const response: ApiResponse<{
        period: string;
        overall: any;
        by_category: any[];
      }> = {
        success: true,
        message: '获取任务统计成功',
        data: {
          period: period as string,
          overall: overallResult.rows[0],
          by_category: statsResult.rows,
        },
        timestamp: new Date(),
      };

      res.json(response);
    } catch (error) {
      throw error;
    }
  }

  /**
   * 生成每日任务（内部方法）
   */
  private async generateDailyTasks(userId: string, date: string): Promise<void> {
    try {
      // 获取用户信息以个性化任务推荐
      const userQuery = `
        SELECT exercise_level, dietary_preferences, age, current_weight
        FROM users 
        WHERE id = $1
      `;
      const userResult = await pool.query(userQuery, [userId]);
      const user = userResult.rows[0];

      // 根据用户画像获取任务
      // 这里可以实现更复杂的推荐算法
      const tasksQuery = `
        SELECT id, category
        FROM tasks 
        WHERE is_active = true
        ORDER BY RANDOM()
        LIMIT 10
      `;

      const tasksResult = await pool.query(tasksQuery);
      const selectedTasks = tasksResult.rows;

      // 确保每个类别至少有一个任务
      const tasksByCategory = {
        diet: selectedTasks.filter(t => t.category === 'diet').slice(0, 4),
        exercise: selectedTasks.filter(t => t.category === 'exercise').slice(0, 3),
        lifestyle: selectedTasks.filter(t => t.category === 'lifestyle').slice(0, 3),
      };

      // 如果某个类别任务不足，从其他类别补充
      const allTasks = [
        ...tasksByCategory.diet,
        ...tasksByCategory.exercise,
        ...tasksByCategory.lifestyle,
      ];

      // 补充到10个任务
      while (allTasks.length < 10) {
        const additionalTasks = selectedTasks.filter(
          t => !allTasks.some(at => at.id === t.id)
        );
        if (additionalTasks.length > 0) {
          allTasks.push(additionalTasks[0]);
        } else {
          break;
        }
      }

      // 插入每日任务
      const insertQuery = `
        INSERT INTO daily_tasks (user_id, task_id, date)
        VALUES ($1, $2, $3)
      `;

      for (const task of allTasks.slice(0, 10)) {
        await pool.query(insertQuery, [userId, task.id, date]);
      }

      logBusinessEvent('daily_tasks_generated', {
        userId,
        date,
        taskCount: allTasks.length,
        userProfile: {
          exercise_level: user?.exercise_level,
          age: user?.age,
        },
      });
    } catch (error) {
      console.error('Error generating daily tasks:', error);
      throw new AppError('生成每日任务失败', 500);
    }
  }
}

export const taskController = new TaskController();


