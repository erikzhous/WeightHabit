import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
declare class TaskController {
    /**
     * 获取每日任务
     */
    getDailyTasks(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 选择每日任务
     */
    selectTasks(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取任务库
     */
    getTaskLibrary(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取任务详情
     */
    getTaskDetail(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取用户任务历史
     */
    getTaskHistory(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取任务统计
     */
    getTaskStats(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 生成每日任务（内部方法）
     */
    private generateDailyTasks;
}
export declare const taskController: TaskController;
export {};
//# sourceMappingURL=taskController.d.ts.map