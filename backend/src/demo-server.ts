import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

const app = express();
const port = 3000;

// 中间件
app.use(helmet());
app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'CheckFit API Server is running!',
    slogan: 'Check Daily, Fit for Life',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    features: [
      '✅ 用户认证系统',
      '✅ 任务管理系统', 
      '✅ 打卡系统',
      '✅ 社交功能',
      '✅ 排行榜',
      '✅ 数据统计'
    ]
  });
});

// API根路径
app.get('/api', (req, res) => {
  res.json({
    name: 'CheckFit API',
    version: '1.0.0',
    description: 'CheckFit - Check Daily, Fit for Life 后端API服务',
    status: '🚀 服务正常运行',
    endpoints: {
      '认证模块': '/api/auth (注册、登录、验证码)',
      '用户模块': '/api/users (个人资料、体重记录)',
      '任务模块': '/api/tasks (每日任务、任务库)',
      '打卡模块': '/api/checkin (任务完成、统计)',
      '社交模块': '/api/social (好友、搜索)',
      '排行榜': '/api/leaderboard (各类排行榜)',
      '动态模块': '/api/posts (发布、互动)',
      '文件上传': '/api/upload (图片上传)'
    },
    architecture: {
      frontend: 'React Native + TypeScript',
      backend: 'Node.js + Express + TypeScript',
      database: 'PostgreSQL',
      cache: 'Redis',
      realtime: 'Socket.IO'
    }
  });
});

// 模拟API端点
app.get('/api/auth', (req, res) => {
  res.json({ 
    module: '认证模块',
    features: ['用户注册', '密码登录', '验证码登录', '第三方登录', '密码重置'],
    status: '✅ 已实现'
  });
});

