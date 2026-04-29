import axios from 'axios';

const API_BASE = 'http://localhost:3000/api';

async function testReanalysis() {
  try {
    console.log('=== 测试重新分析功能 ===\n');

    // 1. 检查当前规则
    console.log('1. 检查当前规则...');
    const ruleRes = await axios.get(`${API_BASE}/rules`);
    const rule = ruleRes.data;
    console.log(`   autoApplyEnabled: ${rule.autoApplyEnabled}`);
    console.log(`   minMatchScore: ${rule.minMatchScore}`);

    // 2. 检查岗位数量
    console.log('\n2. 检查岗位状态...');
    const jobsRes = await axios.get(`${API_BASE}/jobs`);
    const jobs = jobsRes.data;
    console.log(`   总岗位数: ${jobs.length}`);
    
    const statusCount = {
      '待分析': 0,
      '符合要求': 0,
      '不符合要求': 0,
      '待投递': 0,
      '已投递': 0
    };
    
    jobs.forEach(job => {
      if (statusCount[job.status] !== undefined) {
        statusCount[job.status]++;
      }
    });
    
    console.log('   各状态数量:');
    Object.entries(statusCount).forEach(([status, count]) => {
      console.log(`     ${status}: ${count}`);
    });

    // 3. 测试"仅分析待分析岗位"
    console.log('\n3. 测试"仅分析待分析岗位"...');
    const analyzeNewRes = await axios.post(`${API_BASE}/jobs/analyze-all?reanalyze=false`);
    console.log(`   成功分析了 ${analyzeNewRes.data.totalAnalyzed} 个岗位`);

    // 4. 重新检查岗位数量
    console.log('\n4. 重新检查岗位状态...');
    const jobsRes2 = await axios.get(`${API_BASE}/jobs`);
    const jobs2 = jobsRes2.data;
    
    const statusCount2 = {
      '待分析': 0,
      '符合要求': 0,
      '不符合要求': 0,
      '待投递': 0,
      '已投递': 0
    };
    
    jobs2.forEach(job => {
      if (statusCount2[job.status] !== undefined) {
        statusCount2[job.status]++;
      }
    });
    
    console.log('   各状态数量:');
    Object.entries(statusCount2).forEach(([status, count]) => {
      console.log(`     ${status}: ${count}`);
    });

    // 5. 测试"使用新规则重新分析所有岗位"
    console.log('\n5. 测试"使用新规则重新分析所有岗位"...');
    const analyzeAllRes = await axios.post(`${API_BASE}/jobs/analyze-all?reanalyze=true`);
    console.log(`   成功分析了 ${analyzeAllRes.data.totalAnalyzed} 个岗位`);

    // 6. 再次检查岗位状态
    console.log('\n6. 最终检查岗位状态...');
    const jobsRes3 = await axios.get(`${API_BASE}/jobs`);
    const jobs3 = jobsRes3.data;
    
    const statusCount3 = {
      '待分析': 0,
      '符合要求': 0,
      '不符合要求': 0,
      '待投递': 0,
      '已投递': 0
    };
    
    jobs3.forEach(job => {
      if (statusCount3[job.status] !== undefined) {
        statusCount3[job.status]++;
      }
    });
    
    console.log('   各状态数量:');
    Object.entries(statusCount3).forEach(([status, count]) => {
      console.log(`     ${status}: ${count}`);
    });

    // 7. 显示前3个岗位的分析结果
    console.log('\n7. 前3个岗位的分析结果:');
    jobs3.slice(0, 3).forEach((job, index) => {
      console.log(`\n   ${index + 1}. ${job.companyName} - ${job.jobTitle}`);
      console.log(`      状态: ${job.status}`);
      console.log(`      匹配度: ${job.matchScore}`);
      console.log(`      可投递: ${job.canApply ? '是' : '否'}`);
      console.log(`      拒绝原因: ${job.rejectReasons || '无'}`);
      console.log(`      通过原因: ${job.passReasons || '无'}`);
    });

    console.log('\n=== 测试完成 ===');

  } catch (error) {
    console.error('\n❌ 测试失败:', error.message);
    if (error.response) {
      console.error('   响应状态:', error.response.status);
      console.error('   响应数据:', error.response.data);
    }
  }
}

testReanalysis();
