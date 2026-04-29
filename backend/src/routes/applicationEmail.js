import express from 'express'
import nodemailer from 'nodemailer'
import { PrismaClient } from '@prisma/client'

const router = express.Router()
const prisma = new PrismaClient()

router.post('/send/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params
    const testMode = process.env.EMAIL_TEST_MODE === 'true'
    const realSendEnabled = process.env.REAL_APPLICATION_SEND_ENABLED === 'true'

    if (testMode) {
      return res.status(403).json({
        success: false,
        error: '测试模式下不能发送真实邮件，请将 EMAIL_TEST_MODE=false',
        testMode: true
      })
    }

    if (!realSendEnabled) {
      return res.status(403).json({
        success: false,
        error: '真实投递安全开关未开启，请在确认风险后设置 REAL_APPLICATION_SEND_ENABLED=true',
        safetyWarning: true
      })
    }

    const job = await prisma.job.findUnique({
      where: { id: jobId }
    })

    if (!job) {
      return res.status(404).json({
        success: false,
        error: '岗位不存在'
      })
    }

    if (!job.hrEmail) {
      return res.status(400).json({
        success: false,
        error: '该岗位没有 HR 邮箱，无法发送求职邮件'
      })
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todayAppCount = await prisma.application.count({
      where: {
        appliedAt: { gte: today }
      }
    })

    const rule = await prisma.autoApplyRule.findFirst()
    if (rule && todayAppCount >= rule.dailyMaxApply) {
      return res.status(400).json({
        success: false,
        error: `今日投递数量已达上限（${rule.dailyMaxApply}封），请明天再试`
      })
    }

    const existingApp = await prisma.application.findFirst({
      where: {
        jobId: job.id,
        status: { not: 'rejected' }
      }
    })

    if (existingApp) {
      return res.status(400).json({
        success: false,
        error: '该岗位已经投递过，请勿重复投递'
      })
    }

    const greetingMessage = process.env.GREETING_MESSAGE || '您好，感谢您查看我的求职申请。'
    const portfolioUrl = process.env.PORTFOLIO_URL || ''
    const githubUrl = process.env.GITHUB_URL || ''

    const emailSubject = `应聘 ${job.jobTitle} - ${job.companyName}`

    const emailContent = `
您好，

${greetingMessage}

我是一名有经验的 Web 开发工程师，对贵公司的 ${job.jobTitle} 岗位非常感兴趣。

【技能介绍】
- 前端：Vue.js, React, JavaScript, TypeScript, HTML5, CSS3
- 后端：Node.js, Express, Python, Django
- 数据库：MySQL, PostgreSQL, MongoDB
- 工具：Git, Docker, Webpack, Vite

【项目经验】
- 企业级 Web 应用开发
- 前后端分离架构
- 响应式界面设计
- API 接口开发

${portfolioUrl ? `【作品集】\n${portfolioUrl}\n` : ''}
${githubUrl ? `【GitHub】\n${githubUrl}\n` : ''}
附件：我的简历

感谢您的阅读，期待您的回复！

---
此邮件由 JobPilot 自动发送
发送时间：${new Date().toLocaleString('zh-CN')}
    `.trim()

    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        },
        connectionTimeout: 15000,
        greetingTimeout: 15000,
        socketTimeout: 15000
      })

      await transporter.verify()

      const info = await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: job.hrEmail,
        subject: emailSubject,
        text: emailContent
      })

      console.log(`Application email sent to ${job.hrEmail}:`, info.messageId)

      const application = await prisma.application.create({
        data: {
          jobId: job.id,
          matchScore: job.matchScore,
          status: 'sent',
          emailSentAt: new Date()
        }
      })

      await prisma.job.update({
        where: { id: job.id },
        data: { status: '已投递' }
      })

      await prisma.emailNotification.create({
        data: {
          type: 'sent',
          from: process.env.SMTP_USER,
          to: job.hrEmail,
          subject: emailSubject,
          content: `发送给 ${job.companyName} - ${job.jobTitle} 的求职邮件`,
          relatedJobId: job.id,
          sentAt: new Date()
        }
      })

      res.json({
        success: true,
        message: '求职邮件发送成功！',
        messageId: info.messageId,
        application: {
          id: application.id,
          companyName: job.companyName,
          jobTitle: job.jobTitle
        }
      })
    } catch (emailError) {
      console.error('Failed to send application email:', emailError)

      let errorMessage = '发送求职邮件失败'
      if (emailError.code === 'ECONNREFUSED') {
        errorMessage = '无法连接到邮件服务器，请检查 SMTP 配置'
      } else if (emailError.code === 'EAUTH') {
        errorMessage = '邮件服务器认证失败，请检查 SMTP 用户名和密码'
      } else if (emailError.message) {
        errorMessage = `发送失败: ${emailError.message}`
      }

      return res.status(500).json({
        success: false,
        error: errorMessage
      })
    }
  } catch (error) {
    console.error('Application email error:', error)
    res.status(500).json({
      success: false,
      error: '处理求职邮件时发生错误'
    })
  }
})

