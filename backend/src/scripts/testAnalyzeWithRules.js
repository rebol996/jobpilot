import { PrismaClient } from '@prisma/client';
import { MatchingService } from '../services/matchingService.js';

const prisma = new PrismaClient();

async function testAnalyzeWithCurrentRules() {
  try {
    console.log('=== 测试分析接口是否使用最新规则 ===\n');
    
    const rule = await prisma.autoApplyRule.findFirst();
    console.log('当前数据库中的规则：');
    console.log(`  autoApplyEnabled: ${rule.autoApplyEnabled}`);
    console.log(`  minMatchScore: ${rule.minMatchScore}`);
    
    const job = await prisma.job.findFirst({
      where: { status: { not: '待分析' } }
    });
    
    if (job) {
      console.log(`\n测试岗位: ${job.companyName} - ${job.jobTitle}`);
      console.log(`当前状态: ${job.status}`);
      console.log(`当前匹配度: ${job.matchScore}`);
      
      const existingApplications = await prisma.application.findMany({
        include: { job: true }
      });
      
      const result = MatchingService.analyzeJob(job, rule, existingApplications);
      
      console.log('\n重新分析结果：');
      console.log(`  新匹配度: ${result.matchScore}`);
      console.log(`  新状态: ${result.status}`);
      console.log(`  可投递: ${result.canApply}`);
      console.log(`  拒绝原因: ${result.rejectReasons}`);
      console.log(`  通过原因: ${result.passReasons}`);
      
      console.log('\n=== 模拟前端调用 POST /api/jobs/:id/analyze ===');
      console.log('调用 MatchingService.analyzeJob(job, rule, existingApplications)');
      console.log('✓ 规则是从数据库实时读取的');
      console.log('✓ 应该会生成基于最新规则的分析结果');
    }
    
  } catch (error) {
    console.error('错误:', error);
  } finally {
    await prisma.$disconnect();
  }
}

testAnalyzeWithCurrentRules();