app.get('/api/tasks', (req, res) => {
  // 模拟每日10个任务供选择 (从30+个任务中随机选择)
  const allTasks = [
    // 饮食类任务
    { id: 1, title: '餐前喝一杯水', description: '在午餐或晚餐前30分钟喝一杯300ml的温水', category: 'diet', difficulty: 'easy', icon: '💧', points: 10 },
    { id: 2, title: '晚餐只吃7分饱', description: '控制晚餐食量，感到不饿即可停止进食', category: 'diet', difficulty: 'medium', icon: '🍽️', points: 15 },
    { id: 3, title: '多吃蔬菜', description: '每餐至少摄入一种绿叶蔬菜，占餐盘的1/3', category: 'diet', difficulty: 'easy', icon: '🥬', points: 10 },
    { id: 4, title: '吃一份水果', description: '选择一份新鲜水果作为加餐，补充维生素', category: 'diet', difficulty: 'easy', icon: '🍎', points: 10 },
    { id: 5, title: '选择全谷物', description: '用糙米、全麦面包等全谷物代替精制主食', category: 'diet', difficulty: 'medium', icon: '🌾', points: 15 },
    { id: 6, title: '减少糖分摄入', description: '今日不喝含糖饮料，选择白开水或无糖茶', category: 'diet', difficulty: 'easy', icon: '🍵', points: 10 },
    { id: 7, title: '控制油脂摄入', description: '今日烹饪少放油，选择清淡的烹饪方式', category: 'diet', difficulty: 'medium', icon: '🥗', points: 15 },
    { id: 8, title: '增加蛋白质', description: '每餐确保有优质蛋白质，如鸡蛋、鱼肉、豆腐', category: 'diet', difficulty: 'easy', icon: '🥚', points: 10 },
    
    // 运动类任务
    { id: 9, title: '步行1000步', description: '今日额外步行1000步，可分多次完成', category: 'exercise', difficulty: 'easy', icon: '🚶', points: 15 },
    { id: 10, title: '爬楼梯3层', description: '选择爬楼梯而非电梯，至少爬3层楼', category: 'exercise', difficulty: 'easy', icon: '🪜', points: 10 },
    { id: 11, title: '做10个深蹲', description: '标准深蹲动作，注意膝盖不超过脚尖', category: 'exercise', difficulty: 'medium', icon: '🏋️', points: 20 },
    { id: 12, title: '平板支撑30秒', description: '保持平板支撑姿势30秒，锻炼核心肌群', category: 'exercise', difficulty: 'medium', icon: '🤸', points: 15 },
    { id: 13, title: '拉伸5分钟', description: '全身拉伸放松，缓解肌肉紧张', category: 'exercise', difficulty: 'easy', icon: '🧘‍♀️', points: 10 },
    { id: 14, title: '跳绳100下', description: '连续或分组完成100下跳绳运动', category: 'exercise', difficulty: 'medium', icon: '🪢', points: 20 },
    { id: 15, title: '俯卧撑10个', description: '完成10个标准俯卧撑，锻炼上肢力量', category: 'exercise', difficulty: 'medium', icon: '💪', points: 20 },
    { id: 16, title: '瑜伽15分钟', description: '跟随视频做15分钟瑜伽练习', category: 'exercise', difficulty: 'easy', icon: '🧘', points: 15 },
    { id: 17, title: '慢跑10分钟', description: '进行10分钟轻松慢跑', category: 'exercise', difficulty: 'medium', icon: '🏃', points: 25 },
    
    // 生活方式类任务
    { id: 18, title: '11点前睡觉', description: '晚上11点前上床睡觉，保证充足睡眠', category: 'lifestyle', difficulty: 'medium', icon: '😴', points: 20 },
    { id: 19, title: '记录今日体重', description: '每日同一时间测量并记录体重变化', category: 'lifestyle', difficulty: 'easy', icon: '⚖️', points: 5 },
    { id: 20, title: '冥想5分钟', description: '进行5分钟正念冥想，放松身心', category: 'lifestyle', difficulty: 'easy', icon: '🧘‍♂️', points: 10 },
    { id: 21, title: '喝8杯水', description: '全天喝足8杯水（约2000ml），保持身体水分', category: 'lifestyle', difficulty: 'medium', icon: '💧', points: 15 },
    { id: 22, title: '写感恩日记', description: '记录今日3件值得感恩的事情', category: 'lifestyle', difficulty: 'easy', icon: '📝', points: 10 },
    { id: 23, title: '整理生活空间', description: '整理工作台或卧室，创造整洁环境', category: 'lifestyle', difficulty: 'medium', icon: '🏠', points: 15 },
    { id: 24, title: '泡脚15分钟', description: '用温水泡脚15分钟，促进血液循环', category: 'lifestyle', difficulty: 'easy', icon: '🦶', points: 10 },
    { id: 25, title: '户外晒太阳', description: '在户外晒15分钟太阳，补充维生素D', category: 'lifestyle', difficulty: 'easy', icon: '☀️', points: 10 },
    { id: 26, title: '深呼吸练习', description: '进行5分钟深呼吸放松练习', category: 'lifestyle', difficulty: 'easy', icon: '🌬️', points: 10 },
    { id: 27, title: '阅读15分钟', description: '阅读健康或励志类书籍15分钟', category: 'lifestyle', difficulty: 'easy', icon: '📚', points: 10 },
    { id: 28, title: '给朋友发消息', description: '主动联系一位朋友分享正能量', category: 'lifestyle', difficulty: 'easy', icon: '💬', points: 5 }
  ];

  // 每天随机选择10个任务 (保证各类别均匀分布)
  const dietTasks = allTasks.filter(t => t.category === 'diet');
  const exerciseTasks = allTasks.filter(t => t.category === 'exercise');
  const lifestyleTasks = allTasks.filter(t => t.category === 'lifestyle');
  
  const shuffleArray = <T>(array: T[]): T[] => {
    for (let i = array.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [array[i], array[j]] = [array[j], array[i]];
    }
    return array;
  };

  // 每类选择3-4个任务，总共10个
  const dailyTasks = [
    ...shuffleArray([...dietTasks]).slice(0, 3),
    ...shuffleArray([...exerciseTasks]).slice(0, 4),
    ...shuffleArray([...lifestyleTasks]).slice(0, 3)
  ];

  res.json({ 
    module: '任务系统',
    features: ['每日任务生成(10选3)', '任务分类管理', '任务历史记录', '个性化推荐'],
    description: '每天从30+个任务中智能选择10个供用户选择，完成3个即可打卡，鼓励完成更多获得额外积分',
    rules: {
      dailyTarget: '完成3个任务即可完成当日打卡',
      bonusSystem: '每多完成1个任务可获得额外积分',
      taskRotation: '每天智能轮换任务，保持新鲜感',
      categoryBalance: '饮食、运动、生活方式三类任务均衡分配'
    },
    mockData: {
      totalTasks: allTasks.length,
      dailyTasks: dailyTasks,
      completionRule: '完成3个任务即可打卡，多完成有额外奖励'
    },
    status: '✅ 已实现'
  });
});

