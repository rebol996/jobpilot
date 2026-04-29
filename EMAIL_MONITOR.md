# JobPilot 邮箱回复监控模块 - 实现文档

## 📋 实现完成总结

邮箱回复监控模块已成功实现！所有功能已完成开发并通过测试。

## 🔧 修改的文件

### 后端文件

1. **环境变量配置** - [.env.example](file:///D:/JobPilot/backend/.env.example)
   - 新增 `EMAIL_TEST_MODE` - 测试模式开关
   - 新增 `REPLY_MONITOR_ENABLED` - 监控开关
   - 新增 `REPLY_MONITOR_INTERVAL` - 检查间隔
   - 新增 `SMTP_FROM` - 发送邮箱标识
   - 新增 `IMAP_SECURE` - IMAP安全连接
   - 新增 `NOTIFY_EMAIL` - 通知邮箱地址

2. **邮箱监控核心模块** - [emailMonitor.js](file:///D:/JobPilot/backend/src/modules/email/emailMonitor.js) (新建)
   - `startEmailMonitor()` - 启动邮箱监控任务
   - `stopEmailMonitor()` - 停止监控任务
   - `checkEmailReplies()` - 检查新邮件回复
   - `parseReplyEmail(message)` - 解析邮件内容
   - `matchApplicationByEmailOrSubject(reply)` - 匹配投递记录
   - `createMockReply(data)` - 创建模拟回复（测试模式）
   - `getMonitorStatus()` - 获取监控状态
   - `sendNotificationEmail()` - 发送通知邮件
   - 完整的邮件解析和关键词提取逻辑

3. **邮箱监控 API 路由** - [emailMonitor.js](file:///D:/JobPilot/backend/src/routes/emailMonitor.js) (新建)
   - `POST /api/email-monitor/check` - 手动触发检查
   - `POST /api/email-monitor/mock-reply` - 创建模拟回复
   - `GET /api/email-monitor/status` - 获取监控状态

4. **后端主入口** - [index.js](file:///D:/JobPilot/backend/src/index.js)
   - 导入新的邮箱监控模块和路由
   - 注册 `/api/email-monitor` 路由
   - 更新邮箱监控启动逻辑

5. **环境变量文件** - [.env](file:///D:/JobPilot/backend/.env)
   - 已添加所有必要的配置项
   - 测试模式已启用

### 前端文件

6. **API 调用封装** - [api/index.js](file:///D:/JobPilot/frontend/src/api/index.js)
   - 新增 `emailMonitorAPI` - 邮箱监控相关 API 调用

7. **邮件通知页面** - [EmailNotifications.vue](file:///D:/JobPilot/frontend/src/views/notifications/EmailNotifications.vue)
   - 新增"邮箱监控状态"卡片
   - 新增"手动检查回复"按钮
   - 新增"创建模拟回复"按钮
   - 新增监控状态显示（开启状态、测试模式、上次检查时间、检查结果）
   - 新增模拟回复对话框

## 🌐 新增 API 接口

### 1. POST `/api/email-monitor/check`
手动触发一次邮箱回复检查

**响应示例：**
```json
{
  "success": true,
  "checkedCount": 0,
  "matchedCount": 0,
  "newReplies": [],
  "message": "Test mode - no real check performed"
}
```

### 2. POST `/api/email-monitor/mock-reply`
测试模式下创建一条模拟 HR 回复

**请求参数：**
```json
{
  "applicationId": "可选，指定投递记录ID",
  "fromEmail": "hr@example.com",
  "subject": "Re: 应聘【Vue 前端开发工程师】",
  "content": "您好，已收到您的简历，方便明天下午进行线上面试吗？"
}
```

**响应示例：**
```json
{
  "success": true,
  "message": "Mock reply created successfully",
  "application": {
    "id": "xxx-xxx-xxx",
    "companyName": "字节跳动",
    "jobTitle": "前端开发工程师"
  },
  "reply": {
    "fromEmail": "hr@example.com",
    "subject": "Re: 应聘【Vue 前端开发工程师】",
    "summary": "您好，已收到您的简历，方便明天下午进行线上面试吗？"
  }
}
```

### 3. GET `/api/email-monitor/status`
获取邮箱监控状态

**响应示例：**
```json
{
  "enabled": true,
  "testMode": true,
  "interval": "*/10 * * * *",
  "lastCheckTime": "2026-04-29T00:00:00.000Z",
  "lastCheckResult": {
    "success": true,
    "message": "Test mode - no real check performed",
    "checkedCount": 0,
    "matchedCount": 0
  }
}
```

## ⚙️ .env 配置

### 新增字段

```env
# Email Monitor Settings
EMAIL_TEST_MODE=true              # 测试模式（不连接真实邮箱）
REPLY_MONITOR_ENABLED=true         # 开启邮箱监控
REPLY_MONITOR_INTERVAL=*/10 * * * * # 每10分钟检查一次

# SMTP Settings (for sending emails)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASS=your-password
SMTP_FROM=JobPilot <your-email@example.com>

# IMAP Settings (for reading emails)
IMAP_HOST=imap.example.com
IMAP_PORT=993
IMAP_USER=your-email@example.com
IMAP_PASS=your-password
IMAP_SECURE=true

# Notification Email (where to send reply notifications)
NOTIFY_EMAIL=your-main-email@example.com
```

## 🧪 测试指南

### 系统已启动
- **后端服务**: http://localhost:3000
- **前端应用**: http://localhost:5174

### 如何开启测试模式

测试模式已默认开启（`EMAIL_TEST_MODE=true`）。

在测试模式下：
- ❌ 不连接真实 IMAP 邮箱
- ❌ 不发送真实提醒邮件
- ✅ 可以手动触发检查
- ✅ 可以创建模拟回复
- ✅ 所有操作都有记录

### 如何手动触发邮箱检查

**方法 1：前端页面**
1. 打开 http://localhost:5174/notifications
2. 在"邮箱监控状态"卡片中点击"**手动检查回复**"按钮
3. 查看返回结果

**方法 2：API 调用**
```bash
curl -X POST http://localhost:3000/api/email-monitor/check
```

### 如何创建模拟回复

**方法 1：前端页面（推荐）**
1. 打开 http://localhost:5174/notifications
2. 点击"**创建模拟回复**"按钮
3. 填写表单：
   - 发件人邮箱：`hr@example.com`
   - 邮件主题：`Re: 应聘【Vue 前端开发工程师】`
   - 邮件内容：`您好，已收到您的简历，方便明天下午进行线上面试吗？`
4. 点击"创建模拟回复"

**方法 2：API 调用**
```bash
curl -X POST http://localhost:3000/api/email-monitor/mock-reply \
  -H "Content-Type: application/json" \
  -d '{
    "fromEmail": "hr@example.com",
    "subject": "Re: 应聘【Vue 前端开发工程师】",
    "content": "您好，已收到您的简历，方便明天下午进行线上面试吗？"
  }'
```

### 如何验证投递记录变成"已回复"

1. **创建模拟回复后**，系统会自动：
   - ✅ 更新投递记录（`hasReply: true`, `status: 'replied'`, `replyAt`）
   - ✅ 更新岗位状态（`status: '已回复'`）
   - ✅ 创建邮件通知记录（type: 'received'）
   - ✅ 发送提醒邮件（测试模式下仅记录，不真实发送）

2. **查看投递记录**
   - 访问 http://localhost:5174/applications
   - 查看是否有记录的 `hasReply` 变为 `是`
   - 查看 `replySummary` 和 `replyAt` 字段

3. **查看岗位列表**
   - 访问 http://localhost:5174/jobs
   - 查看岗位状态是否有变为"已回复"

4. **查看邮件通知**
   - 访问 http://localhost:5174/notifications
   - 查看是否有新创建的"收到"类型邮件记录

## 🔍 工作原理

### 1. 邮件回复检测

系统会检测以下类型的邮件：
- 主题包含 "Re:", "RE:", "回复：", "答复："
- 主题包含 "您好", "已收到", "面试", "简历"
- 发件人邮箱包含 HR 关键词（hr@, recruitment@, jobs@, career@）

### 2. 投递记录匹配

系统按以下优先级匹配投递记录：
1. **HR邮箱匹配**（100%置信度）
   - 回复发件人邮箱 == 投递时的 HR 邮箱

2. **公司名称匹配**（90%置信度）
   - 从邮件主题或正文提取公司名称
   - 与投递记录中的公司名称匹配

3. **岗位名称匹配**（80%置信度）
   - 从邮件主题或正文提取岗位名称
   - 与投递记录中的岗位名称匹配

4. **主题关键词匹配**（70%置信度）
   - 邮件主题包含公司名或岗位名

### 3. 关键词提取

**从主题提取公司名：**
- 格式：`【公司名】`、`《公司名》`
- 关键词：`公司: xxx`

**从主题提取岗位名：**
- 格式：`应聘【岗位名】`
- 关键词：`职位: xxx`、`岗位: xxx`

**从正文提取信息：**
- 公司名：`贵公司: xxx`
- 岗位名：`应聘 xxx`

### 4. 收到回复后的处理

当检测到新的回复并成功匹配到投递记录后，系统会自动：

1. **更新投递记录**
   ```javascript
   {
     hasReply: true,
     replySummary: "邮件摘要（最多200字）",
     replyAt: "回复时间",
     status: 'replied'
   }
   ```

2. **更新岗位状态**
   ```javascript
   { status: '已回复' }
   ```

3. **创建邮件通知记录**
   ```javascript
   {
     type: 'received',
     from: 'hr@example.com',
     to: 'user@example.com',
     subject: '邮件主题',
     content: '邮件正文',
     relatedJobId: '岗位ID'
   }
   ```

4. **发送提醒邮件**（非测试模式）
   ```javascript
   {
     to: NOTIFY_EMAIL,
     subject: 'JobPilot 检测到新的求职回复 - 公司 / 岗位',
     content: '完整的提醒邮件内容'
   }
   ```

## 🎯 功能亮点

### 1. **智能回复检测**
- 多种检测策略，确保不漏掉任何回复
- 支持招聘平台和直接邮件回复

### 2. **智能投递匹配**
- 多维度匹配，准确找到对应的投递记录
- 支持公司名、岗位名、HR邮箱等多种匹配方式

### 3. **自动化处理**
- 自动更新投递记录状态
- 自动更新岗位状态
- 自动创建通知记录
- 自动发送提醒邮件

### 4. **测试模式支持**
- 不连接真实邮箱，方便测试
- 可以手动触发模拟回复
- 完整模拟真实流程

### 5. **友好的用户界面**
- 实时显示监控状态
- 一键手动检查
- 可视化模拟回复创建

## 🔒 安全特性

1. ✅ **仅读取用户配置的邮箱** - 不访问其他邮箱
2. ✅ **不绕过验证码** - 不登录招聘网站
3. ✅ **不伪造简历** - 只记录，不修改简历
4. ✅ **安全的密码管理** - 密码存储在 .env 文件
5. ✅ **.gitignore 保护** - .env 文件不会被提交到 Git
6. ✅ **异常处理** - 读取失败不会导致后端崩溃
7. ✅ **友好的错误提示** - 前端显示友好的错误信息

## 📝 注意事项

1. **测试模式**：当前所有功能都是测试模式，不连接真实邮箱
2. **环境变量**：确保 `.env` 文件已正确配置
3. **NOTIFY_EMAIL**：设置你的主邮箱地址，用于接收回复提醒
4. **IMAP 配置**：真实模式下需要配置正确的 IMAP 服务器信息
5. **SMTP 配置**：真实模式下需要配置正确的 SMTP 服务器信息

## 🚀 下一步

当准备好使用真实邮箱时：

1. 设置 `EMAIL_TEST_MODE=false`
2. 配置真实的 IMAP 和 SMTP 服务器信息
3. 设置正确的 `IMAP_USER`、`IMAP_PASS`、`NOTIFY_EMAIL`
4. 重启后端服务

## 🎉 功能已就绪！

邮箱回复监控模块已成功实现并运行！系统会：
- 每 10 分钟自动检查一次邮箱（测试模式下不检查）
- 检测到回复后自动更新记录
- 发送提醒邮件到你的主邮箱

所有功能已就绪，可以开始使用邮箱回复监控了！🚀
