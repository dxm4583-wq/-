import type {
  Approval,
  ApprovalStep,
  BenefitDefinition,
  BenefitPlan,
  Contract,
  Institution,
  MonthlyPerformance,
  OperationLog,
  Penalty,
  PenaltyRule,
  Renewal,
  Scheme,
  Warning,
} from './types'

const institutionSeed = [
  ['北京联合丽格第一医疗美容医院', '联合丽格', '北京', '周婧'],
  ['上海艺星医疗美容医院', '上海艺星', '上海', '陈沐'],
  ['广州曙光医学美容医院', '广州曙光', '广州', '林然'],
  ['深圳鹏爱医疗美容医院', '深圳鹏爱', '深圳', '顾昕'],
  ['杭州维多利亚医疗美容医院', '杭州维多利亚', '杭州', '赵源'],
  ['成都米兰柏羽医学美容医院', '米兰柏羽', '成都', '叶晴'],
  ['重庆华美整形外科医院', '重庆华美', '重庆', '唐溪'],
  ['武汉美莱医疗美容医院', '武汉美莱', '武汉', '周婧'],
  ['南京华韩奇致美容医院', '华韩奇致', '南京', '陈沐'],
  ['西安国际医学中心整形医院', '西安国际医学', '西安', '林然'],
  ['长沙亚韩医学美容医院', '长沙亚韩', '长沙', '顾昕'],
  ['郑州集美美容医院', '郑州集美', '郑州', '赵源'],
  ['青岛博士医学美容医院', '青岛博士', '青岛', '叶晴'],
  ['苏州美贝尔美容医院', '苏州美贝尔', '苏州', '唐溪'],
  ['天津伊美尔医疗整形美容医院', '天津伊美尔', '天津', '周婧'],
  ['济南海峡美容整形医院', '济南海峡', '济南', '陈沐'],
  ['合肥壹加壹美容医院', '合肥壹加壹', '合肥', '林然'],
  ['福州海峡美容医院', '福州海峡', '福州', '顾昕'],
  ['厦门薇格整形外科门诊部', '厦门薇格', '厦门', '赵源'],
  ['昆明吴氏嘉美美容医院', '吴氏嘉美', '昆明', '叶晴'],
  ['沈阳杏林整形外科医院', '沈阳杏林', '沈阳', '唐溪'],
  ['宁波珈禾整形专科医院', '宁波珈禾', '宁波', '周婧'],
] as const

export const institutions: Institution[] = institutionSeed.map((item, index) => ({
  id: `INS-${String(index + 1).padStart(4, '0')}`,
  name: item[0],
  shortName: item[1],
  city: item[2],
  cityTier: index < 8 ? 'T1' : index < 17 ? 'T2' : 'T3',
  businessCategory: index % 5 === 0 ? '口腔' : '医美',
  bd: item[3],
  level: index < 6 ? 'S' : index < 15 ? 'A' : 'B',
  contact: `${['王', '李', '张', '刘', '许'][index % 5]}经理`,
  phone: `13${(index % 8) + 1}****${String(2180 + index * 137).slice(-4)}`,
}))

const tiers: Contract['tier'][] = ['旗舰', '卓越', '成长']
const statusByIndex: Contract['status'][] = [
  '正常履约', '正常履约', '履约预警', '违约终止', '生效中', '正常履约',
  '履约预警', '正常履约', '违约终止', '正常履约', '履约预警', '正常履约',
  '生效中', '正常履约', '履约预警', '正常履约', '提前终止', '正常履约',
  '履约预警', '正常履约', '待签署', '待审批',
]

