# JobPilot 自动投递决策引擎 - 实现文档

## 📋 实现完成总结

自动投递决策引擎已成功实现！所有功能已完成开发并通过测试。

## 🔧 修改的文件

### 后端文件

1. **数据库 Schema** - [schema.prisma](file:///D:/JobPilot/backend/prisma/schema.prisma)
   - 更新 `Job` 模型：添加 `jdText`、`analyzeResult`、`canApply`、`rejectReasons`、`passReasons` 字段
   - 更新 `AutoApplyRule` 模型：重命名字段以更清晰（`autoApplyEnabled`、`dailyMaxApply`、`platformMaxApply`、`allowCities`、`allowKeywords`、`blockKeywords`、`blockCompanies`）
   - 新状态值：`待分析`、`符合要求`、`不符合要求`、`待投递`、`已投递`、`投递失败`、`需要人工处理`、`已回复`

2. **匹配度计算服务** - [matchingService.js](file:///D:/JobPilot/backend/src/services/matchingService.js)
   - 实现完整的匹配度计算算法（100分制）
   - 加分规则：岗位关键词、JD关键词、技术关键词、方向关键词
   - 扣分规则：屏蔽关键词、屏蔽公司、JD过短
   - 实现投递资格检查逻辑

3. **岗位路由** - [jobs.js](file:///D:/JobPilot/backend/src/routes/jobs.js)
   - `POST /api/jobs/:id/analyze` - 单个岗位分析
   - `POST /api/jobs/analyze-all` - 批量分析所有待分析岗位
   - 更新字段名：`description` → `jdText`
   - 更新状态值：`active` → `待分析`

4. **投递预览路由** - [apply.js](file:///D:/JobPilot/backend/src/routes/apply.js) (新建)
   - `POST /api/apply/preview/:jobId` - 预览岗位投递资格

5. **规则路由** - [rules.js](file:///D:/JobPilot/backend/src/routes/rules.js)
   - 更新字段名以匹配新 schema

6. **主入口文件** - [index.js](file:///D:/JobPilot/backend/src/index.js)
   - 注册新的 `apply` 路由

7. **Mock 数据初始化** - [initMockData.js](file:///D:/JobPilot/backend/src/scripts/initMockData.js)
   - 更新以使用新的字段名和状态值

### 前端文件

8. **API 调用封装** - [api/index.js](file:///D:/JobPilot/frontend/src/api/index.js)
   - 添加 `jobAPI.analyze()` 和 `jobAPI.analyzeAll()`
   - 添加 `applyAPI.preview()`

9. **岗位列表页** - [views/jobs/JobList.vue](file:///D:/JobPilot/frontend/src/views/jobs/JobList.vue)
   - 添加"分析"和"预览"按钮
   - 添加"批量分析"按钮
   - 显示匹配度、可投递状态、拒绝原因
   - 添加状态筛选（待分析、符合要求、不符合要求等）
   - 投递预览对话框，显示完整的分析结果

10. **岗位详情页** - [views/jobs/JobDetail.vue](file:///D:/JobPilot/frontend/src/views/jobs/JobDetail.vue)
    - 添加"分析此岗位"按钮
    - 添加"投递预览"按钮
    - 展示完整的分析结果详情：
      - 匹配度分数
      - 是否可投递
      - 通过原因和拒绝原因
      - 加分项和扣分项
      - 命中的关键词
      - 投递记录

11. **规则设置页** - [views/settings/RulesSettings.vue](file:///D:/JobPilot/frontend/src/views/settings/RulesSettings.vue)
    - 更新字段以匹配新的规则模型
    - 添加匹配度计算规则说明
    - 添加加分规则和扣分规则说明

## 🌐 新增 API 接口

### 1. POST `/api/jobs/:id/analyze`
对单个岗位进行匹配度分析和投递判断

**请求参数：**
- `id` (URL参数) - 岗位ID

**响应示例：**
```json
{
  "success": true,
  "jobId": "xxx-xxx-xxx",
  "matchScore": 85,
  "canApply": true,
  "status": "符合要求",
  "rejectReasons": "",
  "passReasons": "匹配度达到要求; 城市符合要求; 未超过今日投递上限...",
  "analysis": {
    "bonusPoints": [
      "岗位标题命中允许关键词: 前端,JavaScript (+20)",
      "技术关键词匹配: JavaScript,Vue,HTML (+15)"
    ],
    "penaltyPoints": [],
    "totalScore": 85,
    "details": {
      "matchedTitleKeywords": ["前端", "JavaScript"],
      "matchedJdKeywords": [],
      "matchedTechnicalKeywords": ["JavaScript", "Vue", "HTML"],
      "matchedDirectionKeywords": ["前端"],
      "jdLength": 156
    }
  }
}
```

### 2. POST `/api/jobs/analyze-all`
批量分析所有待分析岗位

**响应示例：**
```json
{
  "success": true,
  "totalAnalyzed": 5,
  "results": [
    {
      "jobId": "xxx-xxx-1",
      "companyName": "字节跳动",
      "jobTitle": "前端开发工程师",
      "matchScore": 85,
      "canApply": true,
      "status": "符合要求",
      "rejectReasons": "",
      "passReasons": "匹配度达到要求..."
    }
  ]
}
```

### 3. POST `/api/apply/preview/:jobId`
预览某个岗位是否可以投递（不真正投递）

**请求参数：**
- `jobId` (URL参数) - 岗位ID

**响应示例：**
```json
{
  "success": true,
  "jobId": "xxx-xxx-xxx",
  "companyName": "字节跳动",
  "jobTitle": "前端开发工程师",
  "matchScore": 85,
  "canApply": true,
  "status": "符合要求",
  "rejectReasons": "",
  "passReasons": "匹配度达到要求; 城市符合要求...",
  "message": "该岗位符合自动投递条件",
  "analysis": { ... }
}
```

### 4. GET `/api/rules`
获取当前自动投递规则

**响应示例：**
```json
{
  "id": "xxx-xxx-xxx",
  "autoApplyEnabled": false,
  "dailyMaxApply": 10,
  "platformMaxApply": 5,
  "minMatchScore": 75,
  "allowCities": "北京,上海,广州,深圳,杭州,远程",
  "allowKeywords": "前端,Vue,JavaScript,测试,Postman,Web,ERP,WMS",
  "blockKeywords": "销售,电销,客服,运营,主播,培训",
  "blockCompanies": "培训,外包,人力,咨询",
  "createdAt": "2026-04-29T00:00:00.000Z",
  "updatedAt": "2026-04-29T00:00:00.000Z"
}
```

### 5. PUT `/api/rules`
保存自动投递规则

**请求体：**
```json
{
  "autoApplyEnabled": true,
  "dailyMaxApply": 10,
  "platformMaxApply": 5,
  "minMatchScore": 75,
  "allowCities": "北京,上海,广州,深圳,杭州,远程",
  "allowKeywords": "前端,Vue,JavaScript,测试,Postman,Web,ERP,WMS",
  "blockKeywords": "销售,电销,客服,运营,主播,培训",
  "blockCompanies": "培训,外包,人力,咨询"
}
```

## 🧮 匹配度计算规则

### 加分规则（最高100分）

1. **岗位标题包含允许关键词**：每命中一个 **+10**，最多 **+30**
2. **JD包含允许关键词**：每命中一个 **+5**，最多 **+30**
3. **城市在允许列表中**：**+15**
4. **技术关键词**（Vue、Vue3、JavaScript、TypeScript、HTML、CSS、Element Plus、Node.js、Express、Postman、接口测试、自动化测试、ERP、WMS）：每命中一个 **+5**，最多 **+20**
5. **方向关键词**（前端、Web、测试、软件测试、测试开发）：每命中一个 **+10**，最多 **+20**

### 扣分规则

1. **岗位标题或JD包含屏蔽关键词**：每命中一个 **-30**
2. **公司名称包含屏蔽公司关键词**：每命中一个 **-40**
3. **JD内容太短（少于50字）**：**-20**

### 最终分数限制
- 最终分数限制在 **0 到 100** 之间

## ✅ 投递资格判断

只有同时满足以下条件，`canApply` 才为 `true`：

1. ✅ `autoApplyEnabled` 为 `true`（自动投递已开启）
2. ✅ `matchScore >= minMatchScore`（匹配度达到要求）
3. ✅ 城市在 `allowCities` 中（如果设置了城市限制）
4. ✅ 不包含 `blockKeywords`（未命中屏蔽关键词）
5. ✅ 公司不包含 `blockCompanies`（未命中屏蔽公司）
6. ✅ 今日投递数量未超过 `dailyMaxApply`
7. ✅ 当前平台今日投递数量未超过 `platformMaxApply`
8. ✅ 没有重复投递过同一个岗位
9. ✅ 岗位状态不是"已投递"

如果不满足任何条件，会在 `rejectReasons` 中列出所有原因。

## 🧪 测试指南

### 访问地址
- **前端应用**: http://localhost:5174/
- **后端 API**: http://localhost:3000/

### 测试 1：单个岗位分析

**步骤：**
1. 打开浏览器访问 http://localhost:5174/jobs
2. 点击任意岗位行的"**分析**"按钮
3. 等待分析完成，页面会自动刷新
4. 查看该岗位的匹配度、状态、可投递标识和拒绝原因

**预期结果：**
- 岗位状态从"待分析"变为"符合要求"或"不符合要求"
- 匹配度分数根据 JD 内容计算
- 如果可投递，`canApply` 为 `true`

### 测试 2：批量分析

**步骤：**
1. 访问 http://localhost:5174/jobs
2. 点击右上角的"**批量分析**"按钮
3. 等待所有待分析岗位分析完成

**预期结果：**
- 所有状态为"待分析"的岗位都会被分析
- 显示成功消息，包含分析数量
- 岗位列表自动刷新

### 测试 3：投递预览

**步骤：**
1. 访问 http://localhost:5174/jobs
2. 点击任意岗位行的"**预览**"按钮
3. 在弹出的对话框中查看完整的投递预览信息

**预期结果：**
- 显示匹配度分数
- 显示通过原因（绿色标签）
- 显示拒绝原因（红色标签，如果有）
- 显示加分项和扣分项详情
- 显示命中的关键词

**也可以在岗位详情页测试：**
1. 点击岗位的"**查看**"按钮进入详情页
2. 点击"**投递预览**"按钮
3. 在右侧查看预览结果卡片

### 测试 4：规则设置

**步骤：**
1. 访问 http://localhost:5174/settings
2. 查看当前的自动投递规则
3. 修改规则（如调整最低匹配度、添加屏蔽关键词等）
4. 返回岗位列表，重新分析某个岗位

**预期结果：**
- 规则修改后，分析结果会相应变化
- 例如：将最低匹配度从75降到50，更多岗位会变为"符合要求"
- 例如：添加新的屏蔽关键词，包含该词的岗位会变为"不符合要求"

### 测试 5：岗位详情页完整流程

**步骤：**
1. 访问 http://localhost:5174/jobs
2. 点击任意岗位的"**查看**"按钮
3. 在详情页点击"**分析此岗位**"
4. 分析完成后，查看"分析结果详情"卡片
5. 点击"**投递预览**"查看详细判断过程

**预期结果：**
- 完整展示匹配度计算过程
- 清晰显示通过原因和拒绝原因
- 展示所有命中的关键词

## 🎯 使用场景示例

### 场景 1：筛选高匹配度岗位
1. 访问岗位列表
2. 设置状态筛选为"符合要求"
3. 按匹配度降序排列
4. 快速找到最适合自己的岗位

### 场景 2：调试匹配规则
1. 添加一个新岗位（带完整 JD）
2. 先预览查看分析结果
3. 根据分析结果调整规则设置
4. 重新分析该岗位验证效果

### 场景 3：批量处理
1. 导入一批岗位数据（状态为"待分析"）
2. 点击"批量分析"
3. 系统自动分析所有岗位并更新状态
4. 筛选出"符合要求"的岗位进行投递

## 🔒 安全限制

系统已实现以下安全限制：

1. ✅ 每日投递数量限制（默认10封）
2. ✅ 单平台每日投递限制（默认5封）
3. ✅ 最低匹配度要求（默认75分）
4. ✅ 城市限制
5. ✅ 关键词过滤（允许和屏蔽）
6. ✅ 公司黑名单
7. ✅ 重复投递检测
8. ✅ 所有投递都有记录

## 📝 注意事项

1. **Mock 模式**：当前所有功能都是 Mock 模式，不连接真实邮箱和招聘平台
2. **数据库已重置**：数据库已更新，所有旧数据已清除
3. **初始状态**：所有新岗位状态为"待分析"，需要手动点击"分析"或使用"批量分析"
4. **自动投递未开启**：默认 `autoApplyEnabled` 为 `false`，需要在规则设置中开启

## 🎉 功能亮点

1. **智能匹配度计算**：基于关键词的智能评分系统
2. **详细的分析报告**：展示加分项、扣分项、命中关键词
3. **透明的决策过程**：明确列出通过原因和拒绝原因
4. **灵活的规则配置**：支持城市、关键词、公司等多种过滤条件
5. **批量处理能力**：支持一次性分析所有待分析岗位
6. **友好的用户界面**：清晰的视觉反馈和操作引导

---

**项目已成功运行！** 
- 后端服务：http://localhost:3000
- 前端应用：http://localhost:5174

所有新功能已就绪，可以开始使用自动投递决策引擎了！🚀
