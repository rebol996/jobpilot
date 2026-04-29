<template>
  <div>
    <el-button @click="$router.push('/jobs')" style="margin-bottom: 20px;">
      <el-icon><ArrowLeft /></el-icon>
      返回列表
    </el-button>

    <div v-if="job">
      <el-row :gutter="20">
        <el-col :span="16">
          <el-card>
            <template #header>
              <div style="display: flex; justify-content: space-between; align-items: center;">
                <div>
                  <h2>{{ job.jobTitle }}</h2>
                  <div style="margin-top: 10px;">
                    <el-tag type="success">{{ job.companyName }}</el-tag>
                    <el-tag>{{ getPlatformName(job.platform) }}</el-tag>
                    <el-tag type="info">{{ job.city }}</el-tag>
                    <el-tag type="warning">{{ job.salary }}</el-tag>
                  </div>
                </div>
                <div style="text-align: right;">
                  <div style="font-size: 36px; font-weight: bold; color: #409EFF;">
                    {{ job.matchScore }}
                  </div>
                  <div style="color: #999;">匹配度</div>
                </div>
              </div>
            </template>

            <el-descriptions :column="2" border>
              <el-descriptions-item label="公司名称">{{ job.companyName }}</el-descriptions-item>
              <el-descriptions-item label="岗位名称">{{ job.jobTitle }}</el-descriptions-item>
              <el-descriptions-item label="平台">{{ getPlatformName(job.platform) }}</el-descriptions-item>
              <el-descriptions-item label="城市">{{ job.city }}</el-descriptions-item>
              <el-descriptions-item label="薪资">{{ job.salary }}</el-descriptions-item>
              <el-descriptions-item label="状态">
                <el-tag :type="getStatusType(job.status)">{{ job.status }}</el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="HR邮箱">{{ job.hrEmail || '未填写' }}</el-descriptions-item>
              <el-descriptions-item label="创建时间">{{ formatDate(job.createdAt) }}</el-descriptions-item>
            </el-descriptions>

            <el-divider>岗位链接</el-divider>
            <div>
              <a :href="job.jobUrl" target="_blank" style="color: #409EFF;">
                {{ job.jobUrl || '未提供' }}
              </a>
            </div>

            <el-divider>岗位描述（JD）</el-divider>
            <div style="white-space: pre-wrap; line-height: 1.8;">
              {{ job.jdText || '暂无描述' }}
            </div>
          </el-card>

          <el-card style="margin-top: 20px;" v-if="job.analyzeResult">
            <template #header>
              <span>分析结果详情</span>
            </template>
            <el-descriptions :column="2" border>
              <el-descriptions-item label="是否可投递">
                <el-tag :type="job.canApply ? 'success' : 'danger'" size="large">
                  {{ job.canApply ? '✓ 是' : '✗ 否' }}
                </el-tag>
              </el-descriptions-item>
              <el-descriptions-item label="分析状态">
                <el-tag :type="getStatusType(job.status)">{{ job.status }}</el-tag>
              </el-descriptions-item>
            </el-descriptions>

            <el-divider>通过原因</el-divider>
            <div v-if="job.passReasons">
              <el-tag
                v-for="(reason, index) in job.passReasons.split('; ')"
                :key="'pass-' + index"
                type="success"
                style="margin: 5px;"
              >
                {{ reason }}
              </el-tag>
            </div>
            <el-empty v-else description="无通过原因" />

            <el-divider>拒绝原因</el-divider>
            <div v-if="job.rejectReasons">
              <el-tag
                v-for="(reason, index) in job.rejectReasons.split('; ')"
                :key="'reject-' + index"
                type="danger"
                style="margin: 5px;"
              >
                {{ reason }}
              </el-tag>
            </div>
            <el-empty v-else description="无拒绝原因" />

            <template v-if="analyzeDetails">
              <el-divider>加分项</el-divider>
              <div v-if="analyzeDetails.bonusPoints && analyzeDetails.bonusPoints.length > 0">
                <div
                  v-for="(point, index) in analyzeDetails.bonusPoints"
                  :key="'bonus-' + index"
                  style="color: #67C23A; margin: 5px 0;"
                >
                  {{ point }}
                </div>
              </div>
              <el-empty v-else description="无加分项" />

              <el-divider>扣分项</el-divider>
              <div v-if="analyzeDetails.penaltyPoints && analyzeDetails.penaltyPoints.length > 0">
                <div
                  v-for="(point, index) in analyzeDetails.penaltyPoints"
                  :key="'penalty-' + index"
                  style="color: #F56C6C; margin: 5px 0;"
                >
                  {{ point }}
                </div>
              </div>
              <el-empty v-else description="无扣分项" />

              <el-divider>命中关键词</el-divider>
              <el-descriptions :column="2" size="small">
                <el-descriptions-item label="标题匹配">
                  {{ analyzeDetails.details?.matchedTitleKeywords?.join(', ') || '无' }}
                </el-descriptions-item>
                <el-descriptions-item label="JD匹配">
                  {{ analyzeDetails.details?.matchedJdKeywords?.join(', ') || '无' }}
                </el-descriptions-item>
                <el-descriptions-item label="技术关键词">
                  {{ analyzeDetails.details?.matchedTechnicalKeywords?.join(', ') || '无' }}
                </el-descriptions-item>
                <el-descriptions-item label="方向关键词">
                  {{ analyzeDetails.details?.matchedDirectionKeywords?.join(', ') || '无' }}
                </el-descriptions-item>
              </el-descriptions>
            </template>
          </el-card>

          <el-card style="margin-top: 20px;">
            <template #header>
              <span>投递记录</span>
            </template>
            <el-table :data="applications" style="width: 100%">
              <el-table-column prop="appliedAt" label="投递时间" width="180">
                <template #default="scope">
                  {{ formatDate(scope.row.appliedAt) }}
                </template>
              </el-table-column>
              <el-table-column prop="status" label="状态" width="100">
                <template #default="scope">
                  <el-tag :type="getApplicationStatusType(scope.row.status)">
                    {{ scope.row.status }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="matchScore" label="匹配度" width="100">
                <template #default="scope">
                  {{ scope.row.matchScore }}
                </template>
              </el-table-column>
              <el-table-column prop="hasReply" label="是否回复" width="100">
                <template #default="scope">
                  <el-tag :type="scope.row.hasReply ? 'success' : 'info'">
                    {{ scope.row.hasReply ? '是' : '否' }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="failureReason" label="失败原因" />
              <el-table-column prop="replySummary" label="回复摘要" />
            </el-table>
            <el-empty v-if="applications.length === 0" description="暂无投递记录" />
          </el-card>
        </el-col>

        <el-col :span="8">
          <el-card>
            <template #header>
              <span>操作</span>
            </template>
            <el-space direction="vertical" style="width: 100%;">
              <el-button type="primary" style="width: 100%;" @click="analyzeJob" :loading="analyzing">
                <el-icon><Search /></el-icon>
                分析此岗位
              </el-button>
              <el-button type="warning" style="width: 100%;" @click="previewJob" :loading="previewing">
                <el-icon><View /></el-icon>
                投递预览
              </el-button>
              <el-button type="success" style="width: 100%;" @click="applyToJob"
                        :disabled="!job.canApply || job.status === '已投递'" :loading="applying">
                <el-icon><Position /></el-icon>
                投递此岗位
              </el-button>
            </el-space>

            <el-alert
              v-if="configStatus.emailTestMode === false && configStatus.realApplicationSendEnabled === false"
              title="真实投递已禁用"
              type="warning"
              description="当前禁止真实投递，点击按钮将提示错误"
              style="margin-top: 20px;"
              :closable="false"
            />
          </el-card>

          <el-card style="margin-top: 20px;" v-if="previewResult">
            <template #header>
              <span>预览结果</span>
            </template>
            <el-result
              :icon="previewResult.canApply ? 'success' : 'warning'"
              :title="previewResult.canApply ? '可以投递' : '无法投递'"
            >
              <template #sub-title>
                <div style="margin-top: 10px;">
                  <el-tag :type="getMatchScoreType(previewResult.matchScore)" size="large">
                    匹配度: {{ previewResult.matchScore }}
                  </el-tag>
                </div>
              </template>
            </el-result>

            <el-divider>通过原因</el-divider>
            <div v-if="previewResult.passReasons">
              <el-tag
                v-for="(reason, index) in previewResult.passReasons.split('; ')"
                :key="'preview-pass-' + index"
                type="success"
                style="margin: 5px;"
              >
                {{ reason }}
              </el-tag>
            </div>
            <el-empty v-else description="无" />

            <el-divider>拒绝原因</el-divider>
            <div v-if="previewResult.rejectReasons">
              <el-tag
                v-for="(reason, index) in previewResult.rejectReasons.split('; ')"
                :key="'preview-reject-' + index"
                type="danger"
                style="margin: 5px;"
              >
                {{ reason }}
              </el-tag>
            </div>
            <el-empty v-else description="无" />
          </el-card>

          <el-card style="margin-top: 20px;">
            <template #header>
              <span>快速编辑</span>
            </template>
            <el-form label-width="80px">
              <el-form-item label="状态">
                <el-select v-model="job.status" style="width: 100%;" @change="updateStatus">
                  <el-option label="待分析" value="待分析" />
                  <el-option label="符合要求" value="符合要求" />
                  <el-option label="不符合要求" value="不符合要求" />
                  <el-option label="待投递" value="待投递" />
                  <el-option label="已投递" value="已投递" />
                  <el-option label="投递失败" value="投递失败" />
                  <el-option label="需要人工处理" value="需要人工处理" />
                  <el-option label="已回复" value="已回复" />
                </el-select>
              </el-form-item>
              <el-form-item label="HR邮箱">
                <el-input v-model="job.hrEmail" @blur="updateHrEmail" />
              </el-form-item>
            </el-form>
          </el-card>
        </el-col>
      </el-row>
    </div>

    <el-empty v-else description="加载中..." />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { jobAPI, applyAPI, applicationAPI, emailConfigAPI, applicationEmailAPI } from '@/api'

const route = useRoute()
const router = useRouter()

const job = ref(null)
const applications = ref([])
const analyzing = ref(false)
const previewing = ref(false)
const previewResult = ref(null)
const applying = ref(false)
const analyzeDetails = ref(null)
const configStatus = ref({
  emailTestMode: true,
  realApplicationSendEnabled: false
})

onMounted(() => {
  loadJob()
  loadConfigStatus()
})

const loadConfigStatus = async () => {
  try {
    const res = await emailConfigAPI.getConfigStatus()
    configStatus.value = res.data
  } catch (error) {
    console.error('Failed to load config status:', error)
  }
}

const loadJob = async () => {
  try {
    const res = await jobAPI.getById(route.params.id)
    job.value = res.data
    applications.value = res.data.applications || []

    if (job.value.analyzeResult) {
      try {
        analyzeDetails.value = JSON.parse(job.value.analyzeResult)
      } catch (e) {
        console.error('Failed to parse analyze result:', e)
      }
    }
  } catch (error) {
    ElMessage.error('加载岗位详情失败')
  }
}

const getPlatformName = (platform) => {
  const platforms = {
    boss: 'BOSS直聘',
    lagou: '拉勾网',
    zhilian: '智联招聘',
    '51job': '前程无忧',
    liepin: '猎聘网',
    other: '其他'
  }
  return platforms[platform] || platform
}

const formatDate = (date) => {
  return new Date(date).toLocaleString('zh-CN')
}

const getStatusType = (status) => {
  const types = {
    '待分析': 'info',
    '符合要求': 'success',
    '不符合要求': 'danger',
    '待投递': 'warning',
    '已投递': 'primary',
    '投递失败': 'danger',
    '需要人工处理': 'warning',
    '已回复': 'success'
  }
  return types[status] || 'info'
}

const getApplicationStatusType = (status) => {
  const types = {
    pending: 'warning',
    sent: 'primary',
    replied: 'success',
    failed: 'danger'
  }
  return types[status] || 'info'
}

const getMatchScoreType = (score) => {
  if (score >= 80) return 'success'
  if (score >= 60) return 'warning'
  return 'info'
}

const analyzeJob = async () => {
  analyzing.value = true
  try {
    const res = await jobAPI.analyze(job.value.id)
    if (res.data.success) {
      ElMessage.success('岗位分析完成')
      await loadJob()
    }
  } catch (error) {
    ElMessage.error('分析失败')
  } finally {
    analyzing.value = false
  }
}

const previewJob = async () => {
  previewing.value = true
  try {
    const res = await applyAPI.preview(job.value.id)
    if (res.data.success) {
      previewResult.value = res.data
    }
  } catch (error) {
    ElMessage.error('预览失败')
  } finally {
    previewing.value = false
  }
}

const applyToJob = async () => {
  if (configStatus.value.emailTestMode) {
    ElMessage.warning('测试模式下不能发送真实邮件，请将 EMAIL_TEST_MODE=false')
    return
  }

  if (!configStatus.value.realApplicationSendEnabled) {
    ElMessage.error('真实投递安全开关未开启，请在确认风险后设置 REAL_APPLICATION_SEND_ENABLED=true')
    return
  }

  applying.value = true
  try {
    await applicationEmailAPI.send(job.value.id)
    ElMessage.success('求职邮件发送成功！')
    await loadJob()
  } catch (error) {
    if (error.response?.data?.safetyWarning) {
      ElMessage.error(error.response?.data?.error)
    } else {
      ElMessage.error(error.response?.data?.error || '投递失败')
    }
  } finally {
    applying.value = false
  }
}

const updateStatus = async () => {
  try {
    await jobAPI.update(job.value.id, { status: job.value.status })
    ElMessage.success('状态更新成功')
  } catch (error) {
    ElMessage.error('状态更新失败')
    await loadJob()
  }
}

const updateHrEmail = async () => {
  try {
    await jobAPI.update(job.value.id, { hrEmail: job.value.hrEmail })
    ElMessage.success('HR邮箱更新成功')
  } catch (error) {
    ElMessage.error('HR邮箱更新失败')
    await loadJob()
  }
}
</script>
