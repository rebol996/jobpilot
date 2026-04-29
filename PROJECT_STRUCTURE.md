# JobPilot 项目结构

```
JobPilot/
│
├── backend/                          # 后端项目 (Node.js + Express + Prisma)
│   ├── src/
│   │   ├── routes/                  # API路由
│   │   │   ├── jobs.js             # 岗位管理API
│   │   │   ├── applications.js     # 投递管理API
│   │   │   ├── rules.js           # 规则管理API
│   │   │   ├── notifications.js    # 通知管理API
│   │   │   └── emails.js          # 邮件API
│   │   │
│   │   ├── services/               # 业务服务
│   │   │   └── emailMonitor.js     # 邮件监控服务
│   │   │
│   │   ├── scripts/                # 脚本
│   │   │   └── initMockData.js     # Mock数据初始化
│   │   │
│   │   └── index.js               # 后端入口文件
│   │
│   ├── prisma/
│   │   └── schema.prisma           # 数据库模型定义
│   │
│   ├── package.json                # 后端依赖配置
│   ├── .env                       # 环境变量配置
│   │
│
├── frontend/                        # 前端项目 (Vue3 + Vite + Element Plus)
│   ├── src/
│   │   ├── views/                 # 页面组件
│   │   │   ├── dashboard/         # 仪表盘页面
│   │   │   │   └── Dashboard.vue
│   │   │   │
│   │   │   ├── jobs/              # 岗位相关页面
│   │   │   │   ├── JobList.vue    # 岗位列表
│   │   │   │   ├── AddJob.vue     # 添加岗位
│   │   │   │   └── JobDetail.vue  # 岗位详情
│   │   │   │
│   │   │   ├── applications/      # 投递记录页面
│   │   │   │   └── ApplicationList.vue
│   │   │   │
│   │   │   ├── settings/          # 设置页面
│   │   │   │   └── RulesSettings.vue
│   │   │   │
│   │   │   └── notifications/     # 通知页面
│   │   │       └── EmailNotifications.vue
│   │   │
│   │   ├── router/               # 路由配置
│   │   │   └── index.js
│   │   │
│   │   ├── api/                  # API调用封装
│   │   │   └── index.js
│   │   │
│   │   ├── components/           # 通用组件（预留）
│   │   │
│   │   ├── stores/               # 状态管理（预留）
│   │   │
│   │   ├── utils/                # 工具函数（预留）
│   │   │
│   │   ├── assets/               # 静态资源（预留）
│   │   │
│   │   ├── App.vue              # 根组件
│   │   └── main.js              # 前端入口文件
│   │
│   ├── index.html                # HTML模板
│   ├── vite.config.js           # Vite配置
│   └── package.json             # 前端依赖配置
│
├── .gitignore                    # Git忽略文件
└── README.md                     # 项目说明文档
```

## 数据库模型

### Job (岗位)
- id, companyName, jobTitle, platform, jobUrl, city, salary
- description, hrEmail, matchScore, status, createdAt, updatedAt

### Application (投递记录)
- id, jobId, matchScore, appliedAt, status, failureReason
- hasReply, replySummary, emailSentAt, replyAt, createdAt, updatedAt

### AutoApplyRule (自动投递规则)
- id, enabled, maxDailyApplications, maxPerPlatform, minMatchScore
- allowedCities, blockedCompanies, allowedJobKeywords, blockedJobKeywords

### EmailNotification (邮件通知)
- id, type, from, to, subject, content, relatedJobId, sentAt, createdAt

### UserProfile (用户配置)
- id, email, passwordHash, resumePath, portfolioUrl, githubUrl
- greetingMessage, createdAt, updatedAt

## 快速启动

```bash
# 1. 安装后端依赖
cd JobPilot/backend
npm install

# 2. 初始化数据库
npx prisma generate
npx prisma migrate dev

# 3. 初始化Mock数据
npm run mock:init

# 4. 启动后端服务
npm run dev

# 5. 新开终端，安装前端依赖
cd JobPilot/frontend
npm install

# 6. 启动前端服务
npm run dev
```

访问 http://localhost:5173 即可使用系统。

## 核心功能

✅ 岗位管理（CRUD）
✅ 自动匹配度计算
✅ 自动投递规则配置
✅ 投递记录跟踪
✅ 邮件通知（Mock模式）
✅ 邮件回复监控（Mock模式）
✅ 数据统计仪表盘
✅ 规则验证
✅ 安全限制

## 页面说明

1. **仪表盘** - 系统概览、统计数据、图表展示
2. **岗位列表** - 查看和管理所有岗位
3. **添加岗位** - 录入新的岗位信息
4. **岗位详情** - 查看岗位详情、投递操作、规则验证
5. **投递记录** - 跟踪所有投递、查看回复
6. **规则设置** - 配置自动投递规则
7. **邮件通知** - 查看邮件发送和接收记录

所有功能已实现，使用Mock数据，暂不连接真实邮箱和招聘平台。
