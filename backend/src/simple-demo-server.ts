import express from 'express';
import cors from 'cors';

const app = express();
const port = 3000;

// 中间件
app.use(cors());
app.use(express.json());

// 模拟用户数据存储
interface User {
  id: string;
  email: string;
  name: string;
  password: string;
  hasCompletedOnboarding?: boolean;
}

const users: User[] = [
  {
    id: '1',
    email: 'demo@test.com',
    name: 'Demo User',
    password: '123456',
    hasCompletedOnboarding: true // Demo user已完成onboarding
  }
];

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'CheckFit Demo Server is running!' });
});

// 登录接口
app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body;
  
  console.log('Login attempt:', { email, password });
  
  const user = users.find(u => u.email === email && u.password === password);
  
  if (user) {
    res.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        hasCompletedOnboarding: user.hasCompletedOnboarding || false
      },
      token: 'demo-token-' + user.id
    });
  } else {
    res.status(401).json({
      success: false,
      message: 'Invalid email or password'
    });
  }
});

// 注册接口
app.post('/api/auth/register', (req, res) => {
  const { email, password, name } = req.body;
  
  console.log('Register attempt:', { email, password, name });
  
  // 检查用户是否已存在
  const existingUser = users.find(u => u.email === email);
  if (existingUser) {
    return res.status(400).json({
      success: false,
      message: 'User already exists'
    });
  }
  
  // 创建新用户
  const newUser: User = {
    id: Date.now().toString(),
    email,
    name,
    password,
    hasCompletedOnboarding: false // 新用户需要完成onboarding
  };
  
  users.push(newUser);
  
  res.json({
    success: true,
    user: {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      hasCompletedOnboarding: newUser.hasCompletedOnboarding
    },
    token: 'demo-token-' + newUser.id
  });
});

// 完成onboarding接口
app.post('/api/auth/complete-onboarding', (req, res) => {
  const { userId } = req.body;
  
  console.log('Complete onboarding for user:', userId);
  
  const user = users.find(u => u.id === userId);
  if (user) {
    user.hasCompletedOnboarding = true;
    res.json({
      success: true,
      message: 'Onboarding completed successfully'
    });
  } else {
    res.status(404).json({
      success: false,
      message: 'User not found'
    });
  }
});

// 获取用户列表（测试用）
app.get('/api/auth/users', (req, res) => {
  res.json({
    users: users.map(u => ({
      id: u.id,
      email: u.email,
      name: u.name,
      hasCompletedOnboarding: u.hasCompletedOnboarding
    }))
  });
});

// 启动服务器
app.listen(port, '0.0.0.0', () => {
  console.log('🚀 CheckFit Demo Server running on:');
  console.log(`   • Local:   http://localhost:${port}`);
  console.log(`   • Network: http://0.0.0.0:${port}`);
  console.log('');
  console.log('💡 Available endpoints:');
  console.log('   • GET  /api/health');
  console.log('   • POST /api/auth/login');
  console.log('   • POST /api/auth/register');
  console.log('   • POST /api/auth/complete-onboarding');
  console.log('   • GET  /api/auth/users');
  console.log('');
  console.log('🧪 Test accounts:');
  console.log('   • email: demo@test.com, password: 123456');
});
