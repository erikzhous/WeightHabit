-- 初始化任务数据
INSERT INTO tasks (title, description, category, difficulty, duration_minutes, calories, icon) VALUES

-- 饮食类任务 (diet) - 扩展到更多选择
('餐前喝一杯水', '在午餐或晚餐前30分钟喝一杯300ml的温水，有助于增加饱腹感', 'diet', 'easy', 2, 0, '💧'),
('晚餐只吃7分饱', '控制晚餐食量，感到不饿即可停止进食，避免过饱', 'diet', 'medium', 20, 0, '🍽️'),
('用小碗盛饭', '使用比平时小一号的碗盛饭，自然减少食量', 'diet', 'easy', 1, 0, '🥣'),
('细嚼慢咽', '每口食物咀嚼20-30次再吞咽，延长用餐时间', 'diet', 'medium', 25, 0, '😋'),
('饭后不吃零食', '晚餐后到睡前不再摄入任何零食或甜品', 'diet', 'hard', 180, 0, '🚫'),
('多吃蔬菜', '每餐至少摄入一种绿叶蔬菜，占餐盘的1/3', 'diet', 'easy', 5, 0, '🥬'),
('选择蒸煮烹饪', '今日至少一餐选择蒸、煮、烤等低油烹饪方式', 'diet', 'medium', 15, 0, '🍲'),
('减少糖分摄入', '今日不喝含糖饮料，选择白开水或无糖茶', 'diet', 'easy', 0, 0, '🍵'),
('吃一份水果', '选择一份新鲜水果作为加餐，补充维生素', 'diet', 'easy', 5, 0, '🍎'),
('选择全谷物', '用糙米、全麦面包等全谷物代替精制主食', 'diet', 'medium', 0, 0, '🌾'),
('控制油脂摄入', '今日烹饪少放油，选择清淡的烹饪方式', 'diet', 'medium', 0, 0, '🥗'),
('增加蛋白质', '每餐确保有优质蛋白质，如鸡蛋、鱼肉、豆腐', 'diet', 'easy', 0, 0, '🥚'),

-- 运动类任务 (exercise) - 扩展到更多选择
('步行1000步', '今日额外步行1000步，可分多次完成', 'exercise', 'easy', 10, 50, '🚶'),
('爬楼梯3层', '选择爬楼梯而非电梯，至少爬3层楼', 'exercise', 'easy', 3, 20, '🪜'),
('做10个深蹲', '标准深蹲动作，注意膝盖不超过脚尖', 'exercise', 'medium', 5, 30, '🏋️'),
('平板支撑30秒', '保持平板支撑姿势30秒，锻炼核心肌群', 'exercise', 'medium', 1, 15, '🤸'),
('拉伸5分钟', '全身拉伸放松，缓解肌肉紧张', 'exercise', 'easy', 5, 10, '🧘‍♀️'),
('跳绳100下', '连续或分组完成100下跳绳运动', 'exercise', 'medium', 5, 60, '🪢'),
('站立办公30分钟', '工作时站立30分钟，可分多次完成', 'exercise', 'easy', 30, 25, '🕴️'),
('散步15分钟', '餐后或休息时间进行15分钟慢步走', 'exercise', 'easy', 15, 40, '🚶‍♀️'),
('做20个开合跳', '标准开合跳动作，提高心率', 'exercise', 'medium', 3, 25, '🤸‍♂️'),
('俯卧撑10个', '完成10个标准俯卧撑，锻炼上肢力量', 'exercise', 'medium', 3, 20, '💪'),
('瑜伽15分钟', '跟随视频做15分钟瑜伽练习', 'exercise', 'easy', 15, 30, '🧘'),
('骑车20分钟', '骑自行车或健身车20分钟', 'exercise', 'medium', 20, 80, '🚴'),
('慢跑10分钟', '进行10分钟轻松慢跑', 'exercise', 'medium', 10, 70, '🏃'),
('仰卧起坐15个', '完成15个标准仰卧起坐', 'exercise', 'medium', 3, 15, '🏃‍♀️'),

