import express from "express";
import { PrismaClient } from "@prisma/client";

const router = express.Router();
const prisma = new PrismaClient();

router.get("/", async (req, res) => {
  try {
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

    res.json(rule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.put("/", async (req, res) => {
  try {
    const {
      autoApplyEnabled,
      dailyMaxApply,
      platformMaxApply,
      minMatchScore,
      allowCities,
      allowKeywords,
      blockKeywords,
      blockCompanies,
    } = req.body;

    let rule = await prisma.autoApplyRule.findFirst();

    if (!rule) {
      rule = await prisma.autoApplyRule.create({
        data: {
          autoApplyEnabled: autoApplyEnabled ?? false,
          dailyMaxApply: dailyMaxApply ?? 10,
          platformMaxApply: platformMaxApply ?? 5,
          minMatchScore: minMatchScore ?? 75,
          allowCities: allowCities ?? "",
          allowKeywords: allowKeywords ?? "",
          blockKeywords: blockKeywords ?? "",
          blockCompanies: blockCompanies ?? "",
        },
      });
    } else {
      rule = await prisma.autoApplyRule.update({
        where: { id: rule.id },
        data: {
          autoApplyEnabled,
          dailyMaxApply,
          platformMaxApply,
          minMatchScore,
          allowCities,
          allowKeywords,
          blockKeywords,
          blockCompanies,
        },
      });
    }

    res.json(rule);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
