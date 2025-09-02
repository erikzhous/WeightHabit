import { Response } from 'express';
import { AuthenticatedRequest } from '../types';
declare class UserController {
    /**
     * 获取用户资料
     */
    getProfile(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 更新用户资料
     */
    updateProfile(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 上传头像
     */
    uploadAvatar(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 记录体重
     */
    recordWeight(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取体重记录历史
     */
    getWeightHistory(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 获取用户统计
     */
    getUserStats(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * 删除账户
     */
    deleteAccount(req: AuthenticatedRequest, res: Response): Promise<void>;
}
export declare const userController: UserController;
export {};
//# sourceMappingURL=userController.d.ts.map