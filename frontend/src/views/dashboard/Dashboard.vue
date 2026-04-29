<template>
  <div>
    <h2 style="margin-bottom: 20px;">仪表盘</h2>
    
    <el-row :gutter="20">
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon size="24" color="#409EFF"><Briefcase /></el-icon>
              <span style="margin-left: 10px;">总岗位数</span>
            </div>
          </template>
          <div style="font-size: 32px; font-weight: bold; text-align: center; color: #409EFF;">
            {{ stats.totalJobs }}
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon size="24" color="#67C23A"><Document /></el-icon>
              <span style="margin-left: 10px;">总投递数</span>
            </div>
          </template>
          <div style="font-size: 32px; font-weight: bold; text-align: center; color: #67C23A;">
            {{ stats.totalApplications }}
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon size="24" color="#E6A23C"><Message /></el-icon>
              <span style="margin-left: 10px;">已回复</span>
            </div>
          </template>
          <div style="font-size: 32px; font-weight: bold; text-align: center; color: #E6A23C;">
            {{ stats.repliedCount }}
          </div>
        </el-card>
      </el-col>
      
      <el-col :span="6">
        <el-card shadow="hover">
          <template #header>
            <div style="display: flex; align-items: center;">
              <el-icon size="24" color="#F56C6C"><CircleCheck /></el-icon>
              <span style="margin-left: 10px;">今日投递</span>
            </div>
          </template>
          <div style="font-size: 32px; font-weight: bold; text-align: center; color: #F56C6C;">
            {{ stats.todayApplications }}
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>投递状态分布</span>
          </template>
          <div ref="statusChart" style="width: 100%; height: 300px;"></div>
        </el-card>
      </el-col>
      
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>匹配度分布</span>
          </template>
          <div ref="matchChart" style="width: 100%; height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div style="display: flex; justify-content: space-between;">
              <span>最近投递记录</span>
              <el-button type="primary" size="small" @click="$router.push('/applications')">
                查看全部
              </el-button>
            </div>
          </template>
          <el-table :data="recentApplications" style="width: 100%">
            <el-table-column prop="companyName" label="公司" width="180" />
            <el-table-column prop="jobTitle" label="岗位" width="180" />
            <el-table-column prop="platform" label="平台" width="120" />
            <el-table-column prop="matchScore" label="匹配度" width="100">
              <template #default="scope">
                <el-tag :type="getMatchScoreType(scope.row.matchScore)">
                  {{ scope.row.matchScore }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="status" label="状态" width="100">
              <template #default="scope">
                <el-tag :type="getStatusType(scope.row.status)">
                  {{ getStatusText(scope.row.status) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="appliedAt" label="投递时间" />
            <el-table-column label="操作" width="150">
              <template #default="scope">
                <el-button size="small" @click="viewJob(scope.row.jobId)">查看</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" style="margin-top: 20px;">
      <el-col :span="24">
        <el-card>
          <template #header>
            <div style="display: flex; justify-content: space-between;">
              <span>高匹配度岗位推荐</span>
              <el-button type="primary" size="small" @click="$router.push('/jobs')">
                查看全部岗位
              </el-button>
            </div>
          </template>
          <el-table :data="recommendedJobs" style="width: 100%">
            <el-table-column prop="companyName" label="公司" width="180" />
            <el-table-column prop="jobTitle" label="岗位" width="180" />
            <el-table-column prop="platform" label="平台" width="120" />
            <el-table-column prop="city" label="城市" width="100" />
            <el-table-column prop="salary" label="薪资" width="120" />
            <el-table-column prop="matchScore" label="匹配度" width="100">
              <template #default="scope">
                <el-tag type="success">{{ scope.row.matchScore }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200">
              <template #default="scope">
                <el-button size="small" type="primary" @click="viewJobDetail(scope.row.id)">
                  查看详情
                </el-button>
                <el-button size="small" type="success" @click="applyToJob(scope.row.id)">
                  投递
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import { jobAPI, applicationAPI } from '@/api'

const router = useRouter()
const stats = ref({
  totalJobs: 0,
  totalApplications: 0,
  repliedCount: 0,
  todayApplications: 0
})

const recentApplications = ref([])
const recommendedJobs = ref([])
const statusChart = ref(null)
const matchChart = ref(null)

onMounted(async () => {
  await loadStats()
  await loadRecentApplications()
  await loadRecommendedJobs()
  initCharts()
})

const loadStats = async () => {
  try {
    const [appStats, jobsRes] = await Promise.all([
      applicationAPI.getStats(),
      jobAPI.getAll({ status: 'active' })
    ])
    
    stats.value = {
      totalJobs: jobsRes.data.length,
      totalApplications: appStats.data.total,
      repliedCount: appStats.data.replied,
      todayApplications: appStats.data.todayCount
    }
  } catch (error) {
    console.error('Failed to load stats:', error)
  }
}

const loadRecentApplications = async () => {
  try {
    const res = await applicationAPI.getAll()
    recentApplications.value = res.data.slice(0, 5).map(app => ({
      ...app.job,
      jobId: app.jobId,
      status: app.status,
      appliedAt: new Date(app.appliedAt).toLocaleString('zh-CN'),
      matchScore: app.matchScore
    }))
  } catch (error) {
    console.error('Failed to load recent applications:', error)
  }
}

const loadRecommendedJobs = async () => {
  try {
    const res = await jobAPI.getAll({ status: 'active' })
    recommendedJobs.value = res.data
      .filter(job => job.matchScore >= 70)
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 5)
  } catch (error) {
    console.error('Failed to load recommended jobs:', error)
  }
}

const initCharts = () => {
  if (statusChart.value) {
    const statusChartInstance = echarts.init(statusChart.value)
    statusChartInstance.setOption({
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [{
        type: 'pie',
        radius: '60%',
        data: [
          { value: stats.value.totalApplications - stats.value.repliedCount, name: '待回复' },
          { value: stats.value.repliedCount, name: '已回复' }
        ]
      }]
    })
  }

  if (matchChart.value) {
    const matchChartInstance = echarts.init(matchChart.value)
    matchChartInstance.setOption({
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: ['0-30', '30-50', '50-70', '70-90', '90-100']
      },
      yAxis: { type: 'value' },
      series: [{
        type: 'bar',
        data: [
          Math.floor(Math.random() * 10),
          Math.floor(Math.random() * 15),
          Math.floor(Math.random() * 20),
          Math.floor(Math.random() * 15),
          Math.floor(Math.random() * 10)
        ]
      }]
    })
  }
}

const getMatchScoreType = (score) => {
  if (score >= 80) return 'success'
  if (score >= 60) return 'warning'
  return 'info'
}

const getStatusType = (status) => {
  const types = {
    pending: 'warning',
    sent: 'primary',
    replied: 'success',
    failed: 'danger'
  }
  return types[status] || 'info'
}

const getStatusText = (status) => {
  const texts = {
    pending: '待处理',
    sent: '已发送',
    replied: '已回复',
    failed: '失败'
  }
  return texts[status] || status
}

const viewJob = (jobId) => {
  router.push(`/jobs/${jobId}`)
}

const viewJobDetail = (jobId) => {
  router.push(`/jobs/${jobId}`)
}

const applyToJob = async (jobId) => {
  try {
    await applicationAPI.create({ jobId })
    ElMessage.success('投递成功')
    await loadStats()
    await loadRecentApplications()
  } catch (error) {
    ElMessage.error(error.response?.data?.error || '投递失败')
  }
}
</script>

<style scoped>
.el-card {
  margin-bottom: 0;
}
</style>