router.post('/batch-send', async (req, res) => {
  try {
    const testMode = process.env.EMAIL_TEST_MODE === 'true'
    const realSendEnabled = process.env.REAL_APPLICATION_SEND_ENABLED === 'true'

    if (testMode) {
      return res.status(403).json({
        success: false,
        error: '测试模式下不能发送真实邮件',
        testMode: true
      })
    }

    if (!realSendEnabled) {
      return res.status(403).json({
        success: false,
        error: '真实投递安全开关未开启，请设置 REAL_APPLICATION_SEND_ENABLED=true',
        safetyWarning: true
      })
    }

    const jobs = await prisma.job.findMany({
      where: {
        status: '符合要求',
        canApply: true,
        hrEmail: { not: null }
      }
    })

    if (jobs.length === 0) {
      return res.json({
        success: true,
        message: '没有符合自动投递条件的岗位',
        sentCount: 0
      })
    }

    const rule = await prisma.autoApplyRule.findFirst()
    const dailyMax = rule?.dailyMaxApply || 10
    const platformMax = rule?.platformMaxApply || 5

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todaySent = await prisma.application.count({
      where: { appliedAt: { gte: today } }
    })

    const remaining = Math.max(0, dailyMax - todaySent)

    if (remaining === 0) {
      return res.status(400).json({
        success: false,
        error: `今日投递数量已达上限（${dailyMax}封），请明天再试`
      })
    }

    const jobsToSend = jobs.slice(0, remaining)

    const results = []
    let successCount = 0
    let failCount = 0

    for (const job of jobsToSend) {
      const existingApp = await prisma.application.findFirst({
        where: {
          jobId: job.id,
          status: { not: 'rejected' }
        }
      })

      if (existingApp) {
        failCount++
        continue
      }

      const platformToday = await prisma.application.count({
        where: {
          job: { platform: job.platform },
          appliedAt: { gte: today }
        }
      })

      if (platformToday >= platformMax) {
        failCount++
        continue
      }

      try {
        const greetingMessage = process.env.GREETING_MESSAGE || '您好，感谢您查看我的求职申请。'
        const portfolioUrl = process.env.PORTFOLIO_URL || ''
        const githubUrl = process.env.GITHUB_URL || ''

        const emailSubject = `应聘 ${job.jobTitle} - ${job.companyName}`

        const emailContent = `
您好，

${greetingMessage}

我是一名有经验的 Web 开发工程师，对贵公司的 ${job.jobTitle} 岗位非常感兴趣。

【技能介绍】
- 前端：Vue.js, React, JavaScript, TypeScript, HTML5, CSS3
- 后端：Node.js, Express, Python, Django
- 数据库：MySQL, PostgreSQL, MongoDB
- 工具：Git, Docker, Webpack, Vite

【项目经验】
- 企业级 Web 应用开发
- 前后端分离架构
- 响应式界面设计
- API 接口开发

${portfolioUrl ? `【作品集】\n${portfolioUrl}\n` : ''}
${githubUrl ? `【GitHub】\n${githubUrl}\n` : ''}
附件：我的简历

感谢您的阅读，期待您的回复！

---
此邮件由 JobPilot 自动发送
发送时间：${new Date().toLocaleString('zh-CN')}
        `.trim()

        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST,
          port: parseInt(process.env.SMTP_PORT || '587'),
          secure: process.env.SMTP_SECURE === 'true',
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          },
          connectionTimeout: 15000,
          greetingTimeout: 15000,
          socketTimeout: 15000
        })

        await transporter.verify()

        const info = await transporter.sendMail({
          from: process.env.SMTP_FROM || process.env.SMTP_USER,
          to: job.hrEmail,
          subject: emailSubject,
          text: emailContent
        })

        await prisma.application.create({
          data: {
            jobId: job.id,
            matchScore: job.matchScore,
            status: 'sent',
            emailSentAt: new Date()
          }
        })

        await prisma.job.update({
          where: { id: job.id },
          data: { status: '已投递' }
        })

        await prisma.emailNotification.create({
          data: {
            type: 'sent',
            from: process.env.SMTP_USER,
            to: job.hrEmail,
            subject: emailSubject,
            content: `自动投递：${job.companyName} - ${job.jobTitle}`,
            relatedJobId: job.id,
            sentAt: new Date()
          }
        })

        results.push({
          jobId: job.id,
          companyName: job.companyName,
          jobTitle: job.jobTitle,
          status: 'success',
          messageId: info.messageId
        })
        successCount++
      } catch (error) {
        console.error(`Failed to send email for job ${job.id}:`, error)
        results.push({
          jobId: job.id,
          companyName: job.companyName,
          jobTitle: job.jobTitle,
          status: 'failed',
          error: error.message
        })
        failCount++
      }
    }

    res.json({
      success: true,
      message: `批量投递完成：成功 ${successCount} 封，失败 ${failCount} 封`,
      sentCount: successCount,
      failedCount: failCount,
      results
    })
  } catch (error) {
    console.error('Batch send error:', error)
    res.status(500).json({
      success: false,
      error: '批量投递失败'
    })
  }
})

export default router