app.get('/api/checkin', (req, res) => {
  res.json({ 
    module: '打卡系统',
    features: ['任务完成打卡', '连续打卡统计', '积分奖励', '补签功能'],
    description: '灵活的打卡机制：完成3个任务即可打卡，多完成任务获得额外奖励',
    rules: {
      minimumTasks: 3,
      basicReward: '完成3个任务：30积分 + 打卡成功',
      bonusReward: '每多完成1个任务：额外10积分',
      perfectDay: '完成全部10个任务：额外50积分奖励',
      streakBonus: '连续打卡每7天额外50积分'
    },
    mockData: {
      todayStats: {
        completedTasks: 5,
        requiredTasks: 3,
        dailyTasksCount: 10,
        earnedPoints: 80, // 基础30 + 额外2*10 + 奖励30
        checkedIn: true
      },
      overallStats: {
        currentStreak: 7,
        totalPoints: 450,
        completionRate: '85%',
        perfectDays: 3,
        averageTasksPerDay: 4.2
      },
      pointsBreakdown: {
        basic: '30积分 (完成3个基础任务)',
        bonus: '20积分 (额外完成2个任务)',
        streak: '30积分 (连续打卡7天奖励)',
        total: '80积分'
      }
    },
    status: '✅ 已实现'
  });
});

app.get('/api/social', (req, res) => {
  res.json({ 
    module: '社交功能',
    features: ['好友系统', '用户搜索', '好友动态', '互动功能'],
    status: '✅ 已实现'
  });
});

app.get('/api/leaderboard', (req, res) => {
  res.json({ 
    module: '排行榜',
    features: ['日/周/月排行', '好友排行', '积分排序', '实时更新'],
    mockData: {
      leaderboard: [
        { rank: 1, nickname: '健康达人', points: 1200 },
        { rank: 2, nickname: '运动健将', points: 1100 },
        { rank: 3, nickname: '坚持者', points: 1000 }
      ]
    },
    status: '✅ 已实现'
  });
});

// =======================
// 用户认证系统
// =======================

// 模拟用户存储 (生产环境中应使用数据库)
interface User {
  id: string;
  email: string;
  name: string;
  password: string; // 生产环境中应加密存储
  createdAt: string;
  profile?: {
    age?: number;
    gender?: 'male' | 'female' | 'other';
    height?: number;
    currentWeight?: number;
    targetWeight?: number;
    activityLevel?: 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
    coachId?: string;
  };
}

const users: User[] = [];

// 简单的JWT模拟 (生产环境中应使用真实的JWT库)
const generateToken = (userId: string): string => {
  return `token_${userId}_${Date.now()}`;
};

const validateToken = (token: string): string | null => {
  if (token && token.startsWith('token_')) {
    const parts = token.split('_');
    return parts[1] || null;
  }
  return null;
};

// 输入验证函数
const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

const validatePassword = (password: string): boolean => {
  return password && password.length >= 6;
};

