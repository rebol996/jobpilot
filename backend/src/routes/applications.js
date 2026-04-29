import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  try {
    const { status, hasReply, jobId } = req.query;
    
    const where = {};
    if (status) where.status = status;
    if (hasReply !== undefined) where.hasReply = hasReply === 'true';
    if (jobId) where.jobId = jobId;

    const applications = await prisma.application.findMany({
      where,
      include: { job: true },
      orderBy: { appliedAt: 'desc' }
    });
    res.json(applications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const application = await prisma.application.findUnique({
      where: { id: req.params.id },
      include: { job: true }
    });
    if (!application) {
      return res.status(404).json({ error: 'Application not found' });
    }
    res.json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { jobId } = req.body;
    
    const existingApp = await prisma.application.findFirst({
      where: { jobId, status: { not: 'rejected' } }
    });
    
    if (existingApp) {
      return res.status(400).json({ error: 'Already applied to this job' });
    }

    const job = await prisma.job.findUnique({ where: { id: jobId } });
    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    const application = await prisma.application.create({
      data: {
        jobId,
        matchScore: job.matchScore,
        status: 'pending',
        emailSentAt: job.hrEmail ? new Date() : null
      },
      include: { job: true }
    });
    
    res.status(201).json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { status, failureReason, hasReply, replySummary } = req.body;
    
    const application = await prisma.application.update({
      where: { id: req.params.id },
      data: {
        status,
        failureReason,
        hasReply,
        replySummary,
        replyAt: hasReply ? new Date() : undefined
      },
      include: { job: true }
    });
    res.json(application);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/stats/summary', async (req, res) => {
  try {
    const total = await prisma.application.count();
    const pending = await prisma.application.count({ where: { status: 'pending' } });
    const replied = await prisma.application.count({ where: { hasReply: true } });
    const failed = await prisma.application.count({ where: { status: 'failed' } });
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = await prisma.application.count({
      where: { appliedAt: { gte: today } }
    });

    res.json({
      total,
      pending,
      replied,
      failed,
      todayCount
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
