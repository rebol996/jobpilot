<template>
  <div>
    <h2 style="margin-bottom: 20px;">投递记录</h2>

    <el-card>
      <el-form :inline="true" :model="filters">
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 150px;">
            <el-option label="待处理" value="pending" />
            <el-option label="已发送" value="sent" />
            <el-option label="已回复" value="replied" />
            <el-option label="失败" value="failed" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否回复">
          <el-select v-model="filters.hasReply" placeholder="全部" clearable style="width: 120px;">
            <el-option label="是" value="true" />
            <el-option label="否" value="false" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadApplications">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="applications" style="width: 100%" v-loading="loading">
        <el-table-column prop="companyName" label="公司" width="180">
          <template #default="scope">
            {{ scope.row.job?.companyName }}
          </template>
        </el-table-column>
        <el-table-column prop="jobTitle" label="岗位" width="180">
          <template #default="scope">
            {{ scope.row.job?.jobTitle }}
          </template>
        </el-table-column>
        <el-table-column prop="platform" label="平台" width="120">
          <template #default="scope">
            {{ getPlatformName(scope.row.job?.platform) }}
          </template>
        </el-table-column>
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
        <el-table-column prop="hasReply" label="是否回复" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.hasReply ? 'success' : 'info'">
              {{ scope.row.hasReply ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="failureReason" label="失败原因" />
        <el-table-column prop="replySummary" label="回复摘要" />
        <el-table-column prop="appliedAt" label="投递时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.appliedAt) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="scope">
            <el-button size="small" @click="viewJob(scope.row.jobId)">查看岗位</el-button>
            <el-button size="small" type="primary" @click="updateApplication(scope.row)">
              编辑
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        style="margin-top: 20px; text-align: right;"
        v-model:current-page="pagination.page"
        v-model:page-size="pagination.pageSize"
        :page-sizes="[10, 20, 50, 100]"
        :total="pagination.total"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="loadApplications"
        @current-change="loadApplications"
      />
    </el-card>

    <el-dialog v-model="dialogVisible" title="编辑投递记录" width="500px">
      <el-form :model="currentApp" label-width="100px">
        <el-form-item label="状态">
          <el-select v-model="currentApp.status" style="width: 100%;">
            <el-option label="待处理" value="pending" />
            <el-option label="已发送" value="sent" />
            <el-option label="已回复" value="replied" />
            <el-option label="失败" value="failed" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否回复">
          <el-switch v-model="currentApp.hasReply" />
        </el-form-item>
        <el-form-item label="失败原因" v-if="currentApp.status === 'failed'">
          <el-input v-model="currentApp.failureReason" type="textarea" :rows="3" />
        </el-form-item>
        <el-form-item label="回复摘要" v-if="currentApp.hasReply">
          <el-input v-model="currentApp.replySummary" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveApplication">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { applicationAPI } from '@/api'

const router = useRouter()
const loading = ref(false)
const applications = ref([])
const dialogVisible = ref(false)
const currentApp = ref({})

const filters = ref({
  status: '',
  hasReply: ''
})

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

onMounted(() => {
  loadApplications()
})

const loadApplications = async () => {
  loading.value = true
  try {
    const res = await applicationAPI.getAll({
      ...filters.value,
      hasReply: filters.value.hasReply || undefined
    })
    applications.value = res.data
    pagination.value.total = res.data.length
  } catch (error) {
    ElMessage.error('加载投递记录失败')
  } finally {
    loading.value = false
  }
}

const resetFilters = () => {
  filters.value = {
    status: '',
    hasReply: ''
  }
  loadApplications()
}

const getPlatformName = (platform) => {
  if (!platform) return ''
  const platforms = {
    boss: 'BOSS直聘',
    lagou: '拉勾网',
    zhilian: '智联招聘',
    '51job': '前程无忧',
    liepin: '猎聘网'
  }
  return platforms[platform] || platform
}

const formatDate = (date) => {
  return new Date(date).toLocaleString('zh-CN')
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

const updateApplication = (app) => {
  currentApp.value = { ...app }
  dialogVisible.value = true
}

const saveApplication = async () => {
  try {
    await applicationAPI.update(currentApp.value.id, {
      status: currentApp.value.status,
      hasReply: currentApp.value.hasReply,
      failureReason: currentApp.value.failureReason,
      replySummary: currentApp.value.replySummary
    })
    ElMessage.success('保存成功')
    dialogVisible.value = false
    loadApplications()
  } catch (error) {
    ElMessage.error('保存失败')
  }
}
</script>
