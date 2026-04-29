<template>
  <div>
    <h2 style="margin-bottom: 20px;">邮箱配置与测试</h2>

    <el-alert
      v-if="configStatus.emailTestMode === false && configStatus.realApplicationSendEnabled === false"
      title="⚠️ 当前为真实邮箱连接测试模式"
      type="warning"
      description="可以测试 SMTP/IMAP 连接，但禁止向真实 HR 投递求职邮件。所有测试求职邮件将发送到通知邮箱 (NOTIFY_EMAIL)。"
      style="margin-bottom: 20px; font-size: 16px;"
      show-icon
      :closable="false"
    />

    <el-card style="margin-bottom: 20px;">
      <template #header>
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <span>邮件配置状态</span>
          <el-button type="primary" @click="loadConfigStatus" :loading="loadingConfig">
            <el-icon><Refresh /></el-icon>
            刷新配置状态
          </el-button>
        </div>
      </template>

      <el-descriptions :column="2" border>
        <el-descriptions-item label="测试模式">
          <el-tag :type="configStatus.emailTestMode ? 'warning' : 'success'" size="large">
            {{ configStatus.emailTestMode ? '✓ 开启' : '✗ 关闭' }}
          </el-tag>
          <span style="margin-left: 10px; color: #666; font-size: 12px;">
            {{ configStatus.emailTestMode ? '不真实发送邮件' : '真实发送邮件' }}
          </span>
        </el-descriptions-item>

        <el-descriptions-item label="监控状态">
          <el-tag :type="configStatus.monitorEnabled ? 'success' : 'info'" size="large">
            {{ configStatus.monitorEnabled ? '✓ 已开启' : '✗ 已关闭' }}
          </el-tag>
        </el-descriptions-item>

        <el-descriptions-item label="SMTP 配置">
          <el-tag :type="configStatus.smtpConfigured ? 'success' : 'danger'" size="large">
            {{ configStatus.smtpConfigured ? '✓ 已配置' : '✗ 未配置' }}
          </el-tag>
          <span v-if="configStatus.smtpUserMasked" style="margin-left: 10px; color: #666;">
            用户：{{ configStatus.smtpUserMasked }}
          </span>
        </el-descriptions-item>

        <el-descriptions-item label="IMAP 配置">
          <el-tag :type="configStatus.imapConfigured ? 'success' : 'danger'" size="large">
            {{ configStatus.imapConfigured ? '✓ 已配置' : '✗ 未配置' }}
          </el-tag>
          <span v-if="configStatus.imapUserMasked" style="margin-left: 10px; color: #666;">
            用户：{{ configStatus.imapUserMasked }}
          </span>
        </el-descriptions-item>

        <el-descriptions-item label="通知邮箱">
          <el-tag :type="configStatus.notifyEmailConfigured ? 'success' : 'danger'" size="large">
            {{ configStatus.notifyEmailConfigured ? '✓ 已配置' : '✗ 未配置' }}
          </el-tag>
        </el-descriptions-item>

        <el-descriptions-item label="真实投递">
          <el-tag :type="configStatus.realApplicationSendEnabled ? 'success' : 'warning'" size="large">
            {{ configStatus.realApplicationSendEnabled ? '✓ 已开启' : '✗ 已关闭' }}
          </el-tag>
          <span style="margin-left: 10px; color: #666; font-size: 12px;">
            {{ configStatus.realApplicationSendEnabled ? '可以发送给 HR' : '只允许测试邮件' }}
          </span>
        </el-descriptions-item>
      </el-descriptions>

      <el-alert
        v-if="configStatus.emailTestMode"
        title="当前处于测试模式"
        type="info"
        description="在测试模式下，所有邮件操作都不会真实执行。配置完成后，请将 EMAIL_TEST_MODE=false 切换到真实模式。"
        style="margin-top: 20px;"
        show-icon
        :closable="false"
      />

      <el-alert
        v-if="configStatus.emailTestMode === false && configStatus.realApplicationSendEnabled === false"
        title="真实投递已禁用"
        type="warning"
        description="当前禁止真实投递，只允许发送测试邮件到通知邮箱。如需真实投递，请设置 REAL_APPLICATION_SEND_ENABLED=true"
        style="margin-top: 20px;"
        show-icon
        :closable="false"
      />

      <el-alert
        v-if="!configStatus.smtpConfigured || !configStatus.imapConfigured"
        title="配置不完整"
        type="warning"
        description="请在 backend/.env 文件中配置 SMTP 和 IMAP 相关环境变量"
        style="margin-top: 20px;"
        show-icon
        :closable="false"
      />
    </el-card>

    <el-card style="margin-bottom: 20px;">
      <template #header>
        <span>配置测试</span>
      </template>

      <el-space wrap style="margin-bottom: 20px;">
        <el-button
          type="primary"
          @click="testSMTP"
          :loading="testingSMTP"
          :disabled="!configStatus.smtpConfigured"
        >
          <el-icon><Promotion /></el-icon>
          测试 SMTP 发送
        </el-button>

        <el-button
          type="success"
          @click="testIMAP"
          :loading="testingIMAP"
          :disabled="!configStatus.imapConfigured"
        >
          <el-icon><Connection /></el-icon>
          测试 IMAP 连接
        </el-button>

        <el-button
          type="warning"
          @click="sendTestApplication"
          :loading="sendingTestEmail"
          :disabled="!configStatus.smtpConfigured"
        >
          <el-icon><Document /></el-icon>
          发送测试求职邮件
        </el-button>
      </el-space>

      <el-divider />

      <div v-if="testResult">
        <el-alert
          :title="testResult.success ? '✓ ' + testResult.message : '✗ ' + testResult.error"
          :type="testResult.success ? 'success' : 'error'"
          :description="testResult.details || testResult.note"
          show-icon
          :closable="false"
          style="margin-top: 20px;"
        />

        <div v-if="testResult.testMode" style="margin-top: 20px;">
          <el-tag type="warning">测试模式 - 未真实执行操作</el-tag>
        </div>
      </div>

      <el-divider />

      <div style="margin-top: 20px;">
        <h4>测试说明：</h4>
        <ul style="line-height: 2; color: #666;">
          <li><strong>测试 SMTP 发送</strong>：向通知邮箱发送一封测试邮件，验证发件功能是否正常</li>
          <li><strong>测试 IMAP 连接</strong>：尝试连接邮箱服务器，验证收件功能是否正常</li>
          <li><strong>发送测试求职邮件</strong>：发送一封完整的测试求职邮件（只发到通知邮箱），验证邮件模板格式</li>
        </ul>

        <el-alert
          title="安全提示"
          type="warning"
          description="所有测试邮件都只会发送到您配置的 NOTIFY_EMAIL，不会发送给真实的 HR。"
          style="margin-top: 20px;"
          :closable="false"
        />
      </div>
    </el-card>

    <el-card>
      <template #header>
        <span>配置指南</span>
      </template>

      <el-collapse>
        <el-collapse-item title="SMTP 配置说明" name="smtp">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="SMTP_HOST">
              SMTP 服务器地址，例如：smtp.gmail.com, smtp.qq.com, smtp.163.com
            </el-descriptions-item>
            <el-descriptions-item label="SMTP_PORT">
              SMTP 端口，通常为 587（TLS）或 465（SSL）
            </el-descriptions-item>
            <el-descriptions-item label="SMTP_USER">
              您的邮箱地址，作为发件人
            </el-descriptions-item>
            <el-descriptions-item label="SMTP_PASS">
              邮箱授权码或密码（不是登录密码）
            </el-descriptions-item>
            <el-descriptions-item label="SMTP_FROM">
              发件人显示名称，例如：JobPilot &lt;your-email@example.com&gt;
            </el-descriptions-item>
          </el-descriptions>
        </el-collapse-item>

        <el-collapse-item title="IMAP 配置说明" name="imap">
          <el-descriptions :column="1" border>
            <el-descriptions-item label="IMAP_HOST">
              IMAP 服务器地址，通常与 SMTP 相同，例如：imap.gmail.com
            </el-descriptions-item>
            <el-descriptions-item label="IMAP_PORT">
              IMAP 端口，通常为 993
            </el-descriptions-item>
            <el-descriptions-item label="IMAP_USER">
              您的邮箱地址（与 SMTP_USER 相同）
            </el-descriptions-item>
            <el-descriptions-item label="IMAP_PASS">
              邮箱授权码或密码（与 SMTP_PASS 相同）
            </el-descriptions-item>
            <el-descriptions-item label="IMAP_SECURE">
              是否使用 SSL/TLS 连接，通常为 true
            </el-descriptions-item>
          </el-descriptions>
        </el-collapse-item>

        <el-collapse-item title="常见邮箱配置示例" name="examples">
          <div style="line-height: 2;">
            <h4>Gmail:</h4>
            <ul style="padding-left: 20px; color: #666;">
              <li>SMTP_HOST: smtp.gmail.com</li>
              <li>SMTP_PORT: 587</li>
              <li>需要开启"低安全性应用访问"或使用应用专用密码</li>
            </ul>

            <h4 style="margin-top: 15px;">QQ 邮箱:</h4>
            <ul style="padding-left: 20px; color: #666;">
              <li>SMTP_HOST: smtp.qq.com</li>
              <li>SMTP_PORT: 587</li>
              <li>需要到邮箱设置中开启 SMTP 服务并获取授权码</li>
            </ul>

            <h4 style="margin-top: 15px;">163 邮箱:</h4>
            <ul style="padding-left: 20px; color: #666;">
              <li>SMTP_HOST: smtp.163.com</li>
              <li>SMTP_PORT: 465 或 587</li>
              <li>需要到邮箱设置中开启 POP3/SMTP 服务并获取授权码</li>
            </ul>
          </div>
        </el-collapse-item>
      </el-collapse>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { emailConfigAPI } from '@/api'

