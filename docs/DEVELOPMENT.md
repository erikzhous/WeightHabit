# WeightHabit 开发指南

## 项目结构

```
WeightHabit/
├── backend/                 # 后端API服务
│   ├── src/
│   │   ├── config/         # 配置文件
│   │   ├── controllers/    # 控制器
│   │   ├── database/       # 数据库相关
│   │   ├── middleware/     # 中间件
│   │   ├── routes/         # 路由定义
│   │   ├── services/       # 服务层
│   │   ├── socket/         # Socket.IO处理
│   │   ├── types/          # TypeScript类型定义
│   │   ├── utils/          # 工具函数
│   │   └── server.ts       # 服务器入口
│   ├── package.json
│   └── tsconfig.json
├── frontend/               # React Native前端应用
│   ├── src/
│   │   ├── components/     # 通用组件
│   │   ├── constants/      # 常量定义
│   │   ├── hooks/          # 自定义Hooks
│   │   ├── navigation/     # 导航配置
│   │   ├── screens/        # 页面组件
│   │   ├── services/       # API服务
│   │   ├── store/          # Redux状态管理
│   │   ├── types/          # TypeScript类型
│   │   └── utils/          # 工具函数
│   ├── App.tsx             # 应用入口
│   ├── index.js           # RN入口文件
│   └── package.json
├── docs/                   # 项目文档
├── README.md
└── package.json           # 项目根配置
```

## 技术栈

### 后端
- **框架**: Express.js + TypeScript
- **数据库**: PostgreSQL
- **缓存**: Redis
- **认证**: JWT
- **实时通信**: Socket.IO
- **ORM**: 原生SQL查询
- **测试**: Jest
- **代码质量**: ESLint + Prettier

### 前端
- **框架**: React Native + TypeScript
- **状态管理**: Redux Toolkit
- **导航**: React Navigation 6
- **UI库**: 自定义组件库
- **网络**: Axios
- **持久化**: AsyncStorage + Redux Persist
- **推送**: React Native Push Notification

## 开发环境搭建

### 1. 系统要求
- Node.js >= 16.0.0
- PostgreSQL >= 13.0
- Redis >= 6.0
- React Native CLI
- Android Studio / Xcode

### 2. 安装依赖
```bash
# 克隆项目
git clone <repository-url>
cd WeightHabit

# 安装所有依赖
npm run setup
```

### 3. 环境配置
```bash
# 配置后端环境变量
cd backend
cp env.example .env
# 编辑 .env 文件

# 配置数据库
npm run db:setup
```

### 4. 启动开发服务器
```bash
# 启动后端和前端
npm run dev

# 或分别启动
npm run dev:backend
npm run dev:frontend
```

## 开发规范

### 代码风格

#### TypeScript 规范
- 使用严格模式 (`"strict": true`)
- 所有函数参数和返回值必须有明确类型
- 避免使用 `any` 类型
- 使用接口定义对象结构

```typescript
// ✅ 好的示例
interface User {
  id: string;
  nickname: string;
  age?: number;
}

const createUser = (userData: Omit<User, 'id'>): User => {
  return {
    id: generateId(),
    ...userData,
  };
};

// ❌ 避免这样
const createUser = (userData: any): any => {
  // ...
};
```

#### 命名规范
- **文件名**: PascalCase (组件) 或 camelCase (工具)
- **组件**: PascalCase
- **函数/变量**: camelCase
- **常量**: UPPER_SNAKE_CASE
- **接口**: PascalCase，以 I 开头（可选）

```typescript
// 文件名
UserProfile.tsx
authService.ts
API_CONSTANTS.ts

// 命名
const userName = 'John';
const MAX_RETRY_COUNT = 3;
interface User { ... }
const UserProfile: React.FC = () => { ... };
```

#### 组件结构
```tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';

// 类型定义
interface Props {
  title: string;
  onPress?: () => void;
}

// 组件定义
const MyComponent: React.FC<Props> = ({ title, onPress }) => {
  // Hooks
  const [loading, setLoading] = useState(false);
  const user = useSelector(selectUser);
  const dispatch = useDispatch();

  // 副作用
  useEffect(() => {
    // ...
  }, []);

  // 事件处理
  const handlePress = () => {
    onPress?.();
  };

  // 渲染
  return (
    <View style={styles.container}>
      <Text>{title}</Text>
    </View>
  );
};

// 样式
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default MyComponent;
```

### Git 工作流

#### 分支策略
- `main`: 生产环境分支
- `develop`: 开发分支
- `feature/*`: 功能分支
- `bugfix/*`: 修复分支
- `release/*`: 发布分支

#### 提交规范
使用 Conventional Commits 格式：

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

类型说明：
- `feat`: 新功能
- `fix`: 修复bug
- `docs`: 文档更新
- `style`: 代码格式化
- `refactor`: 代码重构
- `test`: 测试相关
- `chore`: 构建/工具变动

示例：
```
feat(auth): add WeChat login support

- Implement WeChat OAuth integration
- Add WeChat login button component
- Update authentication flow

Closes #123
```

## API 开发

### 控制器结构
```typescript
import { Request, Response } from 'express';
import { validateSchema } from '../utils/validation';
import { asyncHandler } from '../middleware/errorHandler';

class UserController {
  async getProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.user_id!;
      
      // 业务逻辑
      const user = await userService.getProfile(userId);
      
      // 响应
      const response: ApiResponse<User> = {
        success: true,
        message: '获取用户资料成功',
        data: user,
        timestamp: new Date(),
      };
      
      res.json(response);
    } catch (error) {
      throw error;
    }
  }
}

export const userController = new UserController();
```

### 路由定义
```typescript
import { Router } from 'express';
import { userController } from '../controllers/userController';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = Router();

router.use(authenticate);

router.get('/profile', asyncHandler(userController.getProfile));
router.put('/profile', asyncHandler(userController.updateProfile));

export default router;
```

### 数据验证
```typescript
import Joi from 'joi';

export const userUpdateSchema = Joi.object({
  nickname: Joi.string().min(1).max(50),
  age: Joi.number().integer().min(12).max(120),
  weight: Joi.number().positive().max(500),
});

// 使用验证
const validatedData = validateSchema(userUpdateSchema, req.body);
```

## 前端开发

### Redux 状态管理

#### Slice 结构
```typescript
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

// 异步 action
export const fetchUser = createAsyncThunk(
  'user/fetchUser',
  async (userId: string) => {
    const response = await userService.getProfile(userId);
    return response.data;
  }
);

// Slice 定义
const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(fetchUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});
```

#### Hook 使用
```typescript
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../store';

const useUser = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { user, loading, error } = useSelector((state: RootState) => state.user);

  const updateUser = (userData: Partial<User>) => {
    dispatch(userSlice.actions.updateUser(userData));
  };

  return { user, loading, error, updateUser };
};
```

### 组件开发

#### 自定义 Hook
```typescript
import { useState, useEffect } from 'react';

interface UseApiResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

const useApi = <T>(apiCall: () => Promise<T>): UseApiResult<T> => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiCall();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : '请求失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return { data, loading, error, refetch: fetchData };
};
```

#### 样式规范
```typescript
import { StyleSheet } from 'react-native';
import { COLORS, FONT_SIZES, SPACING } from '../constants';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: SPACING.lg,
  },
  title: {
    fontSize: FONT_SIZES.xl,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 8,
    alignItems: 'center',
  },
});
```

## 测试

### 后端测试
```typescript
// __tests__/auth.test.ts
import request from 'supertest';
import app from '../src/server';

describe('Auth API', () => {
  describe('POST /api/auth/login', () => {
    it('should login with valid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          phone: '13800138001',
          password: 'password123',
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
    });

    it('should reject invalid credentials', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .send({
          phone: '13800138001',
          password: 'wrongpassword',
        });

      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });
  });
});
```

### 前端测试
```typescript
// __tests__/LoginScreen.test.tsx
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react-native';
import { Provider } from 'react-redux';
import { store } from '../src/store';
import LoginScreen from '../src/screens/auth/LoginScreen';

const renderWithProvider = (component: React.ReactElement) => {
  return render(
    <Provider store={store}>
      {component}
    </Provider>
  );
};

describe('LoginScreen', () => {
  it('should render login form', () => {
    const { getByPlaceholderText, getByText } = renderWithProvider(<LoginScreen />);
    
    expect(getByPlaceholderText('请输入手机号')).toBeTruthy();
    expect(getByPlaceholderText('请输入密码')).toBeTruthy();
    expect(getByText('登录')).toBeTruthy();
  });

  it('should show validation error for invalid phone', async () => {
    const { getByPlaceholderText, getByText } = renderWithProvider(<LoginScreen />);
    
    const phoneInput = getByPlaceholderText('请输入手机号');
    const loginButton = getByText('登录');
    
    fireEvent.changeText(phoneInput, 'invalid');
    fireEvent.press(loginButton);
    
    await waitFor(() => {
      expect(getByText('请输入正确的手机号格式')).toBeTruthy();
    });
  });
});
```

