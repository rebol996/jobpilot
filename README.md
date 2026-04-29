# JobPilot - 智能自动求职投递助手

智能自动求职投递助手，帮助用户管理求职岗位、跟踪投递记录、自动匹配简历与岗位。

## 项目结构

```
JobPilot/
├── backend/                 # 后端项目
│   ├── src/
│   │   ├── routes/         # API路由
│   │   ├── services/       # 业务服务
│   │   └── index.js       # 主入口
│   ├── prisma/
│   │   └── schema.prisma   # 数据库模型
│   └── package.json
│
├── frontend/                # 前端项目
│   ├── src/
│   │   ├── views/          # 页面组件
│   │   ├── components/    # 通用组件
│   │   ├── router/        # 路由配置
│   │   ├── api/           # API调用
│   │   └── main.js       # 入口文件
│   ├── package.json
│   └── vite.config.js
│
└── README.md
```

## 技术栈

### 前端

- Vue 3
- Vite
- Element Plus
- Vue Router
- Pinia
- Axios
- ECharts

### 后端

- Node.js
- Express
- Prisma
- SQLite
- node-cron

## 快速开始

### 1. 安装依赖

```bash
# 后端依赖
cd JobPilot/backend
npm install

# 前端依赖
cd JobPilot/frontend
npm install
```

### 2. 初始化数据库

```bash
cd JobPilot/backend
npx prisma generate
npx prisma migrate dev
```

### 3. 启动项目

```bash
# 启动后端（端口 3000）
cd JobPilot/backend
npm run dev

# 启动前端（端口 5173）
cd JobPilot/frontend
npm run dev
```

访问 http://localhost:5173 查看应用。

## 功能特性

### 1. 岗位管理

- 添加、编辑、删除岗位信息
- 自动计算岗位匹配度（0-100分）
- 支持多平台数据管理

### 2. 自动投递规则

- 每日最大投递数量限制
- 单个平台最大投递数量
- 最低匹配度要求
- 城市限制
- 公司关键词屏蔽
- 岗位关键词过滤

### 3. 投递管理

- 自动判断岗位是否可投递
- 投递记录跟踪
- 状态管理（待处理、已发送、已回复、失败）
- 回复摘要记录

### 4. 邮件功能

- 邮件自动投递（Mock模式）
- 邮件回复监控
- 回复提醒通知

### 5. 数据统计

- 投递统计仪表盘
- 状态分布图表
- 匹配度分布分析
- 高匹配度岗位推荐

## 核心页面

- **首页仪表盘**：统计数据、图表展示、最近投递、高匹配度推荐
- **岗位列表**：岗位搜索、筛选、CRUD操作
- **添加岗位**：表单录入岗位信息
- **岗位详情**：完整信息展示、投递操作、规则验证
- **投递记录**：投递历史、状态管理、回复跟踪
- **规则设置**：自动投递规则配置
- **邮件通知**：邮件记录统计、详情查看

## API 接口

### 岗位管理

- `GET /api/jobs` - 获取岗位列表
- `GET /api/jobs/:id` - 获取岗位详情
- `POST /api/jobs` - 创建岗位
- `PUT /api/jobs/:id` - 更新岗位
- `DELETE /api/jobs/:id` - 删除岗位

### 投递管理

- `GET /api/applications` - 获取投递记录
- `POST /api/applications` - 创建投递
- `PUT /api/applications/:id` - 更新投递
- `GET /api/applications/stats/summary` - 获取统计

### 规则管理

- `GET /api/rules` - 获取规则
- `PUT /api/rules` - 更新规则
- `POST /api/rules/validate` - 验证岗位

### 邮件

- `POST /api/emails/send` - 发送邮件
- `GET /api/emails/check` - 检查邮件

## 安全限制

- ✅ 每日投递数量限制
- ✅ 所有投递有记录
- ✅ 异常自动暂停
- ✅ 不伪造简历信息
- ✅ 遵守平台规则

## 开发说明

当前为Mock模式，不连接真实邮箱和招聘网站。
如需启用真实功能，请配置以下环境变量：

```env
# 邮箱配置
EMAIL_HOST=imap.example.com
EMAIL_PORT=993
EMAIL_USER=your-email@example.com
EMAIL_PASSWORD=your-password

SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASSWORD=your-password
```

## 许可证

MIT