-- 生活方式类任务 (lifestyle) - 扩展到更多选择
('11点前睡觉', '晚上11点前上床睡觉，保证充足睡眠', 'lifestyle', 'medium', 0, 0, '😴'),
('记录今日体重', '每日同一时间测量并记录体重变化', 'lifestyle', 'easy', 2, 0, '⚖️'),
('冥想5分钟', '进行5分钟正念冥想，放松身心', 'lifestyle', 'easy', 5, 0, '🧘‍♂️'),
('限制屏幕时间', '睡前1小时不使用手机等电子设备', 'lifestyle', 'hard', 60, 0, '📱'),
('喝8杯水', '全天喝足8杯水（约2000ml），保持身体水分', 'lifestyle', 'medium', 0, 0, '💧'),
('写感恩日记', '记录今日3件值得感恩的事情', 'lifestyle', 'easy', 5, 0, '📝'),
('制定明日计划', '花5分钟规划明天的健康目标和任务', 'lifestyle', 'easy', 5, 0, '📋'),
('听音乐放松', '听10分钟轻松音乐，缓解压力', 'lifestyle', 'easy', 10, 0, '🎵'),
('整理生活空间', '整理工作台或卧室，创造整洁环境', 'lifestyle', 'medium', 15, 20, '🏠'),
('泡脚15分钟', '用温水泡脚15分钟，促进血液循环', 'lifestyle', 'easy', 15, 0, '🦶'),
('户外晒太阳', '在户外晒15分钟太阳，补充维生素D', 'lifestyle', 'easy', 15, 0, '☀️'),
('深呼吸练习', '进行5分钟深呼吸放松练习', 'lifestyle', 'easy', 5, 0, '🌬️'),
('阅读15分钟', '阅读健康或励志类书籍15分钟', 'lifestyle', 'easy', 15, 0, '📚'),
('给朋友发消息', '主动联系一位朋友分享正能量', 'lifestyle', 'easy', 5, 0, '💬');

-- 初始化成就数据
INSERT INTO achievements (name, description, badge_icon, condition_type, condition_value, points_reward) VALUES
('初学者', '连续打卡7天', 'beginner', 'streak', 7, 100),
('坚持者', '连续打卡21天', 'persistent', 'streak', 21, 300),
('习惯大师', '连续打卡30天', 'master', 'streak', 30, 500),
('百日达人', '连续打卡100天', 'expert', 'streak', 100, 1000),
('任务新手', '完成10个任务', 'task-beginner', 'total_tasks', 10, 50),
('任务达人', '完成100个任务', 'task-expert', 'total_tasks', 100, 500),
('社交达人', '添加10个好友', 'social-expert', 'social', 10, 200),
('减重先锋', '成功减重5斤', 'weight-loss', 'weight_loss', 5, 300);

-- 插入测试用户数据（仅用于开发环境）
INSERT INTO users (phone, nickname, gender, age, current_weight, target_weight, password_hash) VALUES
('13800138001', '健康小助手', 'female', 28, 65.5, 55.0, '$2a$12$XYZ123...'), -- 这里应该是真实的bcrypt哈希
('13800138002', '运动达人', 'male', 32, 80.0, 70.0, '$2a$12$ABC456...'),
('13800138003', '瘦身女神', 'female', 25, 58.0, 50.0, '$2a$12$DEF789...');

-- 为测试用户创建今日任务（示例）
-- 注意：在实际应用中，这些应该通过定时任务自动生成
INSERT INTO daily_tasks (user_id, task_id, date, is_selected) 
SELECT 
    u.id as user_id, 
    t.id as task_id, 
    CURRENT_DATE as date,
    (ROW_NUMBER() OVER (PARTITION BY u.id ORDER BY RANDOM()) <= 3) as is_selected
FROM users u 
CROSS JOIN (
    SELECT id FROM tasks ORDER BY RANDOM() LIMIT 10
) t;

-- 创建一些示例好友关系
INSERT INTO friendships (user_id, friend_id, status, requested_by)
SELECT 
    u1.id as user_id,
    u2.id as friend_id,
    'accepted' as status,
    u1.id as requested_by
FROM users u1, users u2 
WHERE u1.id != u2.id 
AND u1.phone = '13800138001' 
AND u2.phone IN ('13800138002', '13800138003');

-- 创建示例社区动态
INSERT INTO posts (user_id, content, post_type, is_public)
SELECT 
    id as user_id,
    '今天完成了所有打卡任务，感觉棒极了！💪' as content,
    'checkin' as post_type,
    true as is_public
FROM users 
WHERE phone = '13800138001';

INSERT INTO posts (user_id, content, post_type, is_public)
SELECT 
    id as user_id,
    '分享一个减脂小技巧：餐前喝水真的很有效果！' as content,
    'experience' as post_type,
    true as is_public
FROM users 
WHERE phone = '13800138002';
