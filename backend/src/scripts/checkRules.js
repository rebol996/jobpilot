import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkRules() {
  try {
    console.log('=== 检查当前规则 ===\n');
    
    const rule = await prisma.autoApplyRule.findFirst();
    
    if (rule) {
      console.log('数据库中的规则：');
      console.log(`  autoApplyEnabled: ${rule.autoApplyEnabled}`);
      console.log(`  minMatchScore: ${rule.minMatchScore}`);
      console.log(`  dailyMaxApply: ${rule.dailyMaxApply}`);
      console.log(`  platformMaxApply: ${rule.platformMaxApply}`);
      console.log(`  updatedAt: ${rule.updatedAt}`);
    } else {
      console.log('❌ 数据库中没有找到规则！');
    }
    
    console.log('\n=== 检查岗位状态 ===\n');
    
    const jobs = await prisma.job.findMany({
      take: 5,
      select: {
        id: true,
        companyName: true,
        jobTitle: true,
        matchScore: true,
        status: true,
        rejectReasons: true
      }
    });
    
    console.log('前5个岗位：');
    jobs.forEach((job, index) => {
      console.log(`\n${index + 1}. ${job.companyName} - ${job.jobTitle}`);
      console.log(`   状态: ${job.status}`);
      console.log(`   匹配度: ${job.matchScore}`);
      console.log(`   拒绝原因: ${job.rejectReasons || '无'}`);
    });
    
  } catch (error) {
    console.error('错误:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkRules();
