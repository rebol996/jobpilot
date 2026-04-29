<template>
  <div>
    <h2 style="margin-bottom: 20px;">自动投递规则设置</h2>

    <el-row :gutter="20">
      <el-col :span="16">
        <el-card>
          <template #header>
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <span>规则配置</span>
              <el-switch v-model="ruleForm.autoApplyEnabled" @change="saveRule" />
            </div>
          </template>

          <el-form :model="ruleForm" label-width="180px">
            <el-divider content-position="left">投递限制</el-divider>

            <el-form-item label="每日最大投递数量">
              <el-input-number v-model="ruleForm.dailyMaxApply" :min="1" :max="100" @change="saveRule" />
              <span style="margin-left: 10px; color: #999;">封</span>
            </el-form-item>

            <el-form-item label="单个平台每日最大投递">
              <el-input-number v-model="ruleForm.platformMaxApply" :min="1" :max="50" @change="saveRule" />
              <span style="margin-left: 10px; color: #999;">封</span>
            </el-form-item>

            <el-form-item label="最低匹配度要求">
              <el-input-number v-model="ruleForm.minMatchScore" :min="0" :max="100" @change="saveRule" />
              <span style="margin-left: 10px; color: #999;">分</span>
            </el-form-item>

            <el-divider content-position="left">城市和关键词限制</el-divider>

            <el-form-item label="允许投递城市">
              <el-input
                v-model="ruleForm.allowCities"
                type="textarea"
                :rows="3"
                placeholder="多个城市用逗号分隔，如：北京,上海,广州,深圳,杭州,远程"
                @blur="saveRule"
              />
              <div style="color: #999; margin-top: 5px; font-size: 12px;">
                留空表示允许所有城市
              </div>
            </el-form-item>

            <el-form-item label="允许岗位关键词">
              <el-input
                v-model="ruleForm.allowKeywords"
                type="textarea"
                :rows="3"
                placeholder="多个关键词用逗号分隔，如：前端,Vue,JavaScript,测试,Web"
                @blur="saveRule"
              />
              <div style="color: #999; margin-top: 5px; font-size: 12px;">
                岗位标题或JD包含这些关键词会加分。留空表示不限制。
              </div>
            </el-form-item>

            <el-form-item label="屏蔽岗位关键词">
              <el-input
                v-model="ruleForm.blockKeywords"
                type="textarea"
                :rows="3"
                placeholder="多个关键词用逗号分隔，如：销售,电销,客服,运营,主播,培训"
                @blur="saveRule"
              />
              <div style="color: #F56C6C; margin-top: 5px; font-size: 12px;">
                岗位标题或JD包含这些关键词会扣分或直接拒绝
              </div>
            </el-form-item>

            <el-form-item label="屏蔽公司关键词">
              <el-input
                v-model="ruleForm.blockCompanies"
                type="textarea"
                :rows="3"
                placeholder="多个关键词用逗号分隔，如：培训,外包,人力,咨询"
                @blur="saveRule"
              />
              <div style="color: #F56C6C; margin-top: 5px; font-size: 12px;">
                公司名称包含这些关键词会扣分或直接拒绝
              </div>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>

      <el-col :span="8">
        <el-card>
          <template #header>
            <span>规则说明</span>
          </template>
          <el-collapse>
            <el-collapse-item title="投递限制" name="1">
              <ul style="padding-left: 20px; line-height: 2;">
                <li><strong>每日最大投递</strong>：每天最多投递的岗位数量</li>
                <li><strong>单平台最大投递</strong>：每个招聘平台每天最多投递数量</li>
                <li><strong>最低匹配度</strong>：只有匹配度达到此分数的岗位才会被投递</li>
              </ul>
            </el-collapse-item>
            <el-collapse-item title="城市限制" name="2">
              <p style="line-height: 1.8; color: #666;">
                设置后，只有在列表中的城市才会被投递。留空表示不限制所有城市。
              </p>
            </el-collapse-item>
            <el-collapse-item title="关键词规则" name="3">
              <ul style="padding-left: 20px; line-height: 2;">
                <li><strong>允许关键词</strong>：命中的关键词会加分</li>
                <li><strong>屏蔽关键词</strong>：命中的关键词会扣分或拒绝</li>
                <li><strong>屏蔽公司</strong>：公司名命中会扣分或拒绝</li>
              </ul>
            </el-collapse-item>
          </el-collapse>
        </el-card>

        <el-card style="margin-top: 20px;">
          <template #header>
            <span>匹配度计算规则</span>
          </template>
          <el-collapse>
            <el-collapse-item title="加分规则" name="bonus">
              <ul style="padding-left: 20px; line-height: 2; font-size: 13px;">
                <li>岗位标题包含允许关键词：每命中一个 +10，最多 +30</li>
                <li>JD包含允许关键词：每命中一个 +5，最多 +30</li>
                <li>城市在允许列表中：+15</li>
                <li>技术关键词（Vue、JavaScript等）：每命中一个 +5，最多 +20</li>
                <li>方向关键词（前端、测试等）：每命中一个 +10，最多 +20</li>
              </ul>
            </el-collapse-item>
            <el-collapse-item title="扣分规则" name="penalty">
              <ul style="padding-left: 20px; line-height: 2; font-size: 13px;">
                <li>岗位标题或JD包含屏蔽关键词：每命中一个 -30</li>
                <li>公司名称包含屏蔽公司关键词：每命中一个 -40</li>
                <li>JD内容太短（少于50字）：-20</li>
              </ul>
            </el-collapse-item>
          </el-collapse>
        </el-card>

        <el-card style="margin-top: 20px;">
          <template #header>
            <span>安全限制说明</span>
          </template>
          <el-alert
            title="系统安全限制"
            type="warning"
            :closable="false"
            description="系统已启用安全限制，确保求职行为合规、安全。"
          >
          </el-alert>
          <ul style="margin-top: 15px; padding-left: 20px; line-height: 2; color: #666;">
            <li>每日投递数量上限保护</li>
            <li>所有投递都有记录</li>
            <li>遇到异常自动暂停</li>
            <li>不伪造简历信息</li>
            <li>遵守平台规则</li>
          </ul>
        </el-card>

        <el-card style="margin-top: 20px;">
          <template #header>
            <span>当前状态</span>
          </template>
          <el-descriptions :column="1" border>
            <el-descriptions-item label="自动投递">
              <el-tag :type="ruleForm.autoApplyEnabled ? 'success' : 'info'">
                {{ ruleForm.autoApplyEnabled ? '已开启' : '已关闭' }}
              </el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="今日已投递">
              {{ todayCount }} / {{ ruleForm.dailyMaxApply }}
            </el-descriptions-item>
            <el-descriptions-item label="最低匹配度">
              {{ ruleForm.minMatchScore }} 分
            </el-descriptions-item>
            <el-descriptions-item label="规则更新时间">
              {{ formatDate(ruleForm.updatedAt) }}
            </el-descriptions-item>
          </el-descriptions>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { ruleAPI, applicationAPI } from '@/api'

