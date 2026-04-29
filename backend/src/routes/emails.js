import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

router.post('/send', async (req, res) => {
  try {
    const { jobId } = req.body;
    
    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job || !job.hrEmail) {
      return res.status(400).json({ error: 'Job does not have HR email' });
    }

    const mockSent = {
      id: crypto.randomUUID(),
      to: job.hrEmail,
      subject: `求职申请：${job.jobTitle} - ${job.companyName}`,
      status: 'mock_sent',
      sentAt: new Date(),
      jobId: job.id
    };

    await prisma.emailNotification.create({
      data: {
        type: 'sent',
        from: 'user@example.com',
        to: job.hrEmail,
        subject: mockSent.subject,
        content: 'Mock email sent successfully',
        relatedJobId: jobId
      }
    });

    res.json({
      success: true,
      message: 'Mock email sent successfully',
      email: mockSent
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/check', async (req, res) => {
  res.json({
    success: true,
    message: 'Mock email check - no new replies',
    newReplies: []
  });
});

export default router;
