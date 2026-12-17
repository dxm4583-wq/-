export type ContractStatus =
  | '草稿'
  | '待审批'
  | '待签署'
  | '生效中'
  | '正常履约'
  | '履约预警'
  | '违约终止'
  | '提前终止'
  | '已完成'
  | '已到期'

export type PerformanceStatus = '正常' | '预警' | '异常'
export type BenefitState = '待发放' | '已发放' | '已冻结' | '发放失败'

export interface Institution {
  id: string
  name: string
  shortName: string
  city: string
  cityTier?: 'T1' | 'T2' | 'T3'
  businessCategory?: '医美' | '口腔'
  level: 'S' | 'A' | 'B'
  bd: string
  contact: string
  phone: string
}

export interface Contract {
  id: string
  institutionId: string
  year: number
  tier: '旗舰' | '卓越' | '成长'
  amount: number
  target: number
  benefitAmount: number
  startDate: string
  endDate: string
  signDeadline: string
  status: ContractStatus
  planId: string
  createdAt: string
  consecutiveLow: number
  signedAt?: string
  signingRecord?: ContractSigningRecord
  terminatedAt?: string
  signNature?: '单店签约' | '集团统签'
  signType?: '新签' | '升框' | '降框' | '不可抗力' | '换签' | '续约'
  applyType?: '标准' | '特殊'
  durationMonths?: number
  frameBand?: string
  bonusRate?: number
  targetRate?: number
  groupId?: string
  groupName?: string
  groupBonusCoefficient?: number
  specialReason?: string
  additionalTerms?: string
  attachments?: string[]
}

export interface ContractSigningRecord {
  signerName: string
  signerPhone: string
  signerRole: string
  method: '手写签名' | '企业电子章'
  verificationPassed: boolean
  signatureSummary: string
  device: string
  ip: string
  signedAt: string
  effectiveDate: string
}

export interface MonthlyPerformance {
  id: string
  contractId: string
  institutionId: string
  year: number
  month: number
  target: number
  actual: number
  rate: number
  status: PerformanceStatus
  consecutiveLow: number
}

export interface BenefitDefinition {
  id: string
  name: string
  type: string
  unit: string
  enabled: boolean
  scope: string
  description: string
}

export interface BenefitPlan {
  id: string
  contractId: string
  institutionId: string
  benefitId: string
  name: string
  type: string
  plannedAmount: number
  actualAmount: number
  plannedDate: string
  condition: string
  state: BenefitState
}

export interface BenefitRecord {
  id: string
  batchNo: string
  planId: string
  institutionId: string
  name: string
  amount: number
  issuedAt: string
  operator: string
  result: '成功' | '失败'
  failureReason?: string
}

export interface Warning {
  id: string
  institutionId: string
  contractId: string
  type: string
  level: '高' | '中' | '低'
  title: string
  detail: string
  status: '待处理' | '跟进中' | '已完成'
  owner: string
  createdAt: string
  note?: string
}

export interface Penalty {
  id: string
  institutionId: string
  contractId: string
  reason: string
  status: '待判定' | '待执行' | '执行中' | '已终止' | '已解除'
  triggeredAt: string
  executedAt?: string
  operator?: string
  frozen: boolean
  terminated: boolean
}

export type ApprovalStatus = '待审批' | '审批中' | '已通过' | '已驳回' | '已撤回'
export type ApprovalStepStatus = '等待中' | '待处理' | '已通过' | '已驳回' | '已转交' | '待签署' | '已签署'

export interface ApprovalStep {
  id: string
  role: '发起人' | '大区负责人' | '部门负责人' | '年框策略审批人' | '机构确认'
  operator: string
  status: ApprovalStepStatus
  opinion?: string
  handledAt?: string
  order: number
}

export interface Approval {
  id: string
  bizType: '合同' | '变更' | '终止'
  bizId: string
  institutionId: string
  applicant: string
  status: ApprovalStatus
  submittedAt: string
  approver?: string
  reason?: string
  year?: number
  applyType?: '标准' | '特殊'
  urgency?: '普通' | '紧急'
  currentStep?: number
  steps?: ApprovalStep[]
  updatedAt?: string
  transferNote?: string
}

export interface ChangeRecord {
  id: string
  contractId: string
  institutionId: string
  field: string
  before: string
  after: string
  reason: string
  applicant: string
  approver?: string
  status: '待审批' | '已通过' | '已驳回'
  createdAt: string
}

export interface Renewal {
  id: string
  contractId: string
  institutionId: string
  targetYear: number
  recommendedTier: Contract['tier']
  status: '待评估' | '已发起' | '已完成'
  createdAt: string
}

export interface OperationLog {
  id: string
  bizType: string
  bizId: string
  action: string
  detail: string
  operator: string
  createdAt: string
}

export interface Scheme {
  id: string
  name: string
  year: number
  tier: Contract['tier']
  amount: number
  target: number
  monthlyMinimum: number
  benefitAmount: number
  issueRule: string
  penaltyRule: string
  enabled: boolean
}

export interface PenaltyRule {
  id: string
  name: string
  months: number
  rate: number
  terminate: boolean
  stopBenefits: boolean
  freezeBenefits: boolean
  manualReview: boolean
  effectiveDate: string
  enabled: boolean
}
