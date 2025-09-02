# WeightHabit 部署指南

## 环境要求

### 开发环境

#### 后端
- Node.js >= 16.0.0
- PostgreSQL >= 13.0
- Redis >= 6.0
- npm 或 yarn

#### 前端
- React Native CLI
- Android Studio (Android开发)
- Xcode 12+ (iOS开发，仅限macOS)
- Java JDK 11+

### 生产环境
- 服务器: Ubuntu 20.04+ / CentOS 8+
- 数据库: PostgreSQL 13+
- 缓存: Redis 6+
- 反向代理: Nginx
- 进程管理: PM2
- 容器: Docker (可选)

## 快速开始

### 1. 克隆项目
```bash
git clone <repository-url>
cd WeightHabit
```

### 2. 安装依赖
```bash
# 安装根目录依赖
npm install

# 安装后端依赖
cd backend
npm install

# 安装前端依赖
cd ../frontend
npm install
```

### 3. 环境配置

#### 后端环境配置
复制并配置环境变量：
```bash
cd backend
cp env.example .env
```

编辑 `.env` 文件：
```env
# 服务器配置
PORT=3000
NODE_ENV=development

# 数据库配置
DATABASE_URL=postgresql://username:password@localhost:5432/weighthabit
DB_HOST=localhost
DB_PORT=5432
DB_NAME=weighthabit
DB_USER=username
DB_PASSWORD=password

# Redis配置
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT配置
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d
```

#### 前端环境配置
编辑 `frontend/src/constants/index.ts` 中的API地址：
```typescript
export const API_CONFIG = {
  BASE_URL: 'http://localhost:3000/api', // 开发环境
  // BASE_URL: 'https://your-api-domain.com/api', // 生产环境
};
```

### 4. 数据库设置

#### 创建数据库
```bash
# 登录PostgreSQL
psql -U postgres

# 创建数据库
CREATE DATABASE weighthabit;
CREATE USER weighthabit_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE weighthabit TO weighthabit_user;
\q
```

#### 运行数据库迁移
```bash
cd backend
npm run migrate
npm run seed
```

### 5. 启动服务

#### 启动后端服务
```bash
cd backend
npm run dev
```

#### 启动前端应用
```bash
cd frontend

# Android
npm run android

# iOS (仅限macOS)
npm run ios
```

## 生产环境部署

### 方案一：传统部署

#### 1. 服务器准备
```bash
# 更新系统
sudo apt update && sudo apt upgrade -y

# 安装Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# 安装PostgreSQL
sudo apt install postgresql postgresql-contrib

# 安装Redis
sudo apt install redis-server

# 安装Nginx
sudo apt install nginx

# 安装PM2
sudo npm install -g pm2
```

#### 2. 数据库配置
```bash
# 配置PostgreSQL
sudo -u postgres psql
CREATE DATABASE weighthabit;
CREATE USER weighthabit_user WITH PASSWORD 'strong_password';
GRANT ALL PRIVILEGES ON DATABASE weighthabit TO weighthabit_user;
\q

# 配置Redis
sudo systemctl enable redis-server
sudo systemctl start redis-server
```

#### 3. 应用部署
```bash
# 创建应用目录
sudo mkdir -p /var/www/weighthabit
sudo chown $USER:$USER /var/www/weighthabit

# 克隆代码
cd /var/www/weighthabit
git clone <repository-url> .

# 安装依赖
cd backend
npm ci --production

# 构建应用
npm run build

# 配置环境变量
cp env.example .env
# 编辑 .env 文件设置生产环境配置

# 运行数据库迁移
npm run migrate
npm run seed
```

#### 4. PM2 配置
创建 `ecosystem.config.js`：
```javascript
module.exports = {
  apps: [{
    name: 'weighthabit-api',
    script: './dist/server.js',
    cwd: '/var/www/weighthabit/backend',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true
  }]
};
```

启动应用：
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

#### 5. Nginx 配置
创建 `/etc/nginx/sites-available/weighthabit`：
```nginx
server {
    listen 80;
    server_name your-domain.com;

    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    location / {
        root /var/www/weighthabit/frontend/dist;
        try_files $uri $uri/ /index.html;
    }
}
```

启用站点：
```bash
sudo ln -s /etc/nginx/sites-available/weighthabit /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

#### 6. SSL 配置 (可选)
```bash
# 安装 Certbot
sudo apt install certbot python3-certbot-nginx

