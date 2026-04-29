<template>
  <div>
    <h2 style="margin-bottom: 20px;">添加岗位</h2>

    <el-card>
      <el-form :model="jobForm" :rules="rules" ref="formRef" label-width="120px">
        <el-form-item label="公司名称" prop="companyName">
          <el-input v-model="jobForm.companyName" placeholder="请输入公司名称" />
        </el-form-item>

        <el-form-item label="岗位名称" prop="jobTitle">
          <el-input v-model="jobForm.jobTitle" placeholder="请输入岗位名称" />
        </el-form-item>

        <el-form-item label="平台来源" prop="platform">
          <el-select v-model="jobForm.platform" placeholder="请选择平台" style="width: 100%;">
            <el-option label="BOSS直聘" value="boss" />
            <el-option label="拉勾网" value="lagou" />
            <el-option label="智联招聘" value="zhilian" />
            <el-option label="前程无忧" value="51job" />
            <el-option label="猎聘网" value="liepin" />
            <el-option label="其他" value="other" />
          </el-select>
        </el-form-item>

        <el-form-item label="岗位链接" prop="jobUrl">
          <el-input v-model="jobForm.jobUrl" placeholder="请输入岗位链接" />
        </el-form-item>

        <el-form-item label="城市" prop="city">
          <el-input v-model="jobForm.city" placeholder="请输入城市" />
        </el-form-item>

        <el-form-item label="薪资范围" prop="salary">
          <el-input v-model="jobForm.salary" placeholder="如：15k-25k" />
        </el-form-item>

        <el-form-item label="HR邮箱" prop="hrEmail">
          <el-input v-model="jobForm.hrEmail" placeholder="请输入HR邮箱（用于自动投递）" />
        </el-form-item>

        <el-form-item label="岗位描述" prop="description">
          <el-input
            v-model="jobForm.description"
            type="textarea"
            :rows="10"
            placeholder="请输入岗位描述（JD）"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="submitForm" :loading="submitting">保存</el-button>
          <el-button @click="resetForm">重置</el-button>
          <el-button @click="$router.push('/jobs')">返回</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { jobAPI } from '@/api'

const router = useRouter()
const formRef = ref(null)
const submitting = ref(false)

const jobForm = ref({
  companyName: '',
  jobTitle: '',
  platform: '',
  jobUrl: '',
  city: '',
  salary: '',
  hrEmail: '',
  description: ''
})

const rules = {
  companyName: [{ required: true, message: '请输入公司名称', trigger: 'blur' }],
  jobTitle: [{ required: true, message: '请输入岗位名称', trigger: 'blur' }],
  platform: [{ required: true, message: '请选择平台', trigger: 'change' }]
}

const submitForm = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (valid) {
      submitting.value = true
      try {
        await jobAPI.create(jobForm.value)
        ElMessage.success('岗位添加成功')
        router.push('/jobs')
      } catch (error) {
        ElMessage.error(error.response?.data?.error || '添加失败')
      } finally {
        submitting.value = false
      }
    }
  })
}

const resetForm = () => {
  formRef.value?.resetFields()
}
</script>
