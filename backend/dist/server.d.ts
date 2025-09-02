import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
declare class Server {
    private app;
    private server;
    private io;
    private port;
    constructor();
    private initializeMiddleware;
    private initializeRoutes;
    private initializeErrorHandling;
    private initializeSocket;
    start(): Promise<void>;
    private setupGracefulShutdown;
    getApp(): express.Application;
    getIO(): SocketIOServer;
}
declare const server: Server;
export default server;
//# sourceMappingURL=server.d.ts.map