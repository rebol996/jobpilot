import cron from 'node-cron'
import nodemailer from 'nodemailer'
import { ImapFlow } from 'imapflow'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

let monitorStatus = {
  enabled: false,
  testMode: true,
  interval: '*/10 * * * *',
  lastCheckTime: null,
  lastCheckResult: null,
  task: null
}

export async function startEmailMonitor() {
  const testMode = process.env.EMAIL_TEST_MODE === 'true'
  const enabled = process.env.REPLY_MONITOR_ENABLED === 'true'
  const interval = process.env.REPLY_MONITOR_INTERVAL || '*/10 * * * *'

  monitorStatus.enabled = enabled
  monitorStatus.testMode = testMode
  monitorStatus.interval = interval

  if (!enabled) {
    console.log('Email monitor is disabled')
    return
  }

  console.log(`Starting email monitor (Test Mode: ${testMode}, Interval: ${interval})`)

  await checkEmailReplies()

  monitorStatus.task = cron.schedule(interval, async () => {
    try {
      await checkEmailReplies()
    } catch (error) {
      console.error('Email monitor error:', error)
      monitorStatus.lastCheckResult = {
        success: false,
        error: error.message
      }
    }
  })

  console.log('Email monitor started successfully')
}

export async function stopEmailMonitor() {
  if (monitorStatus.task) {
    monitorStatus.task.stop()
    monitorStatus.task = null
    monitorStatus.enabled = false
    console.log('Email monitor stopped')
  }
}

export async function checkEmailReplies() {
  const testMode = process.env.EMAIL_TEST_MODE === 'true'
  console.log(`Checking email replies... (Test Mode: ${testMode})`)

  monitorStatus.lastCheckTime = new Date()

  if (testMode) {
    console.log('Running in test mode - no real IMAP connection')
    monitorStatus.lastCheckResult = {
      success: true,
      message: 'Test mode - no real check performed',
      checkedCount: 0,
      matchedCount: 0
    }
    return {
      checkedCount: 0,
      matchedCount: 0,
      newReplies: [],
      message: 'Test mode - no real check performed'
    }
  }

  try {
    const client = new ImapFlow({
      host: process.env.IMAP_HOST,
      port: parseInt(process.env.IMAP_PORT || '993'),
      secure: process.env.IMAP_SECURE === 'true',
      auth: {
        user: process.env.IMAP_USER,
        pass: process.env.IMAP_PASS
      }
    })

    await client.connect()
    console.log('Connected to IMAP server')

    const lock = await client.getMailboxLock('INBOX')
    try {
      const messages = await client.fetch({ from: Date.now() - 10 * 60 * 1000 }, {
        envelope: true,
        from: true,
        to: true,
        subject: true,
        internalDate: true,
        bodyStructure: true
      })

      const checkedCount = messages.length
      let matchedCount = 0
      const newReplies = []

      for (const message of messages) {
        const parsed = parseReplyEmail(message)

        if (isReplyEmail(parsed)) {
          const matched = await matchApplicationByEmailOrSubject(parsed)
          if (matched) {
            matchedCount++
            newReplies.push(parsed)

            await processNewReply(matched.application, matched.job, parsed)
          }
        }
      }

      monitorStatus.lastCheckResult = {
        success: true,
        checkedCount,
        matchedCount,
        message: `Checked ${checkedCount} emails, matched ${matchedCount} replies`
      }

      return {
        checkedCount,
        matchedCount,
        newReplies,
        message: `Found ${matchedCount} new replies`
      }
    } finally {
      lock.release()
    }

    await client.logout()
  } catch (error) {
    console.error('Error checking emails:', error)
    monitorStatus.lastCheckResult = {
      success: false,
      error: error.message
    }
    throw error
  }
}

export function parseReplyEmail(message) {
  const envelope = message.envelope || {}
  const from = envelope.from?.[0]?.address || envelope.from?.[0]?.name || ''
  const fromName = envelope.from?.[0]?.name || ''
  const to = envelope.to?.[0]?.address || ''
  const subject = envelope.subject || ''
  const date = envelope.date || message.internalDate || new Date()

  let content = ''
  if (message.bodyStructure) {
    content = extractTextContent(message.bodyStructure)
  }

  const summary = generateSummary(content)

  const possibleCompany = extractCompanyFromSubject(subject) || extractCompanyFromContent(content)
  const possibleJob = extractJobFromSubject(subject) || extractJobFromContent(content)

  return {
    fromEmail: from,
    fromName,
    toEmail: to,
    subject,
    content,
    summary,
    date,
    possibleCompany,
    possibleJob,
    rawMessage: message
  }
}

