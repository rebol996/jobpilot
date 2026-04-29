import express from "express";
import { PrismaClient } from "@prisma/client";
import { MatchingService } from "../services/matchingService.js";

const router = express.Router();
const prisma = new PrismaClient();

router.get("/", async (req, res) => {
  try {
    const { status, city, platform, minScore, maxScore } = req.query;

    const where = {};
    if (status) where.status = status;
    if (city) where.city = city;
    if (platform) where.platform = platform;
    if (minScore)
      where.matchScore = { ...where.matchScore, gte: parseInt(minScore) };
    if (maxScore)
      where.matchScore = { ...where.matchScore, lte: parseInt(maxScore) };

    const jobs = await prisma.job.findMany({
      where,
      orderBy: { createdAt: "desc" },
    });
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const job = await prisma.job.findUnique({
      where: { id: req.params.id },
      include: { applications: true },
    });
    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const {
      companyName,
      jobTitle,
      platform,
      jobUrl,
      city,
      salary,
      jdText,
      hrEmail,
    } = req.body;

    const job = await prisma.job.create({
      data: {
        companyName,
        jobTitle,
        platform,
        jobUrl,
        city,
        salary,
        jdText,
        hrEmail,
        status: "待分析",
      },
    });
    res.status(201).json(job);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const {
      companyName,
      jobTitle,
      platform,
      jobUrl,
      city,
      salary,
      jdText,
      hrEmail,
      status,
    } = req.body;

    const job = await prisma.job.update({
      where: { id: req.params.id },
      data: {
        companyName,
        jobTitle,
        platform,
        jobUrl,
        city,
        salary,
        jdText,
        hrEmail,
        status,
      },
    });
    res.json(job);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    await prisma.job.delete({
      where: { id: req.params.id },
    });
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/:id/analyze", async (req, res) => {
  try {
    const job = await prisma.job.findUnique({
      where: { id: req.params.id },
    });

    if (!job) {
      return res.status(404).json({ error: "Job not found" });
    }

    let rule = await prisma.autoApplyRule.findFirst();
    if (!rule) {
      rule = await prisma.autoApplyRule.create({
        data: {
          autoApplyEnabled: false,
          dailyMaxApply: 10,
          platformMaxApply: 5,
          minMatchScore: 75,
          allowCities: "北京,上海,深圳,广州,杭州,远程",
          allowKeywords: "前端,Vue,JavaScript,测试,Postman,Web,ERP,WMS",
          blockKeywords: "销售,电销,客服,运营,主播,培训",
          blockCompanies: "培训,外包,人力,咨询",
        },
      });
    }

    const existingApplications = await prisma.application.findMany({
      include: { job: true },
    });

    const result = MatchingService.analyzeJob(job, rule, existingApplications);

    await prisma.job.update({
      where: { id: job.id },
      data: {
        matchScore: result.matchScore,
        status: result.status,
        analyzeResult: result.analyzeResult,
        canApply: result.canApply,
        rejectReasons: result.rejectReasons,
        passReasons: result.passReasons,
      },
    });

    res.json({
      success: true,
      jobId: job.id,
      ...result,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/analyze-all", async (req, res) => {
  try {
    const reanalyze = req.query.reanalyze === 'true';
    
    let jobsToAnalyze;
    if (reanalyze) {
      jobsToAnalyze = await prisma.job.findMany({
        where: {
          status: {
            not: "已投递",
          },
        },
      });
    } else {
      jobsToAnalyze = await prisma.job.findMany({
        where: {
          status: "待分析",
        },
      });
    }

    let rule = await prisma.autoApplyRule.findFirst();
    if (!rule) {
      rule = await prisma.autoApplyRule.create({
        data: {
          autoApplyEnabled: false,
          dailyMaxApply: 10,
          platformMaxApply: 5,
          minMatchScore: 75,
          allowCities: "北京,上海,深圳,广州,杭州,远程",
          allowKeywords: "前端,Vue,JavaScript,测试,Postman,Web,ERP,WMS",
          blockKeywords: "销售,电销,客服,运营,主播,培训",
          blockCompanies: "培训,外包,人力,咨询",
        },
      });
    }

    const existingApplications = await prisma.application.findMany({
      include: { job: true },
    });

    const results = [];
    for (const job of jobsToAnalyze) {
      const result = MatchingService.analyzeJob(
        job,
        rule,
        existingApplications,
      );

      await prisma.job.update({
        where: { id: job.id },
        data: {
          matchScore: result.matchScore,
          status: result.status,
          analyzeResult: result.analyzeResult,
          canApply: result.canApply,
          rejectReasons: result.rejectReasons,
          passReasons: result.passReasons,
        },
      });

      results.push({
        jobId: job.id,
        companyName: job.companyName,
        jobTitle: job.jobTitle,
        ...result,
      });
    }

    res.json({
      success: true,
      totalAnalyzed: results.length,
      results,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
