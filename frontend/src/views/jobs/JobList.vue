<template>
  <div>
    <div style="display: flex; justify-content: space-between; margin-bottom: 20px;">
      <h2>岗位列表</h2>
      <div>
        <el-dropdown @command="handleAnalyzeCommand" style="margin-right: 10px;">
          <el-button type="warning" :loading="analyzingAll">
            <el-icon><Search /></el-icon>
            批量分析
            <el-icon style="margin-left: 5px;"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="new">
                <el-icon><DocumentAdd /></el-icon>
                仅分析待分析岗位
              </el-dropdown-item>
              <el-dropdown-item command="all">
                <el-icon><Refresh /></el-icon>
                使用新规则重新分析所有岗位
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button type="primary" @click="$router.push('/jobs/add')">
          <el-icon><Plus /></el-icon>
          添加岗位
        </el-button>
      </div>
    </div>

    <el-card>
      <el-form :inline="true" :model="filters">
        <el-form-item label="状态">
          <el-select v-model="filters.status" placeholder="全部状态" clearable style="width: 150px;">
            <el-option label="待分析" value="待分析" />
            <el-option label="符合要求" value="符合要求" />
            <el-option label="不符合要求" value="不符合要求" />
            <el-option label="待投递" value="待投递" />
            <el-option label="已投递" value="已投递" />
          </el-select>
        </el-form-item>
        <el-form-item label="平台">
          <el-select v-model="filters.platform" placeholder="全部平台" clearable style="width: 150px;">
            <el-option label="BOSS直聘" value="boss" />
            <el-option label="拉勾网" value="lagou" />
            <el-option label="智联招聘" value="zhilian" />
            <el-option label="前程无忧" value="51job" />
            <el-option label="猎聘网" value="liepin" />
          </el-select>
        </el-form-item>
        <el-form-item label="城市">
          <el-input v-model="filters.city" placeholder="城市名称" clearable style="width: 120px;" />
        </el-form-item>
        <el-form-item label="最低匹配度">
          <el-input-number v-model="filters.minScore" :min="0" :max="100" style="width: 120px;" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadJobs">搜索</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>

      <el-table :data="jobs" style="width: 100%" v-loading="loading">
        <el-table-column prop="companyName" label="公司名称" width="150" />
        <el-table-column prop="jobTitle" label="岗位名称" width="150" />
        <el-table-column prop="platform" label="平台" width="100">
          <template #default="scope">
            {{ getPlatformName(scope.row.platform) }}
          </template>
        </el-table-column>
        <el-table-column prop="city" label="城市" width="80" />
        <el-table-column prop="matchScore" label="匹配度" width="80">
          <template #default="scope">
            <el-tag :type="getMatchScoreType(scope.row.matchScore)">
              {{ scope.row.matchScore }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="canApply" label="可投递" width="80">
          <template #default="scope">
            <el-tag :type="scope.row.canApply ? 'success' : 'danger'">
              {{ scope.row.canApply ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="scope">
            <el-tag :type="getStatusType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="rejectReasons" label="拒绝原因" min-width="200" show-overflow-tooltip />
        <el-table-column label="操作" width="300" fixed="right">
          <template #default="scope">
            <el-button size="small" @click="analyzeJob(scope.row.id)" :loading="analyzingId === scope.row.id">
              分析
            </el-button>
            <el-button size="small" type="info" @click="previewJob(scope.row.id)" :loading="previewingId === scope.row.id">
              预览
            </el-button>
            <el-button size="small" @click="viewJob(scope.row.id)">查看</el-button>
            <el-button size="small" type="danger" @click="deleteJob(scope.row.id)">删除</el-button>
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
        @size-change="loadJobs"
        @current-change="loadJobs"
      />
    </el-card>

    <el-dialog v-model="previewDialogVisible" title="投递预览" width="700px">
      <el-alert
        v-if="previewResult"
        :title="previewResult.canApply ? '✓ 该岗位符合投递条件' : '✗ 该岗位不符合投递条件'"
        :type="previewResult.canApply ? 'success' : 'warning'"
        :closable="false"
        style="margin-bottom: 20px;"
      />

      <el-descriptions v-if="previewResult" :column="1" border>
        <el-descriptions-item label="匹配度">
          <el-tag :type="getMatchScoreType(previewResult.matchScore)">
            {{ previewResult.matchScore }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="分析状态">
          <el-tag>{{ previewResult.status }}</el-tag>
        </el-descriptions-item>
      </el-descriptions>

      <el-divider>通过原因</el-divider>
      <div v-if="previewResult && previewResult.passReasons">
        <el-tag
          v-for="(reason, index) in previewResult.passReasons.split('; ')"
          :key="'pass-' + index"
          type="success"
          style="margin: 5px;"
        >
          {{ reason }}
        </el-tag>
      </div>
      <el-empty v-else description="无通过原因" />

      <el-divider>拒绝原因</el-divider>
      <div v-if="previewResult && previewResult.rejectReasons">
        <el-tag
          v-for="(reason, index) in previewResult.rejectReasons.split('; ')"
          :key="'reject-' + index"
          type="danger"
          style="margin: 5px;"
        >
          {{ reason }}
        </el-tag>
      </div>
      <el-empty v-else description="无拒绝原因" />

      <el-divider>分析详情</el-divider>
      <div v-if="previewResult && previewResult.analysis">
        <el-descriptions :column="1" size="small">
          <el-descriptions-item label="加分项">
            <div v-if="previewResult.analysis.bonusPoints && previewResult.analysis.bonusPoints.length > 0">
              <div v-for="(point, index) in previewResult.analysis.bonusPoints" :key="'bonus-' + index" style="color: #67C23A;">
                {{ point }}
              </div>
            </div>
            <span v-else style="color: #999;">无</span>
          </el-descriptions-item>
          <el-descriptions-item label="扣分项">
            <div v-if="previewResult.analysis.penaltyPoints && previewResult.analysis.penaltyPoints.length > 0">
              <div v-for="(point, index) in previewResult.analysis.penaltyPoints" :key="'penalty-' + index" style="color: #F56C6C;">
                {{ point }}
              </div>
            </div>
            <span v-else style="color: #999;">无</span>
          </el-descriptions-item>
        </el-descriptions>
      </div>

      <template #footer>
        <el-button @click="previewDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { jobAPI, applyAPI } from '@/api'

const router = useRouter()
const loading = ref(false)
const jobs = ref([])
const analyzingAll = ref(false)
const analyzingId = ref(null)
const previewingId = ref(null)
const previewDialogVisible = ref(false)
const previewResult = ref(null)

const filters = ref({
  status: '',
  platform: '',
  city: '',
  minScore: 0
})

const pagination = ref({
  page: 1,
  pageSize: 10,
  total: 0
})

onMounted(() => {
  loadJobs()
})

const loadJobs = async () => {
  loading.value = true
  try {
    const res = await jobAPI.getAll({
      ...filters.value,
      minScore: filters.value.minScore || undefined
    })
    jobs.value = res.data
    pagination.value.total = res.data.length
  } catch (error) {
    ElMessage.error('加载岗位列表失败')
  } finally {
    loading.value = false
  }
}

const resetFilters = () => {
  filters.value = {
    status: '',
    platform: '',
    city: '',
    minScore: 0
  }
  loadJobs()
}

const getPlatformName = (platform) => {
  const platforms = {
    boss: 'BOSS直聘',
    lagou: '拉勾网',
    zhilian: '智联招聘',
    '51job': '前程无忧',
    liepin: '猎聘网'
  }
  return platforms[platform] || platform
}

const getMatchScoreType = (score) => {
  if (score >= 80) return 'success'
  if (score >= 60) return 'warning'
  return 'info'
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

const analyzeJob = async (jobId) => {
  analyzingId.value = jobId
  try {
    const res = await jobAPI.analyze(jobId)
    if (res.data.success) {
      ElMessage.success('岗位分析完成')
      loadJobs()
    }
  } catch (error) {
    ElMessage.error('分析失败')
  } finally {
    analyzingId.value = null
  }
}

const analyzeAllJobs = async (reanalyze = false) => {
  analyzingAll.value = true
  try {
    const res = await jobAPI.analyzeAll(reanalyze)
    if (res.data.success) {
      ElMessage.success(`批量分析完成，共分析了 ${res.data.totalAnalyzed} 个岗位`)
      loadJobs()
    }
  } catch (error) {
    ElMessage.error('批量分析失败')
  } finally {
    analyzingAll.value = false
  }
}

const handleAnalyzeCommand = (command) => {
  if (command === 'new') {
    analyzeAllJobs(false)
  } else if (command === 'all') {
    analyzeAllJobs(true)
  }
}

const previewJob = async (jobId) => {
  previewingId.value = jobId
  try {
    const res = await applyAPI.preview(jobId)
    if (res.data.success) {
      previewResult.value = res.data
      previewDialogVisible.value = true
    }
  } catch (error) {
    ElMessage.error('预览失败')
  } finally {
    previewingId.value = null
  }
}

const viewJob = (id) => {
  router.push(`/jobs/${id}`)
}

const deleteJob = async (id) => {
  try {
    await ElMessageBox.confirm('确定要删除这个岗位吗？', '提示', {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await jobAPI.delete(id)
    ElMessage.success('删除成功')
    loadJobs()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('删除失败')
    }
  }
}
</script>