## 数据库

### 迁移管理
```typescript
// migrations/001_create_users.ts
export const up = async (db: Database) => {
  await db.query(`
    CREATE TABLE users (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      phone VARCHAR(20) UNIQUE,
      nickname VARCHAR(50) NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    );
  `);
};

export const down = async (db: Database) => {
  await db.query('DROP TABLE IF EXISTS users;');
};
```

### 查询规范
```typescript
// 好的示例：使用参数化查询
const user = await pool.query(
  'SELECT * FROM users WHERE id = $1 AND is_active = $2',
  [userId, true]
);

// 避免：字符串拼接（SQL注入风险）
const user = await pool.query(
  `SELECT * FROM users WHERE id = '${userId}'`
);
```

## 性能优化

### 后端优化
1. **数据库索引**
   ```sql
   CREATE INDEX idx_users_phone ON users(phone);
   CREATE INDEX idx_daily_tasks_user_date ON daily_tasks(user_id, date);
   ```

2. **缓存策略**
   ```typescript
   // Redis缓存
   const cacheKey = `user:${userId}`;
   const cached = await redis.get(cacheKey);
   if (cached) {
     return JSON.parse(cached);
   }
   
   const user = await fetchUserFromDB(userId);
   await redis.setex(cacheKey, 3600, JSON.stringify(user));
   return user;
   ```

3. **分页查询**
   ```typescript
   const offset = (page - 1) * limit;
   const query = `
     SELECT * FROM posts 
     ORDER BY created_at DESC 
     LIMIT $1 OFFSET $2
   `;
   ```

### 前端优化
1. **懒加载**
   ```typescript
   const LazyScreen = React.lazy(() => import('./ExpensiveScreen'));
   
   <Suspense fallback={<LoadingScreen />}>
     <LazyScreen />
   </Suspense>
   ```

2. **图片优化**
   ```typescript
   // 图片懒加载
   const [imageLoaded, setImageLoaded] = useState(false);
   
   <Image
     source={{ uri: imageUrl }}
     onLoad={() => setImageLoaded(true)}
     style={[styles.image, !imageLoaded && styles.placeholder]}
   />
   ```

3. **列表优化**
   ```typescript
   // 使用 FlatList 而不是 ScrollView
   <FlatList
     data={items}
     renderItem={({ item }) => <ItemComponent item={item} />}
     keyExtractor={(item) => item.id}
     removeClippedSubviews
     maxToRenderPerBatch={10}
     windowSize={10}
   />
   ```

## 调试技巧

### 后端调试
```typescript
// 使用调试日志
import { logger } from '../utils/logger';

logger.debug('User data', { userId, userData });
logger.info('API request', { method, url, userId });
logger.error('Database error', { error: error.message, stack: error.stack });

// VS Code 调试配置 (.vscode/launch.json)
{
  "type": "node",
  "request": "launch",
  "name": "Debug Backend",
  "program": "${workspaceFolder}/backend/src/server.ts",
  "outFiles": ["${workspaceFolder}/backend/dist/**/*.js"],
  "runtimeArgs": ["-r", "ts-node/register"]
}
```

### 前端调试
```typescript
// React Native 调试
import { logger } from '../utils/logger';

// 开发环境日志
if (__DEV__) {
  console.log('Component rendered', { props, state });
}

// Redux DevTools
const store = configureStore({
  reducer: rootReducer,
  devTools: __DEV__,
});

// Flipper 集成
import { logger } from 'flipper';
logger.info('User action', { action, payload });
```

## 部署流程

### 开发环境
```bash
npm run dev
```

### 测试环境
```bash
npm run test
npm run build
npm run deploy:staging
```

### 生产环境
```bash
npm run test
npm run build
npm run deploy:production
```

更多详细的部署信息请参考 [DEPLOYMENT.md](./DEPLOYMENT.md)。