function isReplyEmail(parsed) {
  const replyIndicators = ['Re:', 'RE:', '回复：', '答复：', '您好', '已收到', '面试', '简历']
  const subject = parsed.subject.toLowerCase()

  for (const indicator of replyIndicators) {
    if (subject.includes(indicator.toLowerCase())) {
      return true
    }
  }

  if (parsed.fromEmail.includes('hr@') || 
      parsed.fromEmail.includes('recruitment@') ||
      parsed.fromEmail.includes('jobs@') ||
      parsed.fromEmail.includes('career@')) {
    return true
  }

  return false
}

export async function matchApplicationByEmailOrSubject(reply) {
  const applications = await prisma.application.findMany({
    where: {
      status: { not: 'rejected' }
    },
    include: {
      job: true
    }
  })

  for (const app of applications) {
    const job = app.job

    if (job.hrEmail && reply.fromEmail.toLowerCase() === job.hrEmail.toLowerCase()) {
      return {
        application: app,
        job: job,
        matchType: 'hrEmail',
        confidence: 100
      }
    }

    if (job.companyName && reply.possibleCompany) {
      if (reply.possibleCompany.includes(job.companyName) || 
          job.companyName.includes(reply.possibleCompany)) {
        return {
          application: app,
          job: job,
          matchType: 'company',
          confidence: 90
        }
      }
    }

    if (job.jobTitle && reply.possibleJob) {
      if (reply.possibleJob.includes(job.jobTitle) || 
          job.jobTitle.includes(reply.possibleJob)) {
        return {
          application: app,
          job: job,
          matchType: 'jobTitle',
          confidence: 80
        }
      }
    }

    if (reply.subject.includes(job.jobTitle) || reply.subject.includes(job.companyName)) {
      return {
        application: app,
        job: job,
        matchType: 'subject',
        confidence: 70
      }
    }
  }

  return null
}

async function processNewReply(application, job, reply) {
  console.log(`Processing new reply: ${job.companyName} - ${job.jobTitle}`)

  await prisma.application.update({
    where: { id: application.id },
    data: {
      hasReply: true,
      replySummary: reply.summary,
      replyAt: reply.date,
      status: 'replied'
    }
  })

  await prisma.job.update({
    where: { id: job.id },
    data: {
      status: '已回复'
    }
  })

  await prisma.emailNotification.create({
    data: {
      type: 'received',
      from: reply.fromEmail,
      to: reply.toEmail,
      subject: reply.subject,
      content: reply.content,
      relatedJobId: job.id
    }
  })

  await sendNotificationEmail(application, job, reply)

  console.log(`Reply processed successfully for ${job.companyName}`)
}

async function sendNotificationEmail(application, job, reply) {
  const testMode = process.env.EMAIL_TEST_MODE === 'true'
  const notifyEmail = process.env.NOTIFY_EMAIL

  if (!notifyEmail) {
    console.log('NOTIFY_EMAIL not configured, skipping notification')
    return
  }

  const subject = `JobPilot 检测到新的求职回复 - ${job.companyName} / ${job.jobTitle}`

  const body = `
您好，

JobPilot 检测到您投递的岗位收到了新的回复！

公司名称：${job.companyName}
岗位名称：${job.jobTitle}
原投递邮箱：${job.hrEmail || '未记录'}

回复详情：
- 回复发件人：${reply.fromEmail}
- 回复主题：${reply.subject}
- 回复摘要：${reply.summary}
- 收到时间：${new Date(reply.date).toLocaleString('zh-CN')}

当前状态：已回复

建议：请及时登录邮箱或招聘平台处理此次回复。

---
此邮件由 JobPilot 自动发送
  `.trim()

  if (testMode) {
    console.log('Test mode - not sending real notification email')
    console.log('Notification email would be sent to:', notifyEmail)
    console.log('Subject:', subject)

    await prisma.emailNotification.create({
      data: {
        type: 'reminder',
        from: 'jobpilot@system.local',
        to: notifyEmail,
        subject,
        content: body,
        relatedJobId: job.id
      }
    })

    return
  }

  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
      }
    })

    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: notifyEmail,
      subject,
      text: body
    })

    console.log('Notification email sent successfully')

    await prisma.emailNotification.create({
      data: {
        type: 'reminder',
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: notifyEmail,
        subject,
        content: body,
        relatedJobId: job.id
      }
    })
  } catch (error) {
    console.error('Failed to send notification email:', error)
    throw error
  }
}