const contracts2026: Contract[] = institutions.map((institution, index) => {
  const tier = tiers[index % 3]
  const amount = tier === '旗舰' ? 1800000 + index * 30000 : tier === '卓越' ? 1080000 + index * 24000 : 600000 + index * 18000
  const status = statusByIndex[index]
  return {
    id: `HT-2026-${String(index + 1).padStart(4, '0')}`,
    institutionId: institution.id,
    year: 2026,
    tier,
    amount,
    target: Math.round(amount * 1.7),
    benefitAmount: Math.round(amount * 0.16),
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    signDeadline: index === 20 ? '2026-12-31T23:59:59+08:00' : '2026-01-15T23:59:59+08:00',
    status,
    planId: `SCH-${(index % 3) + 1}`,
    createdAt: `2026-01-${String((index % 22) + 1).padStart(2, '0')}`,
    signedAt: ['待审批', '待签署'].includes(status) ? undefined : '2026-01-28',
    terminatedAt: status.includes('终止') ? '2026-10-12' : undefined,
    consecutiveLow: status === '违约终止' ? 3 : status === '履约预警' ? (index % 2) + 1 : 0,
    signNature: index % 6 === 0 ? '集团统签' : '单店签约',
    signType: index % 7 === 0 ? '升框' : '续约',
    applyType: index % 9 === 0 ? '特殊' : '标准',
    durationMonths: 12,
    frameBand: tier === '旗舰' ? '180万以上' : tier === '卓越' ? '100~180万' : '50~100万',
    bonusRate: tier === '旗舰' ? 18 : tier === '卓越' ? 16 : 14,
    targetRate: 170,
    attachments: ['营业执照.pdf', '电子签约授权书.pdf'],
  }
})

const contract2027Status: Contract['status'][] = ['草稿', '待审批', '待审批', '待审批', '待签署', '生效中']
const contracts2027: Contract[] = institutions.slice(0, 6).map((institution, index) => {
  const tier = tiers[index % 3]
  const amount = tier === '旗舰' ? 2000000 : tier === '卓越' ? 1200000 : 720000
  const status = contract2027Status[index]
  return {
    id: `HT-2027-${String(index + 1).padStart(4, '0')}`,
    institutionId: institution.id,
    year: 2027,
    tier,
    amount,
    target: Math.round(amount * 1.72),
    benefitAmount: Math.round(amount * (tier === '旗舰' ? .18 : tier === '卓越' ? .16 : .14)),
    startDate: '2027-01-01',
    endDate: '2027-12-31',
    signDeadline: index === 4 ? '2027-01-31T23:59:59+08:00' : '2027-01-15T23:59:59+08:00',
    status,
    planId: `SCH-2027-${(index % 3) + 1}`,
    createdAt: `2026-12-${String(10 + index).padStart(2, '0')}`,
    signedAt: status === '生效中' ? '2026-12-16 11:20:00' : undefined,
    consecutiveLow: 0,
    signNature: index === 1 ? '集团统签' : '单店签约',
    signType: index < 2 ? '续约' : index === 2 ? '升框' : '新签',
    applyType: index === 2 ? '特殊' : '标准',
    durationMonths: 12,
    frameBand: tier === '旗舰' ? '200万以上' : tier === '卓越' ? '100~200万' : '50~100万',
    bonusRate: tier === '旗舰' ? 18 : tier === '卓越' ? 16 : 14,
    targetRate: 172,
    groupId: index === 1 ? 'GRP-2027-0068' : undefined,
    groupName: index === 1 ? '艺星医疗美容集团' : undefined,
    groupBonusCoefficient: index === 1 ? 1.08 : undefined,
    specialReason: index === 2 ? '机构新院区开业，申请按旗舰档位配置联合营销资源。' : undefined,
    attachments: ['营业执照.pdf', index === 1 ? '集团统签证明.pdf' : '电子签约授权书.pdf'],
  }
})

export const contracts: Contract[] = [...contracts2027, ...contracts2026]

