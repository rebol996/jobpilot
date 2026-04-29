import express from 'express';
import { PrismaClient } from '@prisma/client';

const router = express.Router();
const prisma = new PrismaClient();

router.get('/', async (req, res) => {
  try {
    const { type } = req.query;
    
    const where = {};
    if (type) where.type = type;

    const notifications = await prisma.emailNotification.findMany({
      where,
      orderBy: { sentAt: 'desc' },
      take: 100
    });
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { type, from, to, subject, content, relatedJobId } = req.body;
    
    const notification = await prisma.emailNotification.create({
      data: {
        type,
        from,
        to,
        subject,
        content,
        relatedJobId
      }
    });
    
    res.status(201).json(notification);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const total = await prisma.emailNotification.count();
    const sent = await prisma.emailNotification.count({ where: { type: 'sent' } });
    const received = await prisma.emailNotification.count({ where: { type: 'received' } });
    const reminder = await prisma.emailNotification.count({ where: { type: 'reminder' } });
    
    res.json({ total, sent, received, reminder });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