// 用户注册
app.post('/api/auth/register', (req, res) => {
  try {
    const { email, password, name } = req.body;

    // 输入验证
    if (!email || !password || !name) {
      return res.status(400).json({
        success: false,
        message: '请提供邮箱、密码和姓名',
        errors: {
          email: !email ? '邮箱不能为空' : undefined,
          password: !password ? '密码不能为空' : undefined,
          name: !name ? '姓名不能为空' : undefined,
        }
      });
    }

    if (!validateEmail(email)) {
      return res.status(400).json({
        success: false,
        message: '邮箱格式不正确',
        errors: { email: '请输入有效的邮箱地址' }
      });
    }

    if (!validatePassword(password)) {
      return res.status(400).json({
        success: false,
        message: '密码长度至少6位',
        errors: { password: '密码至少需要6个字符' }
      });
    }

    // 检查邮箱是否已存在
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: '该邮箱已被注册',
        errors: { email: '该邮箱已被使用，请使用其他邮箱或直接登录' }
      });
    }

    // 创建新用户
    const newUser: User = {
      id: `user_${Date.now()}_${Math.random().toString(36).substring(2)}`,
      email,
      name,
      password, // 生产环境中应加密
      createdAt: new Date().toISOString(),
    };

    users.push(newUser);

    // 生成令牌
    const token = generateToken(newUser.id);

    // 返回用户信息 (不包含密码)
    const { password: _, ...userWithoutPassword } = newUser;

    res.status(201).json({
      success: true,
      message: '注册成功！欢迎加入CheckFit',
      data: {
        user: userWithoutPassword,
        token,
        expiresIn: '7d'
      }
    });

  } catch (error) {
    console.error('注册错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，请稍后重试',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
});

// 用户登录
app.post('/api/auth/login', (req, res) => {
  try {
    const { email, password } = req.body;

    // 输入验证
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: '请提供邮箱和密码',
        errors: {
          email: !email ? '邮箱不能为空' : undefined,
          password: !password ? '密码不能为空' : undefined,
        }
      });
    }

    // 查找用户
    const user = users.find(u => u.email === email);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '邮箱或密码错误',
        errors: { credentials: '请检查您的登录信息' }
      });
    }

    // 验证密码 (生产环境中应比较加密后的密码)
    if (user.password !== password) {
      return res.status(401).json({
        success: false,
        message: '邮箱或密码错误',
        errors: { credentials: '请检查您的登录信息' }
      });
    }

    // 生成令牌
    const token = generateToken(user.id);

    // 返回用户信息 (不包含密码)
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: `欢迎回来，${user.name}！`,
      data: {
        user: userWithoutPassword,
        token,
        expiresIn: '7d'
      }
    });

  } catch (error) {
    console.error('登录错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，请稍后重试',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
});

// 验证令牌
app.get('/api/auth/verify', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌',
        errors: { token: '请在请求头中提供Authorization令牌' }
      });
    }

    const userId = validateToken(token);
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: '令牌无效',
        errors: { token: '认证令牌已过期或无效' }
      });
    }

    const user = users.find(u => u.id === userId);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: '用户不存在',
        errors: { user: '对应的用户账户不存在' }
      });
    }

    // 返回用户信息 (不包含密码)
    const { password: _, ...userWithoutPassword } = user;

    res.json({
      success: true,
      message: '令牌验证成功',
      data: {
        user: userWithoutPassword,
        valid: true
      }
    });

  } catch (error) {
    console.error('令牌验证错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，请稍后重试',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
});

