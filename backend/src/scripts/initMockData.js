import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('Starting mock data initialization...')

  await prisma.job.deleteMany()
  await prisma.application.deleteMany()
  await prisma.emailNotification.deleteMany()

  const jobs = [
    {
      companyName: '字节跳动',
      jobTitle: '前端开发工程师',
      platform: 'boss',
      jobUrl: 'https://www.zhipin.com/job_detail/xxx',
      city: '北京',
      salary: '30k-50k',
      jdText: '岗位职责：\n1. 负责公司产品前端开发\n2. 参与技术方案设计\n3. 优化前端性能\n\n任职要求：\n1. 精通JavaScript、Vue/React\n2. 熟悉前端工程化\n3. 有良好的代码规范\n4. 本科及以上学历',
      hrEmail: 'hr@example.com',
      matchScore: 0,
      status: '待分析'
    },
    {
      companyName: '阿里巴巴',
      jobTitle: '全栈开发工程师',
      platform: 'lagou',
      jobUrl: 'https://www.lagou.com/jobs/xxx',
      city: '杭州',
      salary: '35k-60k',
      jdText: '岗位职责：\n1. 参与业务系统设计与开发\n2. 负责系统架构优化\n3. 解决技术难题\n\n任职要求：\n1. 熟悉Node.js、Python或Java\n2. 掌握数据库设计与优化\n3. 有大型系统开发经验优先',
      hrEmail: 'ali.hr@example.com',
      matchScore: 0,
      status: '待分析'
    },
    {
      companyName: '腾讯',
      jobTitle: '后端开发工程师',
      platform: 'zhilian',
      jobUrl: 'https://www.zhaopin.com/job/xxx',
      city: '深圳',
      salary: '28k-45k',
      jdText: '岗位职责：\n1. 负责后台服务开发\n2. 数据处理与分析\n3. API设计与实现\n\n任职要求：\n1. 精通Go/Python/Java\n2. 熟悉MySQL/Redis\n3. 了解微服务架构',
      hrEmail: 'tencent.hr@example.com',
      matchScore: 0,
      status: '待分析'
    },
    {
      companyName: '美团',
      jobTitle: 'Java开发工程师',
      platform: '51job',
      jobUrl: 'https://www.51job.com/job/xxx',
      city: '北京',
      salary: '25k-40k',
      jdText: '岗位职责：\n1. 业务系统开发\n2. 技术方案实现\n3. 代码审查\n\n任职要求：\n1. 精通Java语言\n2. 熟悉Spring生态\n3. 有高并发开发经验',
      hrEmail: 'meituan.hr@example.com',
      matchScore: 0,
      status: '待分析'
    },
    {
      companyName: '京东',
      jobTitle: '前端工程师',
      platform: 'liepin',
      jobUrl: 'https://www.liepin.com/job/xxx',
      city: '北京',
      salary: '22k-38k',
      jdText: '岗位职责：\n1. Web前端开发\n2. 组件库建设\n3. 性能优化\n\n任职要求：\n1. 熟悉Vue/React\n2. 掌握CSS3、动画\n3. 有移动端开发经验',
      hrEmail: 'jd.hr@example.com',
      matchScore: 0,
      status: '待分析'
    }
  ]

  for (const job of jobs) {
    await prisma.job.create({ data: job })
  }
  console.log(`Created ${jobs.length} jobs`)

  const createdJobs = await prisma.job.findMany()

  const applications = [
    {
      jobId: createdJobs[0].id,
      matchScore: createdJobs[0].matchScore,
      status: 'replied',
      hasReply: true,
      replySummary: '已收到您的简历，我们会尽快安排面试。',
      emailSentAt: new Date(Date.now() - 86400000 * 3),
      replyAt: new Date(Date.now() - 86400000 * 1)
    },
    {
      jobId: createdJobs[1].id,
      matchScore: createdJobs[1].matchScore,
      status: 'sent',
      hasReply: false,
      emailSentAt: new Date(Date.now() - 86400000 * 2)
    },
    {
      jobId: createdJobs[2].id,
      matchScore: createdJobs[2].matchScore,
      status: 'failed',
      hasReply: false,
      failureReason: '邮箱地址无效'
    }
  ]

  for (const app of applications) {
    await prisma.application.create({ data: app })
  }
  console.log(`Created ${applications.length} applications`)

  await prisma.autoApplyRule.create({
    data: {
      autoApplyEnabled: false,
      dailyMaxApply: 10,
      platformMaxApply: 5,
      minMatchScore: 75,
      allowCities: '北京,上海,广州,深圳,杭州,远程',
      allowKeywords: '前端,Vue,JavaScript,测试,Postman,Web,ERP,WMS',
      blockKeywords: '销售,电销,客服,运营,主播,培训',
      blockCompanies: '培训,外包,人力,咨询'
    }
  })
  console.log('Created auto apply rule')

  const notifications = [
    {
      type: 'sent',
      from: 'user@example.com',
      to: 'hr@example.com',
      subject: '求职申请：前端开发工程师 - 字节跳动',
      content: '尊敬的HR，您好！\n\n我是一名有3年经验的前端开发工程师，看到贵公司的前端开发工程师岗位，非常感兴趣。\n\n我的技能栈：Vue.js, React, JavaScript, TypeScript, Node.js\n\n附件是我的简历，期待能有机会与您交流。\n\n谢谢！',
      relatedJobId: createdJobs[0].id,
      sentAt: new Date(Date.now() - 86400000 * 3)
    },
    {
      type: 'received',
      from: 'hr@example.com',
      to: 'user@example.com',
      subject: 'Re: 求职申请：前端开发工程师 - 字节跳动',
      content: '您好！\n\n已收到您的简历，我们对您的背景很感兴趣。\n\n请保持手机畅通，我们HR会在3个工作日内联系您安排面试。\n\n祝好！',
      relatedJobId: createdJobs[0].id,
      sentAt: new Date(Date.now() - 86400000 * 1)
    },
    {
      type: 'sent',
      from: 'user@example.com',
      to: 'ali.hr@example.com',
      subject: '求职申请：全栈开发工程师 - 阿里巴巴',
      content: '您好！\n\n我对贵公司的全栈开发工程师岗位很感兴趣。\n\n我有丰富的全栈开发经验，熟悉前后端技术栈。\n\n期待能有机会进一步交流。\n\n谢谢！',
      relatedJobId: createdJobs[1].id,
      sentAt: new Date(Date.now() - 86400000 * 2)
    }
  ]

  for (const notification of notifications) {
    await prisma.emailNotification.create({ data: notification })
  }
  console.log(`Created ${notifications.length} notifications`)

  console.log('Mock data initialization completed!')
}

main()
  .catch((e) => {
    console.error('Error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