export const monthlyPerformances: MonthlyPerformance[] = contracts.flatMap((contract, ci) => {
  const monthlyTarget = Math.round(contract.target / 12)
  let consecutiveLow = 0
  return Array.from({ length: 12 }, (_, mi) => {
    const month = mi + 1
    const future = contract.year === 2027 || month > 12
    let factor = 0.94 + (((ci * 13 + month * 7) % 31) / 100)
    if (contract.status === '违约终止' && month >= 7 && month <= 9) factor = 0.55 + (month % 2) * 0.08
    if (contract.status === '履约预警' && month >= 9) factor = 0.72 + (ci % 4) * 0.06
    if (contract.status === '提前终止' && month > 8) factor = 0
    const actual = future ? 0 : Math.round(monthlyTarget * factor)
    const rate = future ? 0 : Math.round((actual / monthlyTarget) * 1000) / 10
    const status = future ? '正常' : rate >= 100 ? '正常' : rate >= 80 ? '预警' : '异常'
    consecutiveLow = status === '异常' ? consecutiveLow + 1 : 0
    return {
      id: `PER-${ci + 1}-${month}`,
      contractId: contract.id,
      institutionId: contract.institutionId,
      year: contract.year,
      month,
      target: monthlyTarget,
      actual,
      rate,
      status,
      consecutiveLow,
    }
  })
})

export const benefitDefinitions: BenefitDefinition[] = [
  { id: 'BEN-1', name: '广告体验金', type: '资金类', unit: '元', enabled: true, scope: '全部梯度', description: '用于新氧站内广告投放抵扣' },
  { id: 'BEN-2', name: '搜索流量加权', type: '流量类', unit: '天', enabled: true, scope: '旗舰/卓越', description: '核心品类搜索流量加权' },
  { id: 'BEN-3', name: '首页资源位', type: '资源位', unit: '次', enabled: true, scope: '旗舰', description: '城市频道首页焦点资源位' },
  { id: 'BEN-4', name: '营销活动补贴', type: '补贴类', unit: '元', enabled: true, scope: '全部梯度', description: '平台大促联合营销补贴' },
  { id: 'BEN-5', name: '专属运营服务', type: '服务类', unit: '月', enabled: true, scope: '旗舰/卓越', description: '专属运营诊断及月度复盘' },
]

export const benefitPlans: BenefitPlan[] = contracts.flatMap((contract, index) =>
  [1, 4, contract.tier === '旗舰' ? 3 : 2].map((benefitNo, bi) => {
    const def = benefitDefinitions[benefitNo - 1]
    const frozen = contract.status.includes('终止') && bi > 0
    const issued = bi === 0 && !['待审批', '待签署'].includes(contract.status)
    const plannedAmount = Math.round(contract.benefitAmount * ([0.55, 0.25, 0.2][bi] ?? 0.2))
    return {
      id: `BPL-${index + 1}-${bi + 1}`,
      contractId: contract.id,
      institutionId: contract.institutionId,
      benefitId: def.id,
      name: def.name,
      type: def.type,
      plannedAmount,
      actualAmount: issued ? plannedAmount : 0,
      plannedDate: `${contract.year}-${String(2 + bi * 4).padStart(2, '0')}-15`,
      condition: bi === 0 ? '合同生效' : '累计履约率 >= 90%',
      state: frozen ? '已冻结' : issued ? '已发放' : '待发放',
    }
  }),
)

export const warnings: Warning[] = contracts
  .filter((item) => item.status === '履约预警' || item.status === '违约终止')
  .map((contract, index) => ({
    id: `WAR-${String(index + 1).padStart(4, '0')}`,
    institutionId: contract.institutionId,
    contractId: contract.id,
    type: contract.consecutiveLow >= 3 ? '连续3个月不达标' : contract.consecutiveLow === 2 ? '连续2个月不达标' : '当月低履约',
    level: contract.consecutiveLow >= 3 ? '高' : contract.consecutiveLow === 2 ? '中' : '低',
    title: contract.consecutiveLow >= 3 ? '已触发年度违约规则' : '月度广告消耗低于计划',
    detail: `近${Math.max(contract.consecutiveLow, 1)}个月履约表现持续低于标准，请及时跟进投放计划。`,
    status: contract.status === '违约终止' ? '已完成' : index % 2 ? '跟进中' : '待处理',
    owner: institutions.find((item) => item.id === contract.institutionId)?.bd ?? '未分配',
    createdAt: `2026-10-${String(index + 3).padStart(2, '0')} 09:30`,
  }))

