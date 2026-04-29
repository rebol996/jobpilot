import express from 'express';
import { PrismaClient } from '@prisma/client';
import { MatchingService } from '../services/matchingService.js';

const router = express.Router();
const prisma = new PrismaClient();

router.post('/preview/:jobId', async (req, res) => {
  try {
    const job = await prisma.job.findUnique({
      where: { id: req.params.jobId }
    });

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    let rule = await prisma.autoApplyRule.findFirst();
    if (!rule) {
      rule = await prisma.autoApplyRule.create({
        data: {
          autoApplyEnabled: false,
          dailyMaxApply: 10,
          platformMaxApply: 5,
          minMatchScore: 75,
          allowCities: '北京,上海,深圳,广州,杭州,远程',
          allowKeywords: '前端,Vue,JavaScript,测试,Postman,Web,ERP,WMS',
          blockKeywords: '销售,电销,客服,运营,主播,培训',
          blockCompanies: '培训,外包,人力,咨询'
        }
      });
    }

    const existingApplications = await prisma.application.findMany({
      include: { job: true }
    });

    const result = MatchingService.analyzeJob(job, rule, existingApplications);

    res.json({
      success: true,
      jobId: job.id,
      companyName: job.companyName,
      jobTitle: job.jobTitle,
      ...result,
      message: result.canApply
        ? '该岗位符合自动投递条件'
        : '该岗位不符合自动投递条件'
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
