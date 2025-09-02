import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
declare class CheckinController {
    /**
     * 完成任务打卡
     */
    completeTask(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 取消任务完成
     */
    uncompleteTask(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取打卡记录
     */
    getCheckinRecords(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取打卡统计
     */
    getCheckinStats(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取连续打卡信息
     */
    getStreakInfo(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 补签打卡
     */
    makeupCheckin(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 更新连续打卡天数（内部方法）
     */
    private updateStreakDays;
    /**
     * 检查成就（内部方法）
     */
    private checkAchievements;
}
export declare const checkinController: CheckinController;
export {};
//# sourceMappingURL=checkinController.d.ts.map