const ruleForm = ref({
  autoApplyEnabled: false,
  dailyMaxApply: 10,
  platformMaxApply: 5,
  minMatchScore: 75,
  allowCities: '',
  allowKeywords: '',
  blockKeywords: '',
  blockCompanies: '',
  updatedAt: null
})

const todayCount = ref(0)

onMounted(() => {
  loadRule()
  loadTodayCount()
})

const loadRule = async () => {
  try {
    const res = await ruleAPI.get()
    ruleForm.value = res.data
  } catch (error) {
    console.error('Failed to load rule:', error)
  }
}

const loadTodayCount = async () => {
  try {
    const res = await applicationAPI.getStats()
    todayCount.value = res.data.todayCount
  } catch (error) {
    console.error('Failed to load today count:', error)
  }
}

const saveRule = async () => {
  try {
    await ruleAPI.update({
      autoApplyEnabled: ruleForm.value.autoApplyEnabled,
      dailyMaxApply: ruleForm.value.dailyMaxApply,
      platformMaxApply: ruleForm.value.platformMaxApply,
      minMatchScore: ruleForm.value.minMatchScore,
      allowCities: ruleForm.value.allowCities,
      allowKeywords: ruleForm.value.allowKeywords,
      blockKeywords: ruleForm.value.blockKeywords,
      blockCompanies: ruleForm.value.blockCompanies
    })
    ElMessage.success('规则保存成功')
  } catch (error) {
    ElMessage.error('规则保存失败')
  }
}

const formatDate = (date) => {
  if (!date) return '未知'
  return new Date(date).toLocaleString('zh-CN')
}
</script>
