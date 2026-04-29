export class MatchingService {
  static TECHNICAL_KEYWORDS = [
    'Vue', 'Vue3', 'JavaScript', 'TypeScript', 'HTML', 'CSS',
    'Element Plus', 'Node.js', 'Express', 'Postman',
    '接口测试', '自动化测试', 'ERP', 'WMS'
  ]

  static JOB_DIRECTION_KEYWORDS = [
    '前端', 'Web', '测试', '软件测试', '测试开发'
  ]

  static calculateMatchScore(job, allowKeywords) {
    let score = 0
    const analysis = {
      bonusPoints: [],
      penaltyPoints: [],
      totalScore: 0,
      details: {}
    }

    const jobTitleLower = job.jobTitle.toLowerCase()
    const jdTextLower = (job.jdText || '').toLowerCase()

    const allowKeywordList = allowKeywords ? allowKeywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k) : []

    const matchedTitleKeywords = allowKeywordList.filter(keyword =>
      jobTitleLower.includes(keyword)
    )
    const titleKeywordScore = Math.min(matchedTitleKeywords.length * 10, 30)
    score += titleKeywordScore
    if (titleKeywordScore > 0) {
      analysis.bonusPoints.push(`岗位标题命中允许关键词: ${matchedTitleKeywords.join(', ')} (+${titleKeywordScore})`)
    }

    const matchedJdKeywords = allowKeywordList.filter(keyword =>
      jdTextLower.includes(keyword)
    )
    const jdKeywordScore = Math.min(matchedJdKeywords.length * 5, 30)
    score += jdKeywordScore
    if (jdKeywordScore > 0) {
      analysis.bonusPoints.push(`JD命中允许关键词: ${matchedJdKeywords.join(', ')} (+${jdKeywordScore})`)
    }

    const matchedTechnicalKeywords = this.TECHNICAL_KEYWORDS.filter(keyword =>
      jdTextLower.includes(keyword.toLowerCase())
    )
    const technicalScore = Math.min(matchedTechnicalKeywords.length * 5, 20)
    score += technicalScore
    if (technicalScore > 0) {
      analysis.bonusPoints.push(`技术关键词匹配: ${matchedTechnicalKeywords.join(', ')} (+${technicalScore})`)
    }

    const matchedDirectionKeywords = this.JOB_DIRECTION_KEYWORDS.filter(keyword =>
      jobTitleLower.includes(keyword)
    )
    const directionScore = Math.min(matchedDirectionKeywords.length * 10, 20)
    score += directionScore
    if (directionScore > 0) {
      analysis.bonusPoints.push(`岗位方向匹配: ${matchedDirectionKeywords.join(', ')} (+${directionScore})`)
    }

    if ((job.jdText || '').length >= 50) {
      score += 0
    } else {
      const penalty = 20
      score -= penalty
      analysis.penaltyPoints.push(`JD内容太短（${(job.jdText || '').length}字），少于50字 (-${penalty})`)
    }

    const finalScore = Math.max(0, Math.min(100, score))
    analysis.totalScore = finalScore
    analysis.details = {
      matchedTitleKeywords,
      matchedJdKeywords,
      matchedTechnicalKeywords,
      matchedDirectionKeywords,
      jdLength: (job.jdText || '').length
    }

    return {
      score: finalScore,
      analysis
    }
  }

  static checkBlockedKeywords(job, blockKeywords) {
    if (!blockKeywords) return { hasBlocked: false, blockedKeywords: [] }

    const blockKeywordList = blockKeywords.split(',').map(k => k.trim().toLowerCase()).filter(k => k)
    const jobTitleLower = job.jobTitle.toLowerCase()
    const jdTextLower = (job.jdText || '').toLowerCase()

    const blockedKeywords = blockKeywordList.filter(keyword =>
      jobTitleLower.includes(keyword) || jdTextLower.includes(keyword)
    )

    return {
      hasBlocked: blockedKeywords.length > 0,
      blockedKeywords
    }
  }

  static checkBlockedCompanies(job, blockCompanies) {
    if (!blockCompanies) return { hasBlocked: false, blockedCompanies: [] }

    const blockCompanyList = blockCompanies.split(',').map(k => k.trim().toLowerCase()).filter(k => k)
    const companyNameLower = job.companyName.toLowerCase()

    const blockedCompanies = blockCompanyList.filter(keyword =>
      companyNameLower.includes(keyword)
    )

    return {
      hasBlocked: blockedCompanies.length > 0,
      blockedCompanies
    }
  }

  static checkCityAllowed(job, allowCities) {
    if (!allowCities) return { allowed: true, reason: '未设置城市限制' }

    const cityList = allowCities.split(',').map(c => c.trim()).filter(c => c)
    const jobCity = job.city || ''

    const isAllowed = cityList.some(city =>
      jobCity.includes(city) || city.includes(jobCity)
    )

    return {
      allowed: isAllowed,
      jobCity,
      allowedCities: cityList
    }
  }

  static checkDuplicateApplication(job, existingApplications) {
    const hasApplied = existingApplications.some(app =>
      app.jobId === job.id && app.status !== 'rejected'
    )

    return {
      isDuplicate: hasApplied,
      existingApplication: existingApplications.find(app => app.jobId === job.id)
    }
  }

  static checkDailyLimit(existingApplications, dailyMaxApply) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todayApplications = existingApplications.filter(app =>
      new Date(app.appliedAt) >= today
    )

    return {
      exceeded: todayApplications.length >= dailyMaxApply,
      todayCount: todayApplications.length,
      maxAllowed: dailyMaxApply
    }
  }

  static checkPlatformLimit(existingApplications, platform, platformMaxApply) {
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const todayPlatformApps = existingApplications.filter(app =>
      app.job &&
      app.job.platform === platform &&
      new Date(app.appliedAt) >= today
    )

    return {
      exceeded: todayPlatformApps.length >= platformMaxApply,
      todayCount: todayPlatformApps.length,
      maxAllowed: platformMaxApply
    }
  }

  static analyzeJob(job, rule, existingApplications = []) {
    const { score, analysis } = this.calculateMatchScore(job, rule.allowKeywords)

    const blockResult = this.checkBlockedKeywords(job, rule.blockKeywords)
    if (blockResult.hasBlocked) {
      analysis.penaltyPoints.push(`命中屏蔽关键词: ${blockResult.blockedKeywords.join(', ')} (-30)`)
    }

    const companyResult = this.checkBlockedCompanies(job, rule.blockCompanies)
    if (companyResult.hasBlocked) {
      analysis.penaltyPoints.push(`公司命中黑名单: ${companyResult.blockedCompanies.join(', ')} (-40)`)
    }

    const cityResult = this.checkCityAllowed(job, rule.allowCities)

    const duplicateResult = this.checkDuplicateApplication(job, existingApplications)

    const dailyLimitResult = this.checkDailyLimit(existingApplications, rule.dailyMaxApply)

    const platformLimitResult = this.checkPlatformLimit(
      existingApplications,
      job.platform,
      rule.platformMaxApply
    )

    let finalScore = score
    if (blockResult.hasBlocked) finalScore = Math.max(0, finalScore - 30)
    if (companyResult.hasBlocked) finalScore = Math.max(0, finalScore - 40)

    const rejectReasons = []
    const passReasons = []

    if (!rule.autoApplyEnabled) {
      rejectReasons.push('自动投递未开启')
    }

    if (finalScore < rule.minMatchScore) {
      rejectReasons.push(`匹配度 ${finalScore} 低于最低要求 ${rule.minMatchScore}`)
    } else {
      passReasons.push(`匹配度达到要求 (${finalScore} >= ${rule.minMatchScore})`)
    }

    if (!cityResult.allowed) {
      rejectReasons.push(`城市 "${job.city || '未填写'}" 不在允许列表中`)
    } else {
      passReasons.push('城市符合要求')
    }

    if (blockResult.hasBlocked) {
      rejectReasons.push(`命中屏蔽关键词: ${blockResult.blockedKeywords.join(', ')}`)
    } else {
      passReasons.push('未命中屏蔽关键词')
    }

    if (companyResult.hasBlocked) {
      rejectReasons.push(`公司命中黑名单关键词: ${companyResult.blockedCompanies.join(', ')}`)
    } else {
      passReasons.push('公司未命中黑名单')
    }

    if (dailyLimitResult.exceeded) {
      rejectReasons.push(`今日投递数量已达上限 (${dailyLimitResult.todayCount}/${dailyLimitResult.maxAllowed})`)
    } else {
      passReasons.push(`未超过今日投递上限 (${dailyLimitResult.todayCount}/${dailyLimitResult.maxAllowed})`)
    }

    if (platformLimitResult.exceeded) {
      rejectReasons.push(`该平台今日投递已达上限 (${platformLimitResult.todayCount}/${platformLimitResult.maxAllowed})`)
    } else {
      passReasons.push(`未超过平台投递上限 (${platformLimitResult.todayCount}/${platformLimitResult.maxAllowed})`)
    }

    if (duplicateResult.isDuplicate) {
      rejectReasons.push('该岗位已投递过')
    } else {
      passReasons.push('未发现重复投递')
    }

    if (job.status === '已投递') {
      rejectReasons.push('该岗位已投递')
    }

    const canApply = rejectReasons.length === 0 && rule.autoApplyEnabled

    let newStatus = '待分析'
    if (canApply) {
      newStatus = '符合要求'
    } else if (rejectReasons.length > 0) {
      newStatus = '不符合要求'
    }

    return {
      jobId: job.id,
      matchScore: finalScore,
      canApply,
      status: newStatus,
      analyzeResult: JSON.stringify(analysis),
      rejectReasons: rejectReasons.join('; '),
      passReasons: passReasons.join('; '),
      analysis,
      checks: {
        blockKeywords: blockResult,
        blockCompanies: companyResult,
        cityAllowed: cityResult,
        duplicate: duplicateResult,
        dailyLimit: dailyLimitResult,
        platformLimit: platformLimitResult
      }
    }
  }
}
