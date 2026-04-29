# 真实邮箱连接测试指南

本文档说明如何在 JobPilot 中配置真实邮箱进行测试，同时确保不会向真实 HR 发送求职邮件。

---

## 目录

1. [环境变量说明](#环境变量说明)
2. [邮箱服务配置](#邮箱服务配置)
3. [授权码说明](#授权码说明)
4. [安全模式说明](#安全模式说明)
5. [测试步骤](#测试步骤)
6. [安全验证](#安全验证)
7. [最终安全原则](#最终安全原则)

---

## 环境变量说明

JobPilot 使用两个关键的安全开关来控制邮件发送行为：

### EMAIL_TEST_MODE

**位置**: `backend/.env`

**可选值**:

- `true` - 测试模式，所有邮件模拟发送
- `false` - 真实模式，连接真实邮箱服务

**含义**:

- 当 `EMAIL_TEST_MODE=true` 时：
  - 所有 SMTP 发送都是模拟的，不会真正发送
  - 所有 IMAP 连接都是模拟的，不会真正连接邮箱服务器
  - 仅用于开发和测试
- 当 `EMAIL_TEST_MODE=false` 时：
  - SMTP 会真正连接到邮件服务器
  - IMAP 会真正连接邮箱服务器检查新邮件
  - 可以发送真实邮件

### REAL_APPLICATION_SEND_ENABLED

**位置**: `backend/.env`

**可选值**:

- `true` - 允许向真实 HR 邮箱发送求职邮件
- `false` - 禁止向真实 HR 邮箱发送求职邮件

**含义**:

- 当 `REAL_APPLICATION_SEND_ENABLED=false` 时：
  - 所有岗位投递都会被阻止
  - 只能发送测试求职邮件（到 NOTIFY_EMAIL）
  - 真实 HR 邮箱（hr@company.com）永远不会收到邮件
- 当 `REAL_APPLICATION_SEND_ENABLED=true` 时：
  - 允许向真实 HR 邮箱发送求职申请
  - **⚠️ 警告**：仅在充分测试后启用

### 安全配置组合

**核心原则**：系统逻辑以 `EMAIL_TEST_MODE` 为最高优先级。只要 `EMAIL_TEST_MODE=true`，任何真实 SMTP 连接、IMAP 连接、真实 HR 投递都不应执行。`REAL_APPLICATION_SEND_ENABLED` 仅在 `EMAIL_TEST_MODE=false` 时才生效。

| EMAIL_TEST_MODE | REAL_APPLICATION_SEND_ENABLED | 行为                                                                         |
| --------------- | ----------------------------- | ---------------------------------------------------------------------------- |
| true            | false                         | 完全测试模式，不执行任何真实邮件操作                                         |
| true            | true                          | 仍然是测试模式，`REAL_APPLICATION_SEND_ENABLED` 被忽略，不应真实发送任何邮件 |
| false           | false                         | 真实邮箱连接，但禁止真实投递（测试求职邮件可发送到 NOTIFY_EMAIL）            |
| false           | true                          | 允许向 HR 发送真实求职邮件（⚠️需谨慎操作）                                   |

**推荐配置（真实邮箱测试）**:

```env
EMAIL_TEST_MODE=false
REAL_APPLICATION_SEND_ENABLED=false
```

此配置下：

- ✅ 可以测试 SMTP/IMAP 真实连接
- ✅ 可以发送测试求职邮件到 NOTIFY_EMAIL
- ✅ 禁止向真实 HR 邮箱发送任何邮件

---

## 邮箱服务配置

### QQ 邮箱

#### SMTP 配置

```
SMTP_HOST=smtp.qq.com
SMTP_PORT=587
SMTP_SECURE=false  # 使用 STARTTLS
```

#### IMAP 配置

```
IMAP_HOST=imap.qq.com
IMAP_PORT=993
IMAP_SECURE=true   # 使用 SSL
```

#### 授权码获取步骤

1. 登录 QQ 邮箱：https://mail.qq.com
2. 点击右上角"设置" → "账户"
3. 找到"POP3/IMAP/SMTP/Exchange/CardDAV/CalDAV服务"
4. 开启 "SMTP 服务"
5. 点击"生成授权码"
6. 使用短信验证
7. 将生成的授权码复制到 `SMTP_PASS`

#### 注意事项

- QQ 邮箱要求使用授权码，不是邮箱密码
- 授权码有效期：永久
- 每个邮箱最多生成 10 个授权码

---

### 163 邮箱（网易邮箱）

#### SMTP 配置

```
SMTP_HOST=smtp.163.com
SMTP_PORT=465  # SSL
# 或
SMTP_PORT=587  # STARTTLS
SMTP_SECURE=false
```

#### IMAP 配置

```
IMAP_HOST=imap.163.com
IMAP_PORT=993
IMAP_SECURE=true
```

#### 授权码获取步骤

1. 登录 163 邮箱：https://mail.163.com
2. 点击右上角"设置" → "POP3/SMTP/IMAP"
3. 找到"SMTP 服务"并开启
4. 点击"授权码管理"
5. 点击"生成授权码"
6. 使用手机验证
7. 将生成的授权码复制到 `SMTP_PASS` 和 `IMAP_PASS`

#### 注意事项

- 163 邮箱也需要使用授权码
- 授权码格式：16 位字母数字组合

---

### Gmail

#### SMTP 配置

```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false  # 使用 STARTTLS
```

#### IMAP 配置

```
IMAP_HOST=imap.gmail.com
IMAP_PORT=993
IMAP_SECURE=true
```

#### 授权码获取步骤（Gmail 应用密码）

Gmail 当前更推荐 OAuth / Sign in with Google 方案。对于 JobPilot 这种本地测试工具，可以使用 Gmail 应用密码（16 位 passcode），但前提是：

1. 账号已开启两步验证
2. 账号支持应用密码功能

**获取步骤**：

1. 确保 Gmail 账号已开启两步验证
2. 访问：https://myaccount.google.com/security
3. 点击"两步验证"
4. 完成两步验证设置
5. 返回"安全"页面
6. 点击"应用密码"
7. 选择应用："邮件"
8. 选择设备："Windows 计算机"（或其他）
9. 点击"生成"
10. 复制生成的 16 位密码到 `SMTP_PASS` 和 `IMAP_PASS`

#### 注意事项

- Gmail 应用密码是 16 位 passcode，不是 Gmail 登录密码
- 必须先开启两步验证才能生成应用密码
- 如果账号没有显示"应用密码"选项，可能是组织账号（Google Workspace），需要联系管理员

---

### Outlook / Microsoft 365

#### SMTP 配置

```
SMTP_HOST=smtp.office365.com
SMTP_PORT=587
SMTP_SECURE=false  # 使用 STARTTLS
```

#### IMAP 配置

```
IMAP_HOST=outlook.office365.com
IMAP_PORT=993
IMAP_SECURE=true
```

#### 授权码获取说明

**Outlook.com 个人邮箱**：

1. 登录 Outlook.com：https://outlook.live.com
2. 进入"设置" → "查看全部 Outlook 设置"
3. 找到"POP 和 IMAP"设置
4. 使用官方提供的 POP/IMAP/SMTP 设置信息
5. 如需应用密码，可在"安全设置"中查找

**Microsoft 365 工作或学校账号**：

是否支持应用密码取决于组织管理员和安全策略：

- 部分组织允许使用应用密码
- 部分组织强制要求 OAuth 2.0 认证
- 如果无法使用应用密码，当前 JobPilot 暂不支持 OAuth

#### 注意事项

- 不同类型账号的设置路径可能不同，请以微软官方文档为准
- 企业账号是否支持应用密码取决于组织策略，可能需要联系管理员
- 如果无法使用应用密码，当前 JobPilot 暂不支持 OAuth 方案

---

## 授权码说明

### 什么是授权码？

授权码是邮箱服务商为第三方应用提供的临时密码，与邮箱登录密码不同。主要特点：

- **独立于主密码**：使用授权码不会泄露邮箱登录密码
- **可撤销**：可以在邮箱设置中随时撤销
- **有权限限制**：只能用于邮件发送，不能用于登录邮箱网页

### 为什么需要授权码？

1. **安全隔离**：第三方应用不需要知道你的邮箱密码
2. **权限控制**：可以限制授权码只能发送邮件
3. **可追溯**：可以查看哪些应用使用了授权码
4. **可撤销**：如果授权码泄露，可以立即撤销并生成新的

### 授权码 vs 邮箱密码

| 特性     | 授权码           | 邮箱密码   |
| -------- | ---------------- | ---------- |
| 获取方式 | 在邮箱设置中生成 | 注册时设置 |
| 用途     | 仅限邮件发送     | 登录邮箱   |
| 安全性   | 更高，可撤销     | 主密码     |
| 泄露风险 | 低               | 高         |

---

## 安全模式说明

### 当前配置（推荐）

```env
EMAIL_TEST_MODE=false      # 连接真实邮箱
REAL_APPLICATION_SEND_ENABLED=false  # 禁止真实投递
```

### 允许的行为

✅ **允许**:

- 测试 SMTP 连接
- 测试 IMAP 连接
- 发送测试求职邮件（到 NOTIFY_EMAIL）
- 检查邮件配置是否正确
- 监控邮箱回复

❌ **禁止**:

- 向真实 HR 邮箱（hr@company.com）发送求职邮件
- 向任何岗位的 hrEmail 字段发送邮件
- 批量投递真实求职申请

### 测试求职邮件的目的地

当 `EMAIL_TEST_MODE=false` 且 `REAL_APPLICATION_SEND_ENABLED=false` 时：

- **测试求职邮件** → 发送到 `NOTIFY_EMAIL`
- **真实求职邮件** → ❌ 被阻止

这确保你可以在测试环境中验证邮件模板、格式、内容是否正确，而不会打扰真实的 HR。

---

## 测试步骤

### 第一步：配置环境变量

编辑 `backend/.env` 文件：

```env
# 邮箱配置
EMAIL_TEST_MODE=false
REAL_APPLICATION_SEND_ENABLED=false

# SMTP 配置（填写你的邮箱）
SMTP_HOST=smtp.qq.com
SMTP_PORT=587
SMTP_USER=your-email@qq.com
SMTP_PASS=your-auth-code  # 授权码，不是密码
SMTP_FROM=JobPilot <your-email@qq.com>

# IMAP 配置
IMAP_HOST=imap.qq.com
IMAP_PORT=993
IMAP_USER=your-email@qq.com
IMAP_PASS=your-auth-code
IMAP_SECURE=true

# 通知邮箱
NOTIFY_EMAIL=your-personal-email@qq.com
```

### 第二步：重启后端服务

```bash
# 停止当前服务
# Ctrl+C

# 重新启动
cd backend
npm run dev
```

检查启动日志：

```
Starting email monitor (Test Mode: false, Interval: */10 * * * *)
Email monitor started successfully
JobPilot API Server running on port 3000
```

注意：启动日志应该显示 `Test Mode: false`，而不是 `Test Mode: true`。

### 第三步：测试 SMTP 连接

在浏览器或使用 curl：

```bash
curl -X POST http://localhost:3000/api/email/test-smtp
```

**预期结果**:

```json
{
  "success": true,
  "message": "SMTP 连接测试成功！",
  "connected": true
}
```

**可能的问题**:

- 如果返回 "SMTP 认证失败"，检查 SMTP_USER 和 SMTP_PASS
- 如果返回 "SMTP 连接失败"，检查 SMTP_HOST 和 SMTP_PORT
- 确保邮箱已开启 SMTP 服务
- 确保使用的是授权码，不是邮箱密码

### 第四步：测试 IMAP 连接

```bash
curl -X POST http://localhost:3000/api/email/test-imap
```

**预期结果**:

```json
{
  "success": true,
  "message": "IMAP 连接测试成功！",
  "connected": true
}
```

**可能的问题**:

- 如果返回 "IMAP 认证失败"，检查 IMAP_USER 和 IMAP_PASS
- 如果返回 "IMAP 连接失败"，检查 IMAP_HOST 和 IMAP_PORT
- 确保邮箱已开启 IMAP 服务

### 第五步：发送测试求职邮件

```bash
curl -X POST http://localhost:3000/api/email/send-test-application
```

**预期结果**:

```json
{
  "success": true,
  "message": "测试求职邮件发送成功",
  "email": {
    "to": "your-personal-email@qq.com",
    "subject": "求职申请：测试岗位 - 测试公司"
  }
}
```

**验证**:

1. 检查 `NOTIFY_EMAIL` 邮箱，是否收到测试邮件
2. 邮件主题应该包含"【JobPilot 测试邮件】"
3. 邮件内容应该标注"这是一封测试求职邮件"

### 第六步：检查邮件通知记录

```bash
curl http://localhost:3000/api/notifications
```

**预期结果**:

- 应该看到新创建的 "sent" 类型通知
- 邮件发送到 NOTIFY_EMAIL，不是真实 HR 邮箱

---

## 安全验证

### 验证 1：岗位投递被阻止

尝试投递一个岗位：

```bash
curl -X POST http://localhost:3000/api/application-email/send/{jobId}
```

**预期结果**:

```json
{
  "success": false,
  "error": "真实投递安全开关未开启，请在确认风险后设置 REAL_APPLICATION_SEND_ENABLED=true",
  "safetyWarning": true
}
```

### 验证 2：检查没有发送到真实 HR

1. 打开 `NOTIFY_EMAIL` 邮箱
2. 检查收到的邮件
3. 确认：
   - 发件人是你的邮箱（SMTP_USER）
   - 收件人是你的个人邮箱（NOTIFY_EMAIL）
   - 没有发送到任何 HR 邮箱（hr@company.com）

### 验证 3：检查邮件日志

后端控制台应该显示：

```
[Test Mode: false, Real Send: false]
Sending test application email to: your-personal-email@qq.com
SMTP connected successfully
Email sent successfully
```

**不应该显示**:

```
Sending real application to: hr@company.com  ❌
```

### 验证 4：检查数据库记录

```bash
curl http://localhost:3000/api/notifications
```

检查返回的通知记录：

- `type` 应该是 "sent"
- `to` 应该是 NOTIFY_EMAIL
- 不应该有发送到 HR 邮箱的记录

---

## 故障排除

### 问题 1：SMTP 连接失败

**错误信息**: "SMTP 连接失败，请检查 SMTP_HOST 和 SMTP_PORT"

**解决方案**:

1. 确认 SMTP_HOST 正确（不同邮箱服务地址不同）
2. 确认 SMTP_PORT 正确（587 用于 STARTTLS，465 用于 SSL）
3. 确认邮箱服务已开启 SMTP
4. 检查防火墙或网络代理设置

### 问题 2：SMTP 认证失败

**错误信息**: "SMTP 认证失败，请检查 SMTP_USER 和 SMTP_PASS"

**解决方案**:

1. 确认使用的是授权码，不是邮箱密码
2. 确认授权码正确且未过期
3. 确认邮箱已开启 SMTP 服务
4. 对于 QQ 邮箱，确认生成了授权码而非使用 QQ 密码

### 问题 3：IMAP 连接失败

**错误信息**: "IMAP 连接失败，请检查 IMAP_HOST 和 IMAP_PORT"

**解决方案**:

1. 确认 IMAP_HOST 正确
2. 确认 IMAP 服务已开启
3. 确认端口号正确（993 用于 SSL）
4. 检查网络连接

### 问题 4：授权码无效

**常见原因**:

1. 使用了邮箱登录密码而不是授权码
2. 授权码已过期或被撤销
3. Gmail 的应用密码需要先开启两步验证
4. QQ/163 邮箱需要单独开启 IMAP 服务

---

## 快速检查清单

在开始真实邮箱测试前，确认以下所有项：

### 环境变量检查

- [ ] `EMAIL_TEST_MODE=false`
- [ ] `REAL_APPLICATION_SEND_ENABLED=false`
- [ ] `SMTP_HOST` 已填写
- [ ] `SMTP_USER` 已填写
- [ ] `SMTP_PASS` 已填写授权码
- [ ] `IMAP_HOST` 已填写
- [ ] `IMAP_USER` 已填写
- [ ] `IMAP_PASS` 已填写授权码
- [ ] `NOTIFY_EMAIL` 已填写（你的个人邮箱）

### 邮箱服务检查

- [ ] SMTP 服务已开启
- [ ] IMAP 服务已开启（如果需要监控回复）
- [ ] 已获取授权码
- [ ] 授权码未过期

### 安全检查

- [ ] `REAL_APPLICATION_SEND_ENABLED=false`
- [ ] `NOTIFY_EMAIL` 是你的个人邮箱
- [ ] HR 邮箱（hr@company.com）不会收到任何邮件

---

## 下一步

完成真实邮箱测试后，如果决定启用真实投递：

### 启用真实投递（⚠️ 谨慎操作）

1. **确保已完成所有测试**
   - SMTP 测试通过
   - IMAP 测试通过
   - 测试求职邮件正常
   - 邮件模板内容满意

2. **备份当前配置**

   ```bash
   cp backend/.env backend/.env.test-backup
   ```

3. **修改环境变量**

   ```env
   REAL_APPLICATION_SEND_ENABLED=true
   ```

4. **重启服务**

   ```bash
   # Ctrl+C 停止
   npm run dev
   ```

5. **单次测试真实投递**
   - 选择一个真实想投递的岗位
   - 点击"邮件投递"
   - 确认发送到真实的 HR 邮箱
   - 检查 HR 是否收到邮件

6. **恢复安全设置**（如果不需要持续投递）
   ```bash
   cp backend/.env.test-backup backend/.env
   npm run dev
   ```

---

## 最终安全原则

**真实发送给 HR 必须同时满足以下所有条件**：

1. **EMAIL_TEST_MODE=false**
   - 允许连接真实邮箱服务
   - 系统不再模拟邮件发送

2. **REAL_APPLICATION_SEND_ENABLED=true**
   - 真实投递安全开关已开启
   - 仅在充分测试后启用

3. **岗位 canApply=true**
   - 岗位通过匹配度分析
   - 符合自动投递规则

4. **未超过每日上限**
   - 今日投递数量 < dailyMaxApply
   - 当前平台投递数量 < platformMaxApply

5. **未重复投递**
   - 该岗位之前未投递过
   - 没有失败的投递记录

6. **HR 邮箱存在**
   - 岗位的 hrEmail 字段已填写
   - 邮箱格式有效

7. **用户在前端确认发送**
   - 用户主动点击"邮件投递"按钮
   - 经过投递预览确认

---

**注意**：即使所有条件都满足，也请在发送前仔细检查：

- 邮件内容是否正确
- 目标公司是否真实存在
- 投递的岗位是否适合自己

---

## 联系方式

如果遇到问题：

1. 检查本文档的"故障排除"部分
2. 查看后端控制台日志
3. 检查邮件服务商的支持文档
4. 确认环境变量配置正确

---

**文档版本**: 1.1
**最后更新**: 2026-04-29
**适用版本**: JobPilot v1.0+
