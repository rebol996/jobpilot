<template>
  <div>
    <h2 style="margin-bottom: 20px;">邮件通知记录</h2>

    <el-row :gutter="20" style="margin-bottom: 20px;">
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon size="24" color="#409EFF"><Promotion /></el-icon>
              <span style="margin-left: 10px;">已发送</span>
            </div>
          </template>
          <div style="font-size: 32px; font-weight: bold; text-align: center; color: #409EFF;">
            {{ stats.sent }}
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon size="24" color="#67C23A"><Message /></el-icon>
              <span style="margin-left: 10px;">已收到</span>
            </div>
          </template>
          <div style="font-size: 32px; font-weight: bold; text-align: center; color: #67C23A;">
            {{ stats.received }}
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon size="24" color="#E6A23C"><Bell /></el-icon>
              <span style="margin-left: 10px;">提醒</span>
            </div>
          </template>
          <div style="font-size: 32px; font-weight: bold; text-align: center; color: #E6A23C;">
            {{ stats.reminder }}
          </div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon size="24" color="#909399"><Document /></el-icon>
              <span style="margin-left: 10px;">总计</span>
            </div>
          </template>
          <div style="font-size: 32px; font-weight: bold; text-align: center; color: #909399;">
            {{ stats.total }}
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card style="margin-bottom: 20px;">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>邮箱监控状态</span>
          <div>
            <el-button type="primary" @click="refreshStatus" :loading="loadingStatus">
              <el-icon><Refresh /></el-icon>
              刷新状态
            </el-button>
          </div>
        </div>
      </template>
      <el-descriptions :column="2" border>
        <el-descriptions-item label="监控状态">
          <el-tag :type="monitorStatus.enabled ? 'success' : 'info'">
            {{ monitorStatus.enabled ? '已开启' : '已关闭' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="测试模式">
          <el-tag :type="monitorStatus.testMode ? 'warning' : 'success'">
            {{ monitorStatus.testMode ? '是' : '否' }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="检查间隔">
          {{ monitorStatus.interval }}
        </el-descriptions-item>
        <el-descriptions-item label="上次检查时间">
          {{ formatDate(monitorStatus.lastCheckTime) }}
        </el-descriptions-item>
        <el-descriptions-item label="上次检查结果" :span="2">
          <span v-if="monitorStatus.lastCheckResult">
            <el-tag :type="monitorStatus.lastCheckResult.success ? 'success' : 'danger'" size="small">
              {{ monitorStatus.lastCheckResult.success ? '成功' : '失败' }}
            </el-tag>
            <span style="margin-left: 10px; color: #666;">
              {{ monitorStatus.lastCheckResult.message || monitorStatus.lastCheckResult.error }}
            </span>
          </span>
          <span v-else style="color: #999;">暂无检查记录</span>
        </el-descriptions-item>
      </el-descriptions>

      <el-divider />

      <el-space>
        <el-button type="primary" @click="checkEmails" :loading="checking">
          <el-icon><Search /></el-icon>
          手动检查回复
        </el-button>
        <el-button type="success" @click="showMockDialog = true" :disabled="!monitorStatus.testMode">
          <el-icon><Plus /></el-icon>
          创建模拟回复
        </el-button>
      </el-space>

      <el-alert
        v-if="!monitorStatus.enabled"
        title="邮箱监控已关闭"
        type="warning"
        description="请在环境变量中设置 REPLY_MONITOR_ENABLED=true 开启监控"
        style="margin-top: 20px;"
        :closable="false"
      />

      <el-alert
        v-if="monitorStatus.testMode"
        title="当前为测试模式"
        type="info"
        description="在测试模式下，不会连接真实邮箱，也不会发送真实提醒邮件"
        style="margin-top: 20px;"
        :closable="false"
      />
    </el-card>

    <el-card>
      <template #header>
        <div style="display: flex; justify-content: space-between;">
          <span>邮件记录</span>
          <div>
            <el-select v-model="filters.type" placeholder="全部类型" clearable style="width: 150px; margin-right: 10px;">
              <el-option label="发送" value="sent" />
              <el-option label="收到" value="received" />
              <el-option label="提醒" value="reminder" />
            </el-select>
            <el-button type="primary" @click="loadNotifications">搜索</el-button>
          </div>
        </div>
      </template>

      <el-table :data="notifications" style="width: 100%" v-loading="loading">
        <el-table-column prop="type" label="类型" width="100">
          <template #default="scope">
            <el-tag :type="getTypeTag(scope.row.type)">
              {{ getTypeText(scope.row.type) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="from" label="发件人" width="200" />
        <el-table-column prop="to" label="收件人" width="200" />
        <el-table-column prop="subject" label="主题" />
        <el-table-column prop="sentAt" label="时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.sentAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="scope">
            <el-button size="small" @click="viewEmail(scope.row)">查看</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="emailDialogVisible" title="邮件详情" width="600px">
      <el-descriptions :column="1" border>
        <el-descriptions-item label="类型">
          <el-tag :type="getTypeTag(currentEmail.type)">
            {{ getTypeText(currentEmail.type) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="发件人">{{ currentEmail.from }}</el-descriptions-item>
        <el-descriptions-item label="收件人">{{ currentEmail.to }}</el-descriptions-item>
        <el-descriptions-item label="主题">{{ currentEmail.subject }}</el-descriptions-item>
        <el-descriptions-item label="时间">{{ formatDate(currentEmail.sentAt) }}</el-descriptions-item>
      </el-descriptions>
      <el-divider>邮件内容</el-divider>
      <div style="white-space: pre-wrap; line-height: 1.8; max-height: 400px; overflow-y: auto;">
        {{ currentEmail.content }}
      </div>
      <template #footer>
        <el-button @click="emailDialogVisible = false">关闭</el-button>
        <el-button type="primary" v-if="currentEmail.type === 'received'" @click="sendReminder">
          发送提醒邮件
        </el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="showMockDialog" title="创建模拟回复（测试模式）" width="500px">
      <el-form :model="mockForm" label-width="120px">
        <el-form-item label="发件人邮箱">
          <el-input v-model="mockForm.fromEmail" placeholder="hr@example.com" />
        </el-form-item>
        <el-form-item label="邮件主题">
          <el-input v-model="mockForm.subject" placeholder="Re: 应聘【Vue 前端开发工程师】" />
        </el-form-item>
        <el-form-item label="邮件内容">
          <el-input
            v-model="mockForm.content"
            type="textarea"
            :rows="6"
            placeholder="您好，已收到您的简历，方便明天下午进行线上面试吗？"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showMockDialog = false">取消</el-button>
        <el-button type="primary" @click="createMockReply" :loading="creatingMock">创建模拟回复</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { notificationAPI, emailMonitorAPI } from '@/api'

const loading = ref(false)
const loadingStatus = ref(false)
const notifications = ref([])
const stats = ref({
  total: 0,
  sent: 0,
  received: 0,
  reminder: 0
})

const filters = ref({
  type: ''
})

const emailDialogVisible = ref(false)
const currentEmail = ref({})

const showMockDialog = ref(false)
const creatingMock = ref(false)
const checking = ref(false)

const mockForm = ref({
  fromEmail: '',
  subject: '',
  content: ''
})

const monitorStatus = ref({
  enabled: false,
  testMode: true,
  interval: '*/10 * * * *',
  lastCheckTime: null,
  lastCheckResult: null
})

onMounted(() => {
  loadStats()
  loadNotifications()
  loadMonitorStatus()
})

const loadStats = async () => {
  try {
    const res = await notificationAPI.getStats()
    stats.value = res.data
  } catch (error) {
    console.error('Failed to load stats:', error)
  }
}

const loadNotifications = async () => {
  loading.value = true
  try {
    const res = await notificationAPI.getAll({
      type: filters.value.type || undefined
    })
    notifications.value = res.data
  } catch (error) {
    ElMessage.error('加载邮件记录失败')
  } finally {
    loading.value = false
  }
}

const loadMonitorStatus = async () => {
  loadingStatus.value = true
  try {
    const res = await emailMonitorAPI.getStatus()
    monitorStatus.value = res.data
  } catch (error) {
    console.error('Failed to load monitor status:', error)
  } finally {
    loadingStatus.value = false
  }
}

const refreshStatus = async () => {
  await loadMonitorStatus()
  await loadNotifications()
  await loadStats()
}

const checkEmails = async () => {
  checking.value = true
  try {
    const res = await emailMonitorAPI.check()
    if (res.data.success) {
      ElMessage.success(res.data.message)
      await refreshStatus()
    }
  } catch (error) {
    ElMessage.error('检查失败：' + (error.response?.data?.error || error.message))
  } finally {
    checking.value = false
  }
}

const createMockReply = async () => {
  creatingMock.value = true
  try {
    const res = await emailMonitorAPI.mockReply(mockForm.value)
    if (res.data.success) {
      ElMessage.success('模拟回复创建成功')
      showMockDialog.value = false
      await refreshStatus()
      mockForm.value = {
        fromEmail: '',
        subject: '',
        content: ''
      }
    }
  } catch (error) {
    ElMessage.error('创建失败：' + (error.response?.data?.error || error.message))
  } finally {
    creatingMock.value = false
  }
}

const getTypeTag = (type) => {
  const tags = {
    sent: 'primary',
    received: 'success',
    reminder: 'warning'
  }
  return tags[type] || 'info'
}

const getTypeText = (type) => {
  const texts = {
    sent: '发送',
    received: '收到',
    reminder: '提醒'
  }
  return texts[type] || type
}

const formatDate = (date) => {
  if (!date) return '未知'
  return new Date(date).toLocaleString('zh-CN')
}

const viewEmail = (email) => {
  currentEmail.value = email
  emailDialogVisible.value = true
}

const sendReminder = () => {
  ElMessage.success('提醒邮件发送成功（模拟）')
  emailDialogVisible.value = false
}
</script>