export async function createMockReply(data) {
  const { applicationId, fromEmail, subject, content } = data

  console.log('Creating mock reply (Test Mode)')

  let application = null
  let job = null

  if (applicationId) {
    application = await prisma.application.findUnique({
      where: { id: applicationId },
      include: { job: true }
    })

    if (!application) {
      throw new Error('Application not found')
    }

    job = application.job
  } else {
    const applications = await prisma.application.findMany({
      where: {
        status: { not: 'rejected' },
        hasReply: false
      },
      include: { job: true },
      take: 1
    })

    if (applications.length > 0) {
      application = applications[0]
      job = application.job
    }
  }

  if (!application || !job) {
    throw new Error('No application found to create mock reply')
  }

  const mockReply = {
    fromEmail: fromEmail || job.hrEmail || 'mock-hr@example.com',
    fromName: 'Mock HR',
    toEmail: process.env.IMAP_USER || 'user@example.com',
    subject: subject || `Re: 应聘【${job.jobTitle}】`,
    content: content || '您好，已收到您的简历，我们对您的背景很感兴趣，方便进一步沟通吗？',
    summary: content ? generateSummary(content) : '您好，已收到您的简历，我们对您的背景很感兴趣，方便进一步沟通吗？',
    date: new Date(),
    possibleCompany: job.companyName,
    possibleJob: job.jobTitle
  }

  await processNewReply(application, job, mockReply)

  await prisma.emailNotification.create({
    data: {
      type: 'received',
      from: mockReply.fromEmail,
      to: mockReply.toEmail,
      subject: mockReply.subject,
      content: mockReply.content,
      relatedJobId: job.id,
      sentAt: mockReply.date
    }
  })

  console.log('Mock reply created successfully')

  return {
    success: true,
    application,
    job,
    reply: mockReply
  }
}

export function getMonitorStatus() {
  return {
    enabled: monitorStatus.enabled,
    testMode: monitorStatus.testMode,
    interval: monitorStatus.interval,
    lastCheckTime: monitorStatus.lastCheckTime,
    lastCheckResult: monitorStatus.lastCheckResult
  }
}

function extractTextContent(bodyStructure) {
  if (!bodyStructure) return ''

  if (bodyStructure.childNodes && bodyStructure.childNodes.length > 0) {
    for (const node of bodyStructure.childNodes) {
      if (node.type === 'text/plain') {
        return node.content || ''
      }
    }
  }

  return ''
}

function generateSummary(content) {
  if (!content) return '无正文内容'

  const lines = content.split('\n').filter(line => line.trim())
  const summaryLines = lines.slice(0, 5)

  let summary = summaryLines.join('\n')

  if (summary.length > 200) {
    summary = summary.substring(0, 200) + '...'
  }

  return summary || '无正文内容'
}

function extractCompanyFromSubject(subject) {
  const patterns = [
    /【(.+?)】/,
    /《(.+?)》/,
    /公司[:：]\s*(.+?)(?:\s|$)/
  ]

  for (const pattern of patterns) {
    const match = subject.match(pattern)
    if (match) {
      return match[1].trim()
    }
  }

  return null
}

function extractJobFromSubject(subject) {
  const patterns = [
    /应聘【(.+?)】/,
    /职位[:：]\s*(.+?)(?:\s|$)/,
    /岗位[:：]\s*(.+?)(?:\s|$)/
  ]

  for (const pattern of patterns) {
    const match = subject.match(pattern)
    if (match) {
      return match[1].trim()
    }
  }

  return null
}

function extractCompanyFromContent(content) {
  const patterns = [
    /(?:公司|企业)[:：]\s*([^\n,，]+)/i,
    /贵公司[:：]\s*([^\n,，]+)/i
  ]

  for (const pattern of patterns) {
    const match = content.match(pattern)
    if (match) {
      return match[1].trim()
    }
  }

  return null
}

function extractJobFromContent(content) {
  const patterns = [
    /(?:职位|岗位)[:：]\s*([^\n,，]+)/i,
    /(?:应聘|投了)[^\n]*?[:：]\s*([^\n,，]+)/i
  ]

  for (const pattern of patterns) {
    const match = content.match(pattern)
    if (match) {
      return match[1].trim()
    }
  }

  return null
}
