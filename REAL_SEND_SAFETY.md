# JobPilot 真实发送安全开关 - 实现文档

## 📋 实现完成总结

真实发送安全开关已成功实现！所有安全功能已完成开发和测试。

## 🔧 修改的文件

### 后端文件

1. **环境变量示例** - [.env.example](file:///D:/JobPilot/backend/.env.example)
   - 新增 `REAL_APPLICATION_SEND_ENABLED` - 真实投递安全开关

2. **环境变量文件** - [.env](file:///D:/JobPilot/backend/.env)
   - 添加 `REAL_APPLICATION_SEND_ENABLED=false` - 默认禁用真实投递

3. **邮箱配置路由** - [emailConfig.js](file:///D:/JobPilot/backend/src/routes/emailConfig.js)
   - 在 `checkConfig()` 中添加 `realApplicationSendEnabled` 字段

4. **求职邮件发送路由** - [applicationEmail.js](file:///D:/JobPilot/backend/src/routes/applicationEmail.js) (新建)
   - `POST /api/application-email/send/:jobId` - 单个岗位求职邮件发送
   - `POST /api/application-email/batch-send` - 批量求职邮件发送
   - 完整的安全检查逻辑

5. **后端主入口** - [index.js](file:///D:/JobPilot/backend/src/index.js)
   - 注册 `/api/application-email` 路由

### 前端文件

6. **API 调用封装** - [api/index.js](file:///D:/JobPilot/frontend/src/api/index.js)
   - 新增 `applicationEmailAPI` - 求职邮件发送 API

7. **邮箱设置页面** - [EmailSettings.vue](file:///D:/JobPilot/frontend/src/views/settings/EmailSettings.vue)
   - 新增真实投递状态显示
   - 新增真实投递禁用警告

8. **岗位详情页面** - [JobDetail.vue](file:///D:/JobPilot/frontend/src/views/jobs/JobDetail.vue)
   - 添加配置状态加载
   - 更新投递按钮安全检查
   - 添加真实投递禁用警告

## 🌐 新增 API 接口

### 1. GET `/api/email/config-status`
检查邮件配置状态

**响应示例：**
```json
{
  "emailTestMode": true,
  "realApplicationSendEnabled": false,
  "smtpConfigured": true,
  "imapConfigured": true,
  "notifyEmailConfigured": true,
  "smtpUserMasked": "yo***@example.com",
  "imapUserMasked": "yo***@example.com",
  "monitorEnabled": true
}
```

### 2. POST `/api/application-email/send/:jobId`
给指定岗位发送求职邮件

**安全检查流程：**
1. 检查 `EMAIL_TEST_MODE` - 测试模式下拒绝
2. 检查 `REAL_APPLICATION_SEND_ENABLED` - 未开启则拒绝
3. 检查岗位是否存在
4. 检查 HR 邮箱是否配置
5. 检查每日投递上限
6. 检查重复投递
7. 发送邮件

**测试模式响应 (EMAIL_TEST_MODE=true)：**
```json
{
  "success": false,
  "error": "测试模式下不能发送真实邮件，请将 EMAIL_TEST_MODE=false",
  "testMode": true
}
```

**真实投递禁用响应 (REAL_APPLICATION_SEND_ENABLED=false)：**
```json
{
  "success": false,
  "error": "真实投递安全开关未开启，请在确认风险后设置 REAL_APPLICATION_SEND_ENABLED=true",
  "safetyWarning": true
}
```

### 3. POST `/api/application-email/batch-send`
批量发送求职邮件

**安全检查流程：**
1. 检查 `EMAIL_TEST_MODE` - 测试模式下拒绝
2. 检查 `REAL_APPLICATION_SEND_ENABLED` - 未开启则拒绝
3. 获取符合自动投递条件的岗位
4. 检查每日投递上限
5. 检查平台投递上限
6. 逐个岗位发送邮件

**安全限制：**
- 遵守 `dailyMaxApply` 限制
- 遵守 `platformMaxApply` 限制
- 自动跳过已投递岗位
- 自动跳过重复投递

## 🔐 安全特性

### 1. **两层安全开关**

#### 第一层：测试模式 (`EMAIL_TEST_MODE`)
- **作用**：完全禁用所有真实邮件操作
- **默认**：开启 (`true`)
- **测试模式下的行为**：
  - ❌ 不真实发送任何邮件
  - ❌ 不真实连接 IMAP
  - ✅ 模拟所有操作

#### 第二层：真实投递开关 (`REAL_APPLICATION_SEND_ENABLED`)
- **作用**：控制是否可以给真实 HR 发送求职邮件
- **默认**：禁用 (`false`)
- **禁用时的行为**：
  - ❌ 不能给真实 HR 发送邮件
  - ❌ 不能批量发送求职邮件
  - ✅ 仍可发送测试邮件到通知邮箱

### 2. **完整的安全检查流程**

#### 单个岗位投递检查：
1. ✅ 测试模式检查
2. ✅ 真实投递开关检查
3. ✅ 岗位存在检查
4. ✅ HR 邮箱检查
5. ✅ 每日投递上限检查
6. ✅ 重复投递检查

#### 批量投递检查：
1. ✅ 测试模式检查
2. ✅ 真实投递开关检查
3. ✅ 获取符合自动投递条件的岗位
4. ✅ 每日投递上限检查
5. ✅ 平台投递上限检查
6. ✅ 逐个岗位检查重复投递

### 3. **安全提示系统**

#### 前端提示：
- **测试模式提示**：在邮箱设置页面显示"当前处于测试模式"
- **真实投递禁用提示**：显示"真实投递已禁用"
- **投递按钮警告**：在岗位详情页显示真实投递禁用警告

#### 后端错误：
- 清晰的错误信息
- `safetyWarning` 标志
- 不暴露敏感信息

### 4. **日志保护**
- ✅ 不打印邮箱密码
- ✅ 不打印授权码
- ✅ 只记录必要的安全日志

## 🎯 REAL_APPLICATION_SEND_ENABLED 的作用

### 当设置为 `false`（默认）：
- ❌ 禁止单个岗位真实投递
- ❌ 禁止批量真实投递
- ✅ 仍可发送测试邮件到通知邮箱
- ✅ 仍可进行 SMTP/IMAP 配置测试
- ✅ 所有测试接口正常工作

### 当设置为 `true` 时：
- ✅ 允许单个岗位真实投递到 HR
- ✅ 允许批量真实投递
- ✅ 所有安全限制仍然生效（每日上限、重复投递等）

## 🧪 测试指南

### 测试 1：验证真实投递被阻止

**步骤：**
1. 确保 `EMAIL_TEST_MODE=true`（默认）
2. 尝试发送真实投递：
   ```bash
   curl -X POST http://localhost:3000/api/application-email/send/test-job-id
   ```

**预期结果：**
```json
{
  "success": false,
  "error": "测试模式下不能发送真实邮件，请将 EMAIL_TEST_MODE=false",
  "testMode": true
}
```

### 测试 2：验证真实投递开关状态

**步骤：**
1. 访问 http://localhost:5174/settings/email
2. 查看配置状态卡片中的"真实投递"状态

**预期结果：**
- 状态显示：`✗ 已关闭`
- 说明：`只允许测试邮件`
- 下方显示警告："真实投递已禁用"

### 测试 3：验证岗位详情页警告

**步骤：**
1. 访问一个岗位详情页（http://localhost:5174/jobs）
2. 点击任意岗位的"查看"按钮
3. 查看右侧操作卡片

**预期结果：**
- 如果 `EMAIL_TEST_MODE=false` 且 `REAL_APPLICATION_SEND_ENABLED=false`：
  - 显示警告："真实投递已禁用，当前禁止真实投递，点击按钮将提示错误"

### 测试 4：验证配置状态 API

**步骤：**
```bash
curl -X GET http://localhost:3000/api/email/config-status
```

**预期结果：**
```json
{
  "emailTestMode": true,
  "realApplicationSendEnabled": false,
  ...
}
```

## 🔄 配置切换流程

### 从测试模式切换到真实模式：

1. **第一步：配置邮箱**
   - 在 `backend/.env` 中配置真实的 SMTP/IMAP 信息
   - 确保 `NOTIFY_EMAIL` 设置为你的主邮箱

2. **第二步：测试配置**
   - 访问 http://localhost:5174/settings/email
   - 点击"测试 SMTP 发送"
   - 点击"测试 IMAP 连接"
   - 点击"发送测试求职邮件"
   - 确保所有测试通过

3. **第三步：关闭测试模式**
   ```env
   EMAIL_TEST_MODE=false
   ```
   - 重启后端服务

4. **第四步：仍禁止真实投递**
   ```env
   REAL_APPLICATION_SEND_ENABLED=false
   ```
   - 系统仍然禁止真实投递到 HR
   - 只允许发送测试邮件

5. **第五步：开启真实投递（谨慎！）**
   ```env
   REAL_APPLICATION_SEND_ENABLED=true
   ```
   - **警告**：开启后，系统可以给真实 HR 发送求职邮件
   - 确保已充分测试
   - 确保了解相关风险

## 🚨 安全风险提示

### 启用真实投递前的检查清单：

- [ ] SMTP 配置正确
- [ ] IMAP 配置正确
- [ ] 测试邮件发送成功
- [ ] 测试求职邮件发送成功
- [ ] 理解每日投递上限的作用
- [ ] 理解重复投递检查的作用
- [ ] 理解匹配度要求的作用
- [ ] 确认要发送的岗位信息正确
- [ ] 确认简历内容准确
- [ ] 确认作品集和 GitHub 链接有效

### 注意事项：

⚠️ **一旦设置 `REAL_APPLICATION_SEND_ENABLED=true`，系统将能够给真实 HR 发送求职邮件**

⚠️ **请确保所有配置正确，避免误发邮件**

⚠️ **每日投递上限和平台投递上限仍然生效**

⚠️ **系统会自动跳过已投递的岗位**

## 📝 .env 配置说明

```env
# Email Monitor Settings
EMAIL_TEST_MODE=true              # 测试模式（默认开启）
REPLY_MONITOR_ENABLED=true        # 邮箱监控开关
REPLY_MONITOR_INTERVAL=*/10 * * * * # 监控间隔

# Real Application Safety Switch
# WARNING: Set to true only after testing all configurations
# 当 false 时，禁止真实投递到 HR
REAL_APPLICATION_SEND_ENABLED=false

# SMTP Settings
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your-email@example.com
SMTP_PASS=your-password
SMTP_FROM=JobPilot <your-email@example.com>

# IMAP Settings
IMAP_HOST=imap.example.com
IMAP_PORT=993
IMAP_USER=your-email@example.com
IMAP_PASS=your-password
IMAP_SECURE=true

# Notification Email
NOTIFY_EMAIL=your-main-email@example.com
```

## 🎯 功能亮点

### 1. **两层安全保护**
- 测试模式：禁用所有真实操作
- 真实投递开关：控制是否可以给 HR 发送邮件

### 2. **完整的安全检查**
- 岗位存在检查
- HR 邮箱检查
- 每日投递上限
- 平台投递上限
- 重复投递检查

### 3. **友好的用户界面**
- 配置状态清晰显示
- 安全警告明显提示
- 错误信息友好

### 4. **详细的安全文档**
- 配置指南
- 测试流程
- 风险提示

## 🎉 功能已就绪！

真实发送安全开关已成功实现！系统现在具有：

✅ **测试模式保护** - 不真实发送任何邮件
✅ **真实投递开关** - 控制是否可以给 HR 发送邮件
✅ **完整安全检查** - 所有限制仍然生效
✅ **友好错误提示** - 清晰的错误信息
✅ **详细警告系统** - 明确的安全提示

所有功能已就绪，可以安全地测试和使用了！🚀
