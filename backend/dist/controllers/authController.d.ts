import { Request, Response } from 'express';
declare class AuthController {
    /**
     * 用户注册
     */
    register(req: Request, res: Response): Promise<void>;
    /**
     * 用户登录
     */
    login(req: Request, res: Response): Promise<void>;
    /**
     * 发送验证码
     */
    sendVerification(req: Request, res: Response): Promise<void>;
    /**
     * 验证码登录
     */
    loginWithCode(req: Request, res: Response): Promise<void>;
    /**
     * 微信登录
     */
    wechatLogin(req: Request, res: Response): Promise<void>;
    /**
     * Apple登录
     */
    appleLogin(req: Request, res: Response): Promise<void>;
    /**
     * 刷新令牌
     */
    refreshToken(req: Request, res: Response): Promise<void>;
    /**
     * 退出登录
     */
    logout(req: Request, res: Response): Promise<void>;
    /**
     * 重置密码
     */
    resetPassword(req: Request, res: Response): Promise<void>;
    /**
     * 验证令牌
     */
    verifyToken(req: Request, res: Response): Promise<void>;
}
export declare const authController: AuthController;
export {};
//# sourceMappingURL=authController.d.ts.map