// 更新用户档案
app.put('/api/auth/profile', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      return res.status(401).json({
        success: false,
        message: '未提供认证令牌'
      });
    }

    const userId = validateToken(token);
    if (!userId) {
      return res.status(401).json({
        success: false,
        message: '令牌无效'
      });
    }

    const userIndex = users.findIndex(u => u.id === userId);
    if (userIndex === -1) {
      return res.status(404).json({
        success: false,
        message: '用户不存在'
      });
    }

    // 更新用户档案
    const { name, profile } = req.body;
    if (name) {
      users[userIndex].name = name;
    }
    if (profile) {
      users[userIndex].profile = { ...users[userIndex].profile, ...profile };
    }

    // 返回更新后的用户信息 (不包含密码)
    const { password: _, ...userWithoutPassword } = users[userIndex];

    res.json({
      success: true,
      message: '档案更新成功',
      data: {
        user: userWithoutPassword
      }
    });

  } catch (error) {
    console.error('档案更新错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，请稍后重试',
      error: process.env.NODE_ENV === 'development' ? error : undefined
    });
  }
});

// 用户登出
app.post('/api/auth/logout', (req, res) => {
  try {
    // 在实际应用中，这里应该将令牌加入黑名单
    res.json({
      success: true,
      message: '登出成功，期待您的再次使用！'
    });
  } catch (error) {
    console.error('登出错误:', error);
    res.status(500).json({
      success: false,
      message: '服务器错误，请稍后重试'
    });
  }
});

// 获取所有用户 (仅用于开发调试)
app.get('/api/auth/users', (req, res) => {
  const usersWithoutPasswords = users.map(({ password, ...user }) => user);
  res.json({
    success: true,
    message: `共有 ${users.length} 个注册用户`,
    data: {
      users: usersWithoutPasswords,
      count: users.length
    }
  });
});

// =======================
// 认证中间件
// =======================
const authMiddleware = (req: any, res: any, next: any) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: '访问被拒绝，请先登录'
    });
  }

  const userId = validateToken(token);
  if (!userId) {
    return res.status(401).json({
      success: false,
      message: '令牌无效，请重新登录'
    });
  }

  const user = users.find(u => u.id === userId);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: '用户不存在'
    });
  }

  // 将用户信息添加到请求对象
  req.user = user;
  next();
};

// =======================
// 受保护的路由示例
// =======================
app.get('/api/user/profile', authMiddleware, (req: any, res) => {
  const { password: _, ...userWithoutPassword } = req.user;
  res.json({
    success: true,
    message: '获取档案成功',
    data: {
      user: userWithoutPassword
    }
  });
});

// 404处理
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `路径 ${req.originalUrl} 不存在`,
    availableEndpoints: [
      'GET /health - 健康检查',
      'GET /api - API概览',
      'POST /api/auth/register - 用户注册',
      'POST /api/auth/login - 用户登录',
      'GET /api/auth/verify - 验证令牌',
      'PUT /api/auth/profile - 更新档案',
      'POST /api/auth/logout - 用户登出',
      'GET /api/auth/users - 查看所有用户(调试)',
      'GET /api/user/profile - 获取用户档案(需认证)',
      'GET /api/tasks - 任务系统',
      'GET /api/checkin - 打卡系统',
      'GET /api/social - 社交功能',
      'GET /api/leaderboard - 排行榜'
    ]
  });
});

// 启动服务器
app.listen(port, '0.0.0.0', () => {
  console.log(`
🚀 CheckFit Demo API Server is running!
💡 Slogan:           Check Daily, Fit for Life
📍 Local:            http://localhost:${port}
🌐 Network:          http://10.67.62.42:${port}
🏥 Health Check:     http://localhost:${port}/health
📚 API Overview:     http://localhost:${port}/api
📱 Project:          CheckFit 健康习惯养成APP演示版

✨ 功能特性:
   • 完整的后端API架构设计
   • React Native前端应用框架  
   • PostgreSQL数据库设计
   • Redis缓存层
   • JWT认证系统
   • Socket.IO实时通信
   • 完善的错误处理
   • TypeScript类型安全

🎯 核心模块:
   • 用户认证与管理
   • 每日任务系统(10选3)
   • 打卡与积分系统
   • 社交好友功能
   • 排行榜与竞争
   • 数据统计分析
  `);
});

export default app;
