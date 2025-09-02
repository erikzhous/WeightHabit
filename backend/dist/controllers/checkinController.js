"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkinController = void 0;
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const validation_1 = require("../utils/validation");
const errors_1 = require("../utils/errors");
const logger_1 = require("../middleware/logger");
class CheckinController {
    /**
     * 完成任务打卡
     */
    async completeTask(req, res) {
        try {
            const userId = req.user_id;
            const validatedData = (0, validation_1.validateSchema)(validation_1.taskCompletionSchema, req.body);
            // 检查任务是否存在且已选择
            const taskQuery = `
        SELECT dt.*, t.title, t.category
        FROM daily_tasks dt
        JOIN tasks t ON dt.task_id = t.id
        WHERE dt.user_id = $1 AND dt.task_id = $2 AND dt.date = CURRENT_DATE
      `;
            const taskResult = await database_1.pool.query(taskQuery, [userId, validatedData.task_id]);
            if (taskResult.rows.length === 0) {
                throw new errors_1.NotFoundError('今日任务');
            }
            const dailyTask = taskResult.rows[0];
            if (!dailyTask.is_selected) {
                throw new errors_1.BusinessError('只能完成已选择的任务');
            }
            if (dailyTask.is_completed) {
                throw new errors_1.BusinessError('任务已经完成');
            }
            const client = await database_1.pool.connect();
            try {
                await client.query('BEGIN');
                // 标记任务为已完成
                await client.query(`
          UPDATE daily_tasks 
          SET is_completed = true, completed_at = NOW(), note = $1, photo_url = $2, updated_at = NOW()
          WHERE user_id = $3 AND task_id = $4 AND date = CURRENT_DATE
        `, [validatedData.note, validatedData.photo_url, userId, validatedData.task_id]);
                // 检查今日完成情况
                const todayStatsQuery = `
          SELECT 
            COUNT(*) FILTER (WHERE is_selected = true) as selected_count,
            COUNT(*) FILTER (WHERE is_completed = true) as completed_count
          FROM daily_tasks 
          WHERE user_id = $1 AND date = CURRENT_DATE
        `;
                const statsResult = await client.query(todayStatsQuery, [userId]);
                const { selected_count, completed_count } = statsResult.rows[0];
                // 计算积分
                let pointsEarned = 10; // 完成单个任务基础分
                // 如果完成全部选中任务，额外奖励
                if (parseInt(completed_count) === parseInt(selected_count)) {
                    pointsEarned += 20;
                }
                // 更新或创建今日打卡记录
                const checkinQuery = `
          INSERT INTO check_ins (user_id, date, tasks_completed, tasks_selected, points_earned)
          VALUES ($1, CURRENT_DATE, $2, $3, $4)
          ON CONFLICT (user_id, date)
          DO UPDATE SET 
            tasks_completed = $2,
            points_earned = check_ins.points_earned + $4,
            total_points = check_ins.total_points + $4,
            updated_at = NOW()
          RETURNING *
        `;
                const checkinResult = await client.query(checkinQuery, [
                    userId,
                    completed_count,
                    selected_count,
                    pointsEarned
                ]);
                // 更新连续打卡天数
                await this.updateStreakDays(client, userId);
                await client.query('COMMIT');
                // 清除相关缓存
                const cacheKey = `${redis_1.CACHE_KEYS.DAILY_TASKS}${userId}:${new Date().toISOString().split('T')[0]}`;
                await redis_1.redisConfig.del(cacheKey);
                // 检查成就
                await this.checkAchievements(userId, {
                    tasksCompleted: parseInt(completed_count),
                    allTasksCompleted: parseInt(completed_count) === parseInt(selected_count),
                });
                (0, logger_1.logUserActivity)(userId, 'task_completed', {
                    taskId: validatedData.task_id,
                    taskTitle: dailyTask.title,
                    category: dailyTask.category,
                    pointsEarned,
                    note: validatedData.note,
                    hasPhoto: !!validatedData.photo_url,
                });
                const response = {
                    success: true,
                    message: '任务完成成功',
                    data: {
                        points_earned: pointsEarned,
                        completed_count: parseInt(completed_count),
                        selected_count: parseInt(selected_count),
                        all_completed: parseInt(completed_count) === parseInt(selected_count),
                    },
                    timestamp: new Date(),
                };
                res.json(response);
            }
            catch (error) {
                await client.query('ROLLBACK');
                throw error;
            }
            finally {
                client.release();
            }
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 取消任务完成
     */
    async uncompleteTask(req, res) {
        try {
            const userId = req.user_id;
            const { task_id } = (0, validation_1.validateSchema)({ task_id: validation_1.uuidSchema }, req.body);
            // 检查任务是否存在且已完成
            const taskQuery = `
        SELECT dt.*, t.title
        FROM daily_tasks dt
        JOIN tasks t ON dt.task_id = t.id
        WHERE dt.user_id = $1 AND dt.task_id = $2 AND dt.date = CURRENT_DATE
      `;
            const taskResult = await database_1.pool.query(taskQuery, [userId, task_id]);
            if (taskResult.rows.length === 0) {
                throw new errors_1.NotFoundError('今日任务');
            }
            const dailyTask = taskResult.rows[0];
            if (!dailyTask.is_completed) {
                throw new errors_1.BusinessError('任务尚未完成');
            }
            const client = await database_1.pool.connect();
            try {
                await client.query('BEGIN');
                // 取消任务完成状态
                await client.query(`
          UPDATE daily_tasks 
          SET is_completed = false, completed_at = NULL, note = NULL, photo_url = NULL, updated_at = NOW()
          WHERE user_id = $1 AND task_id = $2 AND date = CURRENT_DATE
        `, [userId, task_id]);
                // 更新今日打卡记录
                const todayStatsQuery = `
          SELECT 
            COUNT(*) FILTER (WHERE is_selected = true) as selected_count,
            COUNT(*) FILTER (WHERE is_completed = true) as completed_count
          FROM daily_tasks 
          WHERE user_id = $1 AND date = CURRENT_DATE
        `;
                const statsResult = await client.query(todayStatsQuery, [userId]);
                const { selected_count, completed_count } = statsResult.rows[0];
                // 扣除积分
                const pointsDeducted = 10;
                await client.query(`
          UPDATE check_ins 
          SET 
            tasks_completed = $1,
            points_earned = GREATEST(0, points_earned - $2),
            total_points = GREATEST(0, total_points - $2),
            updated_at = NOW()
          WHERE user_id = $3 AND date = CURRENT_DATE
        `, [completed_count, pointsDeducted, userId]);
                // 重新计算连续打卡天数
                await this.updateStreakDays(client, userId);
                await client.query('COMMIT');
                // 清除缓存
                const cacheKey = `${redis_1.CACHE_KEYS.DAILY_TASKS}${userId}:${new Date().toISOString().split('T')[0]}`;
                await redis_1.redisConfig.del(cacheKey);
                (0, logger_1.logUserActivity)(userId, 'task_uncompleted', {
                    taskId: task_id,
                    taskTitle: dailyTask.title,
                    pointsDeducted,
                });
                const response = {
                    success: true,
                    message: '已取消任务完成状态',
                    timestamp: new Date(),
                };
                res.json(response);
            }
            catch (error) {
                await client.query('ROLLBACK');
                throw error;
            }
            finally {
                client.release();
            }
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 获取打卡记录
     */
    async getCheckinRecords(req, res) {
        try {
            const userId = req.user_id;
            const { page, limit } = (0, validation_1.validateSchema)(validation_1.paginationSchema, req.query);
            const dateRange = (0, validation_1.validateSchema)(validation_1.dateRangeSchema, req.query);
            let whereClause = 'WHERE user_id = $1';
            const params = [userId];
            if (dateRange.start_date) {
                params.push(dateRange.start_date);
                whereClause += ` AND date >= $${params.length}`;
            }
            if (dateRange.end_date) {
                params.push(dateRange.end_date);
                whereClause += ` AND date <= $${params.length}`;
            }
            // 获取总数
            const countQuery = `SELECT COUNT(*) FROM check_ins ${whereClause}`;
            const countResult = await database_1.pool.query(countQuery, params);
            const total = parseInt(countResult.rows[0].count);
            // 获取记录
            const offset = (page - 1) * limit;
            params.push(limit, offset);
            const recordsQuery = `
        SELECT * FROM check_ins 
        ${whereClause}
        ORDER BY date DESC
        LIMIT $${params.length - 1} OFFSET $${params.length}
      `;
            const recordsResult = await database_1.pool.query(recordsQuery, params);
            const response = {
                success: true,
                message: '获取打卡记录成功',
                data: {
                    data: recordsResult.rows,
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
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 获取打卡统计
     */
    async getCheckinStats(req, res) {
        try {
            const userId = req.user_id;
            const statsQuery = `
        SELECT 
          COUNT(*) as total_checkins,
          SUM(points_earned) as total_points,
          AVG(tasks_completed::float / NULLIF(tasks_selected, 0)) * 100 as avg_completion_rate,
          MAX(streak_days) as max_streak,
          COUNT(*) FILTER (WHERE tasks_completed = tasks_selected AND tasks_selected > 0) as perfect_days
        FROM check_ins 
        WHERE user_id = $1
      `;
            const statsResult = await database_1.pool.query(statsQuery, [userId]);
            // 获取当前连续打卡天数
            const currentStreakQuery = `
        SELECT COALESCE(streak_days, 0) as current_streak 
        FROM check_ins 
        WHERE user_id = $1 AND date = CURRENT_DATE
      `;
            const streakResult = await database_1.pool.query(currentStreakQuery, [userId]);
            const currentStreak = streakResult.rows[0]?.current_streak || 0;
            // 获取本月统计
            const monthlyQuery = `
        SELECT 
          COUNT(*) as monthly_checkins,
          SUM(points_earned) as monthly_points,
          COUNT(*) FILTER (WHERE tasks_completed = tasks_selected AND tasks_selected > 0) as monthly_perfect_days
        FROM check_ins 
        WHERE user_id = $1 
        AND date >= DATE_TRUNC('month', CURRENT_DATE)
        AND date < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
      `;
            const monthlyResult = await database_1.pool.query(monthlyQuery, [userId]);
            const stats = {
                ...statsResult.rows[0],
                current_streak: parseInt(currentStreak),
                monthly: monthlyResult.rows[0],
            };
            // 转换数值类型
            stats.avg_completion_rate = parseFloat(stats.avg_completion_rate || 0).toFixed(2);
            stats.total_checkins = parseInt(stats.total_checkins);
            stats.total_points = parseInt(stats.total_points || 0);
            stats.max_streak = parseInt(stats.max_streak || 0);
            stats.perfect_days = parseInt(stats.perfect_days);
            const response = {
                success: true,
                message: '获取打卡统计成功',
                data: stats,
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 获取连续打卡信息
     */
    async getStreakInfo(req, res) {
        try {
            const userId = req.user_id;
            // 获取连续打卡信息
            const streakQuery = `
        WITH daily_checkins AS (
          SELECT 
            date,
            CASE WHEN tasks_completed > 0 THEN 1 ELSE 0 END as has_checkin
          FROM check_ins 
          WHERE user_id = $1
          ORDER BY date DESC
          LIMIT 365
        ),
        streak_calculation AS (
          SELECT 
            date,
            has_checkin,
            SUM(CASE WHEN has_checkin = 0 THEN 1 ELSE 0 END) 
              OVER (ORDER BY date DESC ROWS UNBOUNDED PRECEDING) as break_group
          FROM daily_checkins
        )
        SELECT 
          COUNT(*) as current_streak,
          MIN(date) as streak_start_date,
          MAX(date) as streak_end_date
        FROM streak_calculation
        WHERE break_group = 0 AND has_checkin = 1
      `;
            const streakResult = await database_1.pool.query(streakQuery, [userId]);
            // 获取历史最长连续记录
            const maxStreakQuery = `
        SELECT MAX(streak_days) as max_streak
        FROM check_ins 
        WHERE user_id = $1
      `;
            const maxStreakResult = await database_1.pool.query(maxStreakQuery, [userId]);
            // 获取本周打卡情况
            const weeklyQuery = `
        SELECT 
          EXTRACT(DOW FROM date) as day_of_week,
          date,
          tasks_completed,
          tasks_selected
        FROM check_ins 
        WHERE user_id = $1 
        AND date >= DATE_TRUNC('week', CURRENT_DATE)
        AND date <= CURRENT_DATE
        ORDER BY date
      `;
            const weeklyResult = await database_1.pool.query(weeklyQuery, [userId]);
            const streakInfo = {
                current_streak: parseInt(streakResult.rows[0]?.current_streak || 0),
                max_streak: parseInt(maxStreakResult.rows[0]?.max_streak || 0),
                streak_start_date: streakResult.rows[0]?.streak_start_date,
                streak_end_date: streakResult.rows[0]?.streak_end_date,
                this_week: weeklyResult.rows,
            };
            const response = {
                success: true,
                message: '获取连续打卡信息成功',
                data: streakInfo,
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 补签打卡
     */
    async makeupCheckin(req, res) {
        try {
            const userId = req.user_id;
            const { date } = req.body;
            if (!date) {
                throw new errors_1.ValidationError('补签日期是必填项');
            }
            const makeupDate = new Date(date);
            const today = new Date();
            // 只能补签过去的日期，且不超过7天
            const daysDiff = Math.floor((today.getTime() - makeupDate.getTime()) / (1000 * 60 * 60 * 24));
            if (daysDiff <= 0) {
                throw new errors_1.BusinessError('只能补签过去的日期');
            }
            if (daysDiff > 7) {
                throw new errors_1.BusinessError('只能补签7天内的记录');
            }
            // 检查是否已经有打卡记录
            const existingQuery = `
        SELECT * FROM check_ins 
        WHERE user_id = $1 AND date = $2
      `;
            const existingResult = await database_1.pool.query(existingQuery, [userId, date]);
            if (existingResult.rows.length > 0) {
                throw new errors_1.BusinessError('该日期已有打卡记录');
            }
            // 检查用户是否有补签次数
            const monthlyMakeupQuery = `
        SELECT COUNT(*) as makeup_count
        FROM check_ins 
        WHERE user_id = $1 
        AND date >= DATE_TRUNC('month', CURRENT_DATE)
        AND date < DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month'
        AND points_earned = 0  -- 补签记录的标识
      `;
            const makeupCountResult = await database_1.pool.query(monthlyMakeupQuery, [userId]);
            const monthlyMakeupCount = parseInt(makeupCountResult.rows[0].makeup_count);
            if (monthlyMakeupCount >= 3) {
                throw new errors_1.BusinessError('本月补签次数已用完（每月最多3次）');
            }
            // 创建补签记录
            const makeupQuery = `
        INSERT INTO check_ins (user_id, date, tasks_completed, tasks_selected, points_earned, total_points)
        VALUES ($1, $2, 1, 1, 0, 0)
        RETURNING *
      `;
            const makeupResult = await database_1.pool.query(makeupQuery, [userId, date]);
            // 重新计算连续打卡天数
            const client = await database_1.pool.connect();
            try {
                await this.updateStreakDays(client, userId);
            }
            finally {
                client.release();
            }
            (0, logger_1.logUserActivity)(userId, 'makeup_checkin', {
                date,
                monthlyMakeupCount: monthlyMakeupCount + 1,
            });
            const response = {
                success: true,
                message: '补签成功',
                data: {
                    remaining_makeup: 3 - monthlyMakeupCount - 1,
                },
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 更新连续打卡天数（内部方法）
     */
    async updateStreakDays(client, userId) {
        const streakQuery = `
      WITH daily_checkins AS (
        SELECT 
          date,
          CASE WHEN tasks_completed > 0 THEN 1 ELSE 0 END as has_checkin,
          ROW_NUMBER() OVER (ORDER BY date DESC) as rn
        FROM check_ins 
        WHERE user_id = $1
        ORDER BY date DESC
      ),
      streak_calculation AS (
        SELECT 
          date,
          has_checkin,
          rn,
          CASE 
            WHEN has_checkin = 1 THEN 
              COUNT(*) OVER (
                ORDER BY rn 
                ROWS BETWEEN CURRENT ROW AND UNBOUNDED FOLLOWING
              )
            ELSE 0 
          END as streak_days
        FROM daily_checkins
        WHERE rn <= (
          SELECT COALESCE(MIN(rn), 999) 
          FROM daily_checkins 
          WHERE has_checkin = 0
        )
      )
      UPDATE check_ins 
      SET streak_days = COALESCE(sc.streak_days, 0)
      FROM streak_calculation sc
      WHERE check_ins.user_id = $1 
      AND check_ins.date = sc.date
    `;
        await client.query(streakQuery, [userId]);
    }
    /**
     * 检查成就（内部方法）
     */
    async checkAchievements(userId, data) {
        try {
            // 这里可以实现成就检查逻辑
            // 例如：连续打卡天数、完成任务总数等
            (0, logger_1.logBusinessEvent)('achievement_check', {
                userId,
                ...data,
            });
        }
        catch (error) {
            console.error('Error checking achievements:', error);
            // 成就检查失败不应该影响主流程
        }
    }
}
exports.checkinController = new CheckinController();
//# sourceMappingURL=checkinController.js.map