const loadingConfig = ref(false)
const testingSMTP = ref(false)
const testingIMAP = ref(false)
const sendingTestEmail = ref(false)

const testResult = ref(null)

const configStatus = ref({
  emailTestMode: true,
  smtpConfigured: false,
  imapConfigured: false,
  notifyEmailConfigured: false,
  smtpUserMasked: '',
  imapUserMasked: '',
  monitorEnabled: false
})

onMounted(() => {
  loadConfigStatus()
})

const loadConfigStatus = async () => {
  loadingConfig.value = true
  try {
    const res = await emailConfigAPI.getConfigStatus()
    configStatus.value = res.data
    testResult.value = null
  } catch (error) {
    ElMessage.error('加载配置状态失败')
    console.error('Failed to load config status:', error)
  } finally {
    loadingConfig.value = false
  }
}

const testSMTP = async () => {
  testingSMTP.value = true
  testResult.value = null

  try {
    const res = await emailConfigAPI.testSMTP()
    testResult.value = {
      success: true,
      message: res.data.message,
      testMode: res.data.testMode
    }
    ElMessage.success(res.data.message)
    await loadConfigStatus()
  } catch (error) {
    testResult.value = {
      success: false,
      error: error.response?.data?.error || 'SMTP 测试失败',
      details: error.response?.data?.details
    }
    ElMessage.error(testResult.value.error)
  } finally {
    testingSMTP.value = false
  }
}

const testIMAP = async () => {
  testingIMAP.value = true
  testResult.value = null

  try {
    const res = await emailConfigAPI.testIMAP()
    testResult.value = {
      success: true,
      message: res.data.message,
      testMode: res.data.testMode,
      mailboxInfo: res.data.mailboxInfo
    }
    ElMessage.success(res.data.message)
    await loadConfigStatus()
  } catch (error) {
    testResult.value = {
      success: false,
      error: error.response?.data?.error || 'IMAP 测试失败',
      details: error.response?.data?.details
    }
    ElMessage.error(testResult.value.error)
  } finally {
    testingIMAP.value = false
  }
}

const sendTestApplication = async () => {
  sendingTestEmail.value = true
  testResult.value = null

  try {
    const res = await emailConfigAPI.sendTestApplication()
    testResult.value = {
      success: true,
      message: res.data.message,
      testMode: res.data.testMode,
      note: res.data.note
    }
    ElMessage.success(res.data.message)
    await loadConfigStatus()
  } catch (error) {
    testResult.value = {
      success: false,
      error: error.response?.data?.error || '发送测试求职邮件失败'
    }
    ElMessage.error(testResult.value.error)
  } finally {
    sendingTestEmail.value = false
  }
}
</script>
