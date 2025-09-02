/**
 * 数据库迁移脚本
 */
declare class DatabaseMigrator {
    migrate(): Promise<void>;
    seed(): Promise<void>;
    reset(): Promise<void>;
    status(): Promise<void>;
}
export default DatabaseMigrator;
//# sourceMappingURL=migrate.d.ts.map