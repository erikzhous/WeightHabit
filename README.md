# WeightHabit - 减肥习惯养成APP

基于微习惯理念的减肥打卡应用，通过每日精选任务、社交激励和便捷打卡机制，帮助用户轻松养成健康的生活习惯，实现可持续的体重管理。

## 🎯 产品特色

- **降低门槛**：每日仅需完成3个简单任务
- **科学有效**：综合饮食、运动、生活方式多维度
- **持续激励**：打卡机制+社交竞争双重动力
- **便捷高效**：锁屏展示，随时打卡

## 🏗️ 技术架构

### 前端
- **React Native**: 跨平台移动应用开发
- **TypeScript**: 类型安全
- **Redux Toolkit**: 状态管理
- **React Navigation**: 路由导航

### 后端
- **Node.js + Express**: API服务
- **PostgreSQL**: 主数据库
- **Redis**: 缓存和会话管理
- **JWT**: 身份认证

## 📱 功能模块

### 核心功能
- ✅ 用户注册登录
- ✅ 每日任务系统 (10选3机制)
- ✅ 打卡系统
- ✅ 连续打卡统计
- ✅ 社交激励系统
- ✅ 排行榜功能
- ✅ 个人数据统计

### 高级功能
- 🔄 锁屏组件
- 🔄 AI个性化推荐
- 🔄 智能打卡识别
- 🔄 社区功能

## 🚀 快速开始

### 环境要求
- Node.js >= 16.0.0
- PostgreSQL >= 13.0
- Redis >= 6.0
- React Native CLI
- iOS: Xcode 12+
- Android: Android Studio

### 安装步骤

1. **克隆项目**
```bash
git clone <repository-url>
cd WeightHabit
```

2. **一键安装所有依赖**
```bash
npm run setup
```

3. **配置环境变量**
```bash
cd backend
cp env.example .env
# 编辑 .env 文件配置数据库连接信息
```

4. **初始化数据库**
```bash
# 创建数据库并运行迁移
npm run db:setup
```

5. **启动开发服务器**
```bash
# 回到项目根目录
cd ..

# 同时启动后端和前端
npm run dev

# 或者分别启动
npm run dev:backend  # 启动后端API服务
npm run dev:frontend # 启动React Native应用
```

6. **访问应用**
- 后端API: http://localhost:3000
- 前端应用: 通过模拟器或真机访问

## 📊 数据库设计

核心数据表包括：
- `users`: 用户信息
- `tasks`: 任务库
- `daily_tasks`: 用户每日任务
- `check_ins`: 打卡记录
- `friendships`: 好友关系
- `leaderboard`: 排行榜

详细表结构请参考 `backend/database/schema.sql`

## 📚 文档指南

### 快速导航
- [API接口文档](./docs/API.md) - 详细的API接口说明
- [开发指南](./docs/DEVELOPMENT.md) - 开发规范和最佳实践
- [部署指南](./docs/DEPLOYMENT.md) - 生产环境部署说明

### 技术特性
- **类型安全**: 全面使用TypeScript开发
- **状态管理**: Redux Toolkit + Redux Persist
- **实时通信**: Socket.IO支持实时消息推送
- **数据缓存**: Redis缓存提升性能
- **错误处理**: 完善的错误边界和异常处理
- **代码质量**: ESLint + Prettier + 测试覆盖

### 开发工具
- **API测试**: 内置Postman集合
- **数据库管理**: pgAdmin / DBeaver
- **日志监控**: Winston日志系统
- **性能分析**: 内置性能监控中间件

## 📈 产品迭代

- **v1.0 MVP版本**: 基础任务与打卡功能
- **v1.1 社交版本**: 好友系统与排行榜
- **v1.2 智能版本**: AI推荐与锁屏组件
- **v2.0 社区版本**: 社区功能与增值服务

## 📞 联系我们

如有问题或建议，请提交 Issue 或联系开发团队。

---

© 2024 WeightHabit. All rights reserved.