export const penalties: Penalty[] = contracts
  .filter((item) => item.consecutiveLow >= 2 || item.status.includes('终止'))
  .map((contract, index) => ({
    id: `PEN-${String(index + 1).padStart(4, '0')}`,
    institutionId: contract.institutionId,
    contractId: contract.id,
    reason: contract.consecutiveLow >= 3 ? '连续3个月履约率低于80%' : contract.status === '提前终止' ? '机构申请提前解约' : '连续低履约待人工判定',
    status: contract.status === '违约终止' ? '已终止' : contract.status === '提前终止' ? '已终止' : index % 2 ? '待执行' : '待判定',
    triggeredAt: `2026-10-${String(index + 4).padStart(2, '0')} 10:00`,
    executedAt: contract.status.includes('终止') ? '2026-10-12 14:20' : undefined,
    operator: contract.status.includes('终止') ? '系统管理员' : undefined,
    frozen: contract.status.includes('终止'),
    terminated: contract.status.includes('终止'),
  }))

const approvalSteps = (contract: Contract, index: number): ApprovalStep[] => {
  const applicant = institutions.find((item) => item.id === contract.institutionId)?.bd ?? 'BD'
  return [
    { id: `${contract.id}-STEP-1`, role: '发起人', operator: applicant, status: '已通过', opinion: '资料已核验，提交年框审批。', handledAt: `2026-12-${String(10 + index).padStart(2, '0')} 09:20`, order: 0 },
    { id: `${contract.id}-STEP-2`, role: '大区负责人', operator: ['赵妍', '孙岩', '李安'][index % 3], status: index === 0 ? '待处理' : '已通过', opinion: index === 0 ? undefined : '区域预算与机构经营情况符合申请条件。', handledAt: index === 0 ? undefined : `2026-12-${String(11 + index).padStart(2, '0')} 11:15`, order: 1 },
    { id: `${contract.id}-STEP-3`, role: '部门负责人', operator: ['张文娟', '范唯', '陈序'][index % 3], status: index === 1 ? '待处理' : index === 0 ? '等待中' : '已通过', opinion: index > 1 ? '同意年度合作方案。' : undefined, handledAt: index > 1 ? `2026-12-${String(12 + index).padStart(2, '0')} 14:08` : undefined, order: 2 },
    { id: `${contract.id}-STEP-4`, role: '年框策略审批人', operator: '策略管理员', status: index === 2 ? '待处理' : '等待中', order: 3 },
    { id: `${contract.id}-STEP-5`, role: '机构确认', operator: '机构签署人', status: '等待中', order: 4 },
  ]
}

export const approvals: Approval[] = contracts
  .filter((item) => item.status === '待审批')
  .map((contract, index) => ({
    id: `APR-${contract.year}-${String(index + 1).padStart(4, '0')}`,
    bizType: '合同',
    bizId: contract.id,
    institutionId: contract.institutionId,
    applicant: institutions.find((item) => item.id === contract.institutionId)?.bd ?? 'BD',
    status: index ? '审批中' : '待审批',
    submittedAt: `2026-12-${String(10 + index).padStart(2, '0')} 09:20`,
    year: contract.year,
    applyType: contract.applyType ?? '标准',
    urgency: index === 2 ? '紧急' : '普通',
    currentStep: Math.min(index + 1, 3),
    steps: approvalSteps(contract, index),
    updatedAt: `2026-12-${String(12 + index).padStart(2, '0')} 14:08`,
  }))

