import express from 'express'
import {
  checkEmailReplies,
  createMockReply,
  getMonitorStatus
} from '../modules/email/emailMonitor.js'

const router = express.Router()

router.post('/check', async (req, res) => {
  try {
    const result = await checkEmailReplies()

    res.json({
      success: true,
      ...result
    })
  } catch (error) {
    console.error('Email check error:', error)
    res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

router.post('/mock-reply', async (req, res) => {
  try {
    const { applicationId, fromEmail, subject, content } = req.body

    if (process.env.EMAIL_TEST_MODE !== 'true') {
      return res.status(403).json({
        success: false,
        error: 'Mock reply is only available in test mode'
      })
    }

    const result = await createMockReply({
      applicationId,
      fromEmail,
      subject,
      content
    })

    res.json({
      success: true,
      message: 'Mock reply created successfully',
      application: {
        id: result.application.id,
        companyName: result.job.companyName,
        jobTitle: result.job.jobTitle
      },
      reply: {
        fromEmail: result.reply.fromEmail,
        subject: result.reply.subject,
        summary: result.reply.summary
      }
    })
  } catch (error) {
    console.error('Mock reply error:', error)
    res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

router.get('/status', async (req, res) => {
  try {
    const status = getMonitorStatus()

    res.json(status)
  } catch (error) {
    console.error('Get monitor status error:', error)
    res.status(500).json({
      success: false,
      error: error.message
    })
  }
})

export default router