# 获取SSL证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo crontab -e
# 添加：0 12 * * * /usr/bin/certbot renew --quiet
```

### 方案二：Docker 部署

#### 1. 创建 Dockerfile

**后端 Dockerfile** (`backend/Dockerfile`)：
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
```

#### 2. 创建 docker-compose.yml
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:13
    environment:
      POSTGRES_DB: weighthabit
      POSTGRES_USER: weighthabit_user
      POSTGRES_PASSWORD: your_password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:6-alpine
    ports:
      - "6379:6379"

  api:
    build: 
      context: ./backend
      dockerfile: Dockerfile
    environment:
      NODE_ENV: production
      DB_HOST: postgres
      DB_PORT: 5432
      DB_NAME: weighthabit
      DB_USER: weighthabit_user
      DB_PASSWORD: your_password
      REDIS_HOST: redis
      REDIS_PORT: 6379
      JWT_SECRET: your-jwt-secret
    ports:
      - "3000:3000"
    depends_on:
      - postgres
      - redis
    volumes:
      - ./backend/uploads:/app/uploads

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf
      - ./ssl:/etc/nginx/ssl
    depends_on:
      - api

volumes:
  postgres_data:
```

#### 3. 启动容器
```bash
# 构建并启动
docker-compose up -d

# 查看日志
docker-compose logs -f

# 运行数据库迁移
docker-compose exec api npm run migrate
```

## 移动应用发布

### Android 发布

#### 1. 生成签名密钥
```bash
cd frontend/android/app
keytool -genkeypair -v -storetype PKCS12 -keystore weighthabit-release-key.keystore -alias weighthabit-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

#### 2. 配置签名
编辑 `frontend/android/gradle.properties`：
```
WEIGHTHABIT_RELEASE_STORE_FILE=weighthabit-release-key.keystore
WEIGHTHABIT_RELEASE_KEY_ALIAS=weighthabit-key-alias
WEIGHTHABIT_RELEASE_STORE_PASSWORD=your_store_password
WEIGHTHABIT_RELEASE_KEY_PASSWORD=your_key_password
```

#### 3. 构建Release版本
```bash
cd frontend
npm run build:android
```

### iOS 发布

#### 1. 配置证书和描述文件
- 登录 Apple Developer 账户
- 创建 App ID
- 创建分发证书
- 创建描述文件

#### 2. 构建应用
```bash
cd frontend
npm run build:ios
```

#### 3. 上传到 App Store
使用 Xcode 或 Application Loader 上传到 App Store Connect

## 监控和维护

### 日志管理
```bash
# PM2 日志
pm2 logs

# Nginx 日志
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# 应用日志
tail -f backend/logs/combined.log
```

### 性能监控
推荐使用以下工具：
- **应用监控**: New Relic, DataDog
- **错误追踪**: Sentry
- **服务器监控**: Prometheus + Grafana
- **日志分析**: ELK Stack

### 备份策略
```bash
# 数据库备份
pg_dump -U weighthabit_user -h localhost weighthabit > backup_$(date +%Y%m%d).sql

# 定时备份脚本
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump -U weighthabit_user -h localhost weighthabit > /backups/weighthabit_$DATE.sql
find /backups -name "weighthabit_*.sql" -mtime +7 -delete

# 添加到 crontab
0 2 * * * /path/to/backup.sh
```

### 安全建议
1. 定期更新系统和依赖包
2. 使用强密码和双因素认证
3. 配置防火墙规则
4. 启用HTTPS
5. 定期备份数据
6. 监控异常访问

## 故障排除

### 常见问题

#### 1. 数据库连接失败
```bash
# 检查PostgreSQL状态
sudo systemctl status postgresql

# 检查连接
psql -U weighthabit_user -h localhost -d weighthabit
```

#### 2. Redis连接失败
```bash
# 检查Redis状态
sudo systemctl status redis-server

# 测试连接
redis-cli ping
```

#### 3. 应用启动失败
```bash
# 查看PM2日志
pm2 logs weighthabit-api

# 检查端口占用
sudo netstat -tlnp | grep 3000
```

#### 4. 前端构建失败
```bash
# 清理缓存
cd frontend
npm run clean
rm -rf node_modules
npm install
```

如遇到其他问题，请查看具体的错误日志并参考相关文档。