export const renewals: Renewal[] = contracts.slice(0, 8).map((contract, index) => ({
  id: `REN-${index + 1}`,
  contractId: contract.id,
  institutionId: contract.institutionId,
  targetYear: 2027,
  recommendedTier: index % 3 === 0 ? '旗舰' : contract.tier,
  status: index < 2 ? '已发起' : '待评估',
  createdAt: `2026-10-${String(index + 10).padStart(2, '0')}`,
}))

export const schemes: Scheme[] = [
  { id: 'SCH-1', name: '旗舰共赢计划', year: 2026, tier: '旗舰', amount: 1800000, target: 3060000, monthlyMinimum: 255000, benefitAmount: 288000, issueRule: '季度达标后发放', penaltyRule: '连续3月低于80%终止', enabled: true },
  { id: 'SCH-2', name: '卓越增长计划', year: 2026, tier: '卓越', amount: 1080000, target: 1836000, monthlyMinimum: 153000, benefitAmount: 172800, issueRule: '半年度达标后发放', penaltyRule: '连续3月低于80%终止', enabled: true },
  { id: 'SCH-3', name: '成长加速计划', year: 2026, tier: '成长', amount: 600000, target: 1020000, monthlyMinimum: 85000, benefitAmount: 96000, issueRule: '合同生效及年度达标', penaltyRule: '连续3月低于80%终止', enabled: true },
  { id: 'SCH-2027-1', name: '2027旗舰共赢计划', year: 2027, tier: '旗舰', amount: 2000000, target: 3440000, monthlyMinimum: 286667, benefitAmount: 360000, issueRule: '合同生效及季度达标后发放', penaltyRule: '连续3月低于80%终止', enabled: true },
  { id: 'SCH-2027-2', name: '2027卓越增长计划', year: 2027, tier: '卓越', amount: 1200000, target: 2064000, monthlyMinimum: 172000, benefitAmount: 192000, issueRule: '合同生效及半年度达标后发放', penaltyRule: '连续3月低于80%终止', enabled: true },
  { id: 'SCH-2027-3', name: '2027成长加速计划', year: 2027, tier: '成长', amount: 720000, target: 1238400, monthlyMinimum: 103200, benefitAmount: 100800, issueRule: '合同生效及年度达标后发放', penaltyRule: '连续3月低于80%终止', enabled: true },
]

export const penaltyRules: PenaltyRule[] = [
  { id: 'RULE-1', name: '年度策略连续低履约规则', months: 3, rate: 80, terminate: true, stopBenefits: true, freezeBenefits: true, manualReview: true, effectiveDate: '2026-01-01', enabled: true },
  { id: 'RULE-2', name: '月度预警规则', months: 1, rate: 90, terminate: false, stopBenefits: false, freezeBenefits: false, manualReview: false, effectiveDate: '2026-01-01', enabled: true },
  { id: 'RULE-2027-1', name: '2027年度策略连续低履约规则', months: 3, rate: 80, terminate: true, stopBenefits: true, freezeBenefits: true, manualReview: true, effectiveDate: '2027-01-01', enabled: true },
]

export const operationLogs: OperationLog[] = contracts.slice(0, 10).map((contract, index) => ({
  id: `LOG-${index + 1}`,
  bizType: '合同',
  bizId: contract.id,
  action: index % 2 ? '合同生效' : '合同签署',
  detail: `合同 ${contract.id} ${index % 2 ? '完成平台生效' : '完成电子签署'}`,
  operator: index % 2 ? '系统' : institutions[index].bd,
  createdAt: `2026-01-${String(index + 2).padStart(2, '0')} 10:30`,
}))

export const initialData = {
  institutions,
  contracts,
  monthlyPerformances,
  benefitDefinitions,
  benefitPlans,
  benefitRecords: [],
  warnings,
  penalties,
  approvals,
  changes: [],
  renewals,
  operationLogs,
  schemes,
  penaltyRules,
}
