import fs from 'fs';
import path from 'path';
import { pool } from '../config/database';

/**
 * 数据库迁移脚本
 */
class DatabaseMigrator {
  async migrate(): Promise<void> {
    try {
      console.log('🚀 开始数据库迁移...');

      // 读取schema.sql文件
      const schemaPath = path.join(__dirname, 'schema.sql');
      const schemaSQL = fs.readFileSync(schemaPath, 'utf8');

      // 执行迁移
      await pool.query(schemaSQL);

      console.log('✅ 数据库迁移完成');
    } catch (error) {
      console.error('❌ 数据库迁移失败:', error);
      throw error;
    }
  }

  async seed(): Promise<void> {
    try {
      console.log('🌱 开始种子数据填充...');

      // 读取seed.sql文件
      const seedPath = path.join(__dirname, 'seed.sql');
      const seedSQL = fs.readFileSync(seedPath, 'utf8');

      // 执行种子数据
      await pool.query(seedSQL);

      console.log('✅ 种子数据填充完成');
    } catch (error) {
      console.error('❌ 种子数据填充失败:', error);
      throw error;
    }
  }

  async reset(): Promise<void> {
    try {
      console.log('🔄 重置数据库...');

      // 删除所有表
      const dropTablesSQL = `
        DROP SCHEMA public CASCADE;
        CREATE SCHEMA public;
        GRANT ALL ON SCHEMA public TO postgres;
        GRANT ALL ON SCHEMA public TO public;
      `;

      await pool.query(dropTablesSQL);

      console.log('✅ 数据库重置完成');

      // 重新迁移
      await this.migrate();
    } catch (error) {
      console.error('❌ 数据库重置失败:', error);
      throw error;
    }
  }

  async status(): Promise<void> {
    try {
      console.log('📊 检查数据库状态...');

      const result = await pool.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public'
        ORDER BY table_name
      `);

      console.log('📋 当前数据库表:');
      result.rows.forEach(row => {
        console.log(`  - ${row.table_name}`);
      });

      // 检查数据量
      const tables = ['users', 'tasks', 'daily_tasks', 'check_ins'];
      
      for (const table of tables) {
        try {
          const countResult = await pool.query(`SELECT COUNT(*) FROM ${table}`);
          console.log(`  ${table}: ${countResult.rows[0].count} 条记录`);
        } catch (error) {
          console.log(`  ${table}: 表不存在`);
        }
      }
    } catch (error) {
      console.error('❌ 检查数据库状态失败:', error);
      throw error;
    }
  }
}

// 命令行执行
if (require.main === module) {
  const migrator = new DatabaseMigrator();
  const command = process.argv[2];

  (async () => {
    try {
      switch (command) {
        case 'migrate':
          await migrator.migrate();
          break;
        case 'seed':
          await migrator.seed();
          break;
        case 'reset':
          await migrator.reset();
          break;
        case 'setup':
          await migrator.migrate();
          await migrator.seed();
          break;
        case 'status':
          await migrator.status();
          break;
        default:
          console.log(`
使用方法:
  npm run migrate         - 执行数据库迁移
  npm run seed           - 填充种子数据
  npm run db:reset       - 重置数据库
  npm run db:setup       - 迁移并填充数据
  npm run db:status      - 检查数据库状态
          `);
      }
    } catch (error) {
      console.error('执行失败:', error);
      process.exit(1);
    } finally {
      await pool.end();
    }
  })();
}

export default DatabaseMigrator;


