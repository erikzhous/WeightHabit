"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.taskController = void 0;
const database_1 = require("../config/database");
const redis_1 = require("../config/redis");
const validation_1 = require("../utils/validation");
const errors_1 = require("../utils/errors");
const logger_1 = require("../middleware/logger");
class TaskController {
    /**
     * 获取每日任务
     */
    async getDailyTasks(req, res) {
        try {
            const userId = req.user_id;
            const date = req.query.date ? new Date(req.query.date) : new Date();
            // 格式化日期为 YYYY-MM-DD
            const dateStr = date.toISOString().split('T')[0];
            // 尝试从缓存获取
            const cacheKey = `${redis_1.CACHE_KEYS.DAILY_TASKS}${userId}:${dateStr}`;
            const cachedTasks = await redis_1.redisConfig.get(cacheKey);
            if (cachedTasks) {
                const response = {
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
            let result = await database_1.pool.query(existingTasksQuery, [userId, dateStr]);
            // 如果没有任务，生成新的每日任务
            if (result.rows.length === 0) {
                await this.generateDailyTasks(userId, dateStr);
                result = await database_1.pool.query(existingTasksQuery, [userId, dateStr]);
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
            await redis_1.redisConfig.set(cacheKey, JSON.stringify(responseData), redis_1.CACHE_EXPIRY.DAILY_TASKS);
            const response = {
                success: true,
                message: '获取每日任务成功',
                data: responseData,
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 选择每日任务
     */
    async selectTasks(req, res) {
        try {
            const userId = req.user_id;
            const validatedData = (0, validation_1.validateSchema)(validation_1.taskSelectionSchema, req.body);
            const dateStr = validatedData.date.toISOString().split('T')[0];
            // 检查任务是否存在且属于当前用户
            const checkQuery = `
        SELECT id, task_id, is_selected, is_completed 
        FROM daily_tasks 
        WHERE user_id = $1 AND date = $2 AND task_id = ANY($3)
      `;
            const checkResult = await database_1.pool.query(checkQuery, [
                userId,
                dateStr,
                validatedData.task_ids
            ]);
            if (checkResult.rows.length !== validatedData.task_ids.length) {
                throw new errors_1.ValidationError('部分任务不存在或不属于当前用户');
            }
            // 检查是否有已完成的任务
            const completedTasks = checkResult.rows.filter(row => row.is_completed);
            if (completedTasks.length > 0) {
                throw new errors_1.BusinessError('不能修改已完成任务的选择状态');
            }
            // 开始事务
            const client = await database_1.pool.connect();
            try {
                await client.query('BEGIN');
                // 重置当日所有任务的选择状态
                await client.query('UPDATE daily_tasks SET is_selected = false WHERE user_id = $1 AND date = $2', [userId, dateStr]);
                // 设置选中的任务
                await client.query(`UPDATE daily_tasks 
           SET is_selected = true, updated_at = NOW() 
           WHERE user_id = $1 AND date = $2 AND task_id = ANY($3)`, [userId, dateStr, validatedData.task_ids]);
                await client.query('COMMIT');
                // 清除缓存
                const cacheKey = `${redis_1.CACHE_KEYS.DAILY_TASKS}${userId}:${dateStr}`;
                await redis_1.redisConfig.del(cacheKey);
                (0, logger_1.logUserActivity)(userId, 'tasks_selected', {
                    date: dateStr,
                    task_ids: validatedData.task_ids,
                    count: validatedData.task_ids.length,
                });
                const response = {
                    success: true,
                    message: '任务选择成功',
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
     * 获取任务库
     */
    async getTaskLibrary(req, res) {
        try {
            const { page, limit } = (0, validation_1.validateSchema)(validation_1.paginationSchema, req.query);
            const { category, difficulty } = req.query;
            let whereClause = 'WHERE is_active = true';
            const params = [];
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
            const countResult = await database_1.pool.query(countQuery, params);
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
            const tasksResult = await database_1.pool.query(tasksQuery, params);
            const response = {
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
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 获取任务详情
     */
    async getTaskDetail(req, res) {
        try {
            const taskId = (0, validation_1.validateSchema)({ id: validation_1.uuidSchema }, { id: req.params.id }).id;
            const query = `
        SELECT id, title, description, category, difficulty, 
               duration_minutes, calories, icon, is_active, created_at
        FROM tasks 
        WHERE id = $1 AND is_active = true
      `;
            const result = await database_1.pool.query(query, [taskId]);
            if (result.rows.length === 0) {
                throw new errors_1.NotFoundError('任务');
            }
            const response = {
                success: true,
                message: '获取任务详情成功',
                data: result.rows[0],
                timestamp: new Date(),
            };
            res.json(response);
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 获取用户任务历史
     */
    async getTaskHistory(req, res) {
        try {
            const userId = req.user_id;
            const { page, limit } = (0, validation_1.validateSchema)(validation_1.paginationSchema, req.query);
            const dateRange = (0, validation_1.validateSchema)(validation_1.dateRangeSchema, req.query);
            let whereClause = 'WHERE dt.user_id = $1';
            const params = [userId];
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
            const countResult = await database_1.pool.query(countQuery, params);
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
            const historyResult = await database_1.pool.query(historyQuery, params);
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
            const response = {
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
        }
        catch (error) {
            throw error;
        }
    }
    /**
     * 获取任务统计
     */
    async getTaskStats(req, res) {
        try {
            const userId = req.user_id;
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
            const statsResult = await database_1.pool.query(statsQuery, params);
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
            const overallResult = await database_1.pool.query(overallQuery, params);
            const response = {
                success: true,
                message: '获取任务统计成功',
                data: {
                    period: period,
                    overall: overallResult.rows[0],
                    by_category: statsResult.rows,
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
     * 生成每日任务（内部方法）
     */
    async generateDailyTasks(userId, date) {
        try {
            // 获取用户信息以个性化任务推荐
            const userQuery = `
        SELECT exercise_level, dietary_preferences, age, current_weight
        FROM users 
        WHERE id = $1
      `;
            const userResult = await database_1.pool.query(userQuery, [userId]);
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
            const tasksResult = await database_1.pool.query(tasksQuery);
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
                const additionalTasks = selectedTasks.filter(t => !allTasks.some(at => at.id === t.id));
                if (additionalTasks.length > 0) {
                    allTasks.push(additionalTasks[0]);
                }
                else {
                    break;
                }
            }
            // 插入每日任务
            const insertQuery = `
        INSERT INTO daily_tasks (user_id, task_id, date)
        VALUES ($1, $2, $3)
      `;
            for (const task of allTasks.slice(0, 10)) {
                await database_1.pool.query(insertQuery, [userId, task.id, date]);
            }
            (0, logger_1.logBusinessEvent)('daily_tasks_generated', {
                userId,
                date,
                taskCount: allTasks.length,
                userProfile: {
                    exercise_level: user?.exercise_level,
                    age: user?.age,
                },
            });
        }
        catch (error) {
            console.error('Error generating daily tasks:', error);
            throw new errors_1.AppError('生成每日任务失败', 500);
        }
    }
}
exports.taskController = new TaskController();
//# sourceMappingURL=taskController.js.map