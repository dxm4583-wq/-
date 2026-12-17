import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { initialData } from './mock'
import type {
  Approval,
  BenefitDefinition,
  BenefitPlan,
  BenefitRecord,
  ChangeRecord,
  Contract,
  ContractSigningRecord,
  Institution,
  MonthlyPerformance,
  OperationLog,
  Penalty,
  PenaltyRule,
  Renewal,
  Scheme,
  Warning,
} from './types'

export interface AppState {
  institutions: Institution[]
  contracts: Contract[]
  monthlyPerformances: MonthlyPerformance[]
  benefitDefinitions: BenefitDefinition[]
  benefitPlans: BenefitPlan[]
  benefitRecords: BenefitRecord[]
  warnings: Warning[]
  penalties: Penalty[]
  approvals: Approval[]
  changes: ChangeRecord[]
  renewals: Renewal[]
  operationLogs: OperationLog[]
  schemes: Scheme[]
  penaltyRules: PenaltyRule[]
  selectedYear: number
  setSelectedYear: (year: number) => void
  submitContract: (contract: Contract) => void
  submitAnnualApplication: (contract: Contract, approval: Approval) => void
  updateContract: (id: string, patch: Partial<Contract>) => void
  signContract: (id: string, record: ContractSigningRecord) => boolean
  voidContract: (id: string) => void
  decideApproval: (id: string, passed: boolean, reason?: string) => void
  advanceApproval: (id: string, opinion?: string) => void
  rejectApproval: (id: string, reason: string) => void
  transferApproval: (id: string, operator: string, note: string) => void
  saveScheme: (scheme: Scheme) => void
  saveBenefitDefinition: (benefit: BenefitDefinition) => void
  issueBenefits: (ids: string[]) => void
  freezeBenefit: (id: string) => void
  resolveWarning: (id: string, note: string) => void
  followWarning: (id: string, note: string) => void
  executePenalty: (id: string) => void
  releasePenalty: (id: string) => void
  savePenaltyRule: (rule: PenaltyRule) => void
  submitChange: (change: ChangeRecord) => void
  decideChange: (id: string, passed: boolean, reason?: string) => void
  terminateContract: (id: string, type: '正常到期' | '违约终止' | '提前解约', reason: string) => void
  startRenewal: (id: string) => void
  resetDemo: () => void
}

const now = () => new Date().toLocaleString('zh-CN', { hour12: false })
const log = (bizType: string, bizId: string, action: string, detail: string, operator = '策略管理员'): OperationLog => ({
  id: `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  bizType,
  bizId,
  action,
  detail,
  operator,
  createdAt: now(),
})

const createBenefitPlans = (
  contract: Contract,
  definitions: BenefitDefinition[],
  existingPlans: BenefitPlan[],
): BenefitPlan[] => existingPlans.some((item) => item.contractId === contract.id)
  ? []
  : definitions.slice(0, 3).map((def, index) => ({
      id: `BPL-${Date.now()}-${index}`,
      contractId: contract.id,
      institutionId: contract.institutionId,
      benefitId: def.id,
      name: def.name,
      type: def.type,
      plannedAmount: Math.round(contract.benefitAmount * [0.55, 0.25, 0.2][index]),
      actualAmount: 0,
      plannedDate: `${contract.year}-${String(2 + index * 4).padStart(2, '0')}-15`,
      condition: index === 0 ? '合同生效' : '累计履约率 >= 90%',
      state: '待发放',
    }))

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      ...initialData,
      selectedYear: 2026,
      setSelectedYear: (selectedYear) => set({ selectedYear }),
      submitContract: (contract) => set((state) => ({
        contracts: [contract, ...state.contracts.filter((item) => item.id !== contract.id)],
        approvals: [{
          id: `APR-${Date.now()}`,
          bizType: '合同',
          bizId: contract.id,
          institutionId: contract.institutionId,
          applicant: state.institutions.find((item) => item.id === contract.institutionId)?.bd ?? '当前用户',
          status: '待审批',
          submittedAt: now(),
        }, ...state.approvals],
        operationLogs: [log('合同', contract.id, '提交审批', `合同 ${contract.id} 已提交审批`), ...state.operationLogs],
      })),
      submitAnnualApplication: (contract, approval) => set((state) => ({
        contracts: [contract, ...state.contracts.filter((item) => item.id !== contract.id)],
        approvals: [approval, ...state.approvals.filter((item) => item.id !== approval.id)],
        operationLogs: [
          log('合同', contract.id, 'App提交年框申请', `${contract.year}年${contract.signType ?? '年框'}申请已提交多节点审批`, approval.applicant),
          ...state.operationLogs,
        ],
      })),
      updateContract: (id, patch) => set((state) => ({
        contracts: state.contracts.map((item) => item.id === id ? { ...item, ...patch } : item),
        operationLogs: [log('合同', id, '编辑合同', '合同基础信息已更新'), ...state.operationLogs],
      })),
      signContract: (id, record) => {
        const current = get()
        const contract = current.contracts.find((item) => item.id === id)
        const signDeadline = contract?.signDeadline ?? (contract ? `${contract.endDate}T23:59:59+08:00` : '')
        if (
          !contract
          || contract.status !== '待签署'
          || contract.signingRecord
          || !signDeadline
          || new Date().getTime() > new Date(signDeadline).getTime()
        ) return false
        const hasSigningLog = current.operationLogs.some((item) => item.bizId === id && item.action === '合同签署')
        set({
          contracts: current.contracts.map((item) => item.id === id ? {
            ...item,
            status: '生效中',
            signedAt: record.signedAt,
            signingRecord: record,
          } : item),
          operationLogs: hasSigningLog ? current.operationLogs : [
            log('合同', id, '合同签署', `${record.signerName}以${record.method}完成电子签署，身份验证已通过`, record.signerName),
            ...current.operationLogs,
          ],
        })
        return true
      },
      voidContract: (id) => set((state) => ({
        contracts: state.contracts.map((item) => item.id === id ? { ...item, status: '提前终止', terminatedAt: now().slice(0, 10) } : item),
        approvals: state.approvals.filter((item) => item.bizId !== id || item.status !== '待审批'),
        operationLogs: [log('合同', id, '合同作废', `合同 ${id} 已作废`), ...state.operationLogs],
      })),
      decideApproval: (id, passed, reason) => set((state) => {
        const approval = state.approvals.find((item) => item.id === id)
        if (!approval) return state
        const contract = state.contracts.find((item) => item.id === approval.bizId)
        const newPlans: BenefitPlan[] = passed && contract
          ? createBenefitPlans(contract, state.benefitDefinitions, state.benefitPlans)
          : []
        return {
          approvals: state.approvals.map((item) => item.id === id ? {
            ...item,
            status: passed ? '已通过' : '已驳回',
            approver: '策略管理员',
            reason,
          } : item),
          contracts: state.contracts.map((item) => item.id === approval.bizId ? { ...item, status: passed ? '待签署' : '草稿' } : item),
          benefitPlans: [...newPlans, ...state.benefitPlans],
          operationLogs: [log('审批', approval.bizId, passed ? '审批通过' : '审批驳回', passed ? '合同审批已通过，权益计划已生成' : `驳回原因：${reason}`), ...state.operationLogs],
        }
      }),
      advanceApproval: (id, opinion) => set((state) => {
        const approval = state.approvals.find((item) => item.id === id)
        if (!approval || !['待审批', '审批中'].includes(approval.status)) return state
        const steps = approval.steps ?? []
        const currentIndex = approval.currentStep ?? steps.findIndex((item) => item.status === '待处理')
        const currentStep = steps[currentIndex]
        if (!currentStep || currentStep.role === '机构确认') return state
        const nextIndex = currentIndex + 1
        const finalBusinessStep = currentStep.role === '年框策略审批人' || nextIndex >= steps.length - 1
        const contract = state.contracts.find((item) => item.id === approval.bizId)
        const nextSteps = steps.map((step, index) => {
          if (index === currentIndex) return { ...step, status: '已通过' as const, opinion: opinion || '同意该年框申请。', handledAt: now() }
          if (index === nextIndex) return { ...step, status: finalBusinessStep ? '待签署' as const : '待处理' as const }
          return step
        })
        const newPlans = finalBusinessStep && contract
          ? createBenefitPlans(contract, state.benefitDefinitions, state.benefitPlans)
          : []
        return {
          approvals: state.approvals.map((item) => item.id === id ? {
            ...item,
            status: finalBusinessStep ? '已通过' : '审批中',
            currentStep: nextIndex,
            steps: nextSteps,
            approver: currentStep.operator,
            updatedAt: now(),
          } : item),
          contracts: state.contracts.map((item) => item.id === approval.bizId && finalBusinessStep ? { ...item, status: '待签署' } : item),
          benefitPlans: [...newPlans, ...state.benefitPlans],
          operationLogs: [
            log('审批', approval.bizId, finalBusinessStep ? '年框审批完成' : '审批节点通过', `${currentStep.role} ${currentStep.operator} 已通过：${opinion || '同意'}`, currentStep.operator),
            ...state.operationLogs,
          ],
        }
      }),
      rejectApproval: (id, reason) => set((state) => {
        const approval = state.approvals.find((item) => item.id === id)
        if (!approval || !['待审批', '审批中'].includes(approval.status)) return state
        const steps = approval.steps ?? []
        const currentIndex = approval.currentStep ?? steps.findIndex((item) => item.status === '待处理')
        const currentStep = steps[currentIndex]
        return {
          approvals: state.approvals.map((item) => item.id === id ? {
            ...item,
            status: '已驳回',
            reason,
            approver: currentStep?.operator ?? '策略管理员',
            updatedAt: now(),
            steps: steps.map((step, index) => index === currentIndex ? { ...step, status: '已驳回', opinion: reason, handledAt: now() } : step),
          } : item),
          contracts: state.contracts.map((item) => item.id === approval.bizId ? { ...item, status: '草稿' } : item),
          operationLogs: [log('审批', approval.bizId, '审批驳回', `驳回原因：${reason}`, currentStep?.operator), ...state.operationLogs],
        }
      }),
      transferApproval: (id, operator, note) => set((state) => {
        const approval = state.approvals.find((item) => item.id === id)
        if (!approval || !['待审批', '审批中'].includes(approval.status)) return state
        const steps = approval.steps ?? []
        const currentIndex = approval.currentStep ?? steps.findIndex((item) => item.status === '待处理')
        const previous = steps[currentIndex]?.operator ?? '原审批人'
        return {
          approvals: state.approvals.map((item) => item.id === id ? {
            ...item,
            transferNote: note,
            updatedAt: now(),
            steps: steps.map((step, index) => index === currentIndex ? { ...step, operator, status: '待处理', opinion: `由${previous}转交：${note}` } : step),
          } : item),
          operationLogs: [log('审批', approval.bizId, '审批转交', `${previous}已将审批转交给${operator}：${note}`, previous), ...state.operationLogs],
        }
      }),
      saveScheme: (scheme) => set((state) => ({
        schemes: [scheme, ...state.schemes.filter((item) => item.id !== scheme.id)],
        operationLogs: [log('签约方案', scheme.id, '保存方案', `方案“${scheme.name}”已保存`), ...state.operationLogs],
      })),
      saveBenefitDefinition: (benefit) => set((state) => ({
        benefitDefinitions: [benefit, ...state.benefitDefinitions.filter((item) => item.id !== benefit.id)],
        operationLogs: [log('权益配置', benefit.id, '保存权益', `权益“${benefit.name}”已保存`), ...state.operationLogs],
      })),
      issueBenefits: (ids) => set((state) => {
        const issuedAt = now()
        const selected = state.benefitPlans.filter((item) => ids.includes(item.id) && item.state === '待发放')
        const records: BenefitRecord[] = selected.map((item, index) => ({
          id: `BRE-${Date.now()}-${index}`,
          batchNo: `BF-${new Date().toISOString().slice(0, 10).replaceAll('-', '')}-${String(index + 1).padStart(3, '0')}`,
          planId: item.id,
          institutionId: item.institutionId,
          name: item.name,
          amount: item.plannedAmount,
          issuedAt,
          operator: '策略管理员',
          result: '成功',
        }))
        return {
          benefitPlans: state.benefitPlans.map((item) => ids.includes(item.id) && item.state === '待发放' ? { ...item, state: '已发放', actualAmount: item.plannedAmount } : item),
          benefitRecords: [...records, ...state.benefitRecords],
          operationLogs: [log('权益', ids.join(','), '权益发放', `成功发放 ${records.length} 项权益`), ...state.operationLogs],
        }
      }),
      freezeBenefit: (id) => set((state) => ({
        benefitPlans: state.benefitPlans.map((item) => item.id === id && item.state === '待发放' ? { ...item, state: '已冻结' } : item),
        operationLogs: [log('权益', id, '冻结权益', `权益计划 ${id} 已冻结`), ...state.operationLogs],
      })),
      resolveWarning: (id, note) => set((state) => ({
        warnings: state.warnings.map((item) => item.id === id ? { ...item, status: '已完成', note } : item),
        operationLogs: [log('风险预警', id, '处理完成', note), ...state.operationLogs],
      })),
      followWarning: (id, note) => set((state) => ({
        warnings: state.warnings.map((item) => item.id === id ? { ...item, status: '跟进中', note } : item),
        operationLogs: [log('风险预警', id, 'BD跟进', note), ...state.operationLogs],
      })),
      executePenalty: (id) => set((state) => {
        const penalty = state.penalties.find((item) => item.id === id)
        if (!penalty) return state
        return {
          penalties: state.penalties.map((item) => item.id === id ? { ...item, status: '已终止', executedAt: now(), operator: '策略管理员', frozen: true, terminated: true } : item),
          contracts: state.contracts.map((item) => item.id === penalty.contractId ? { ...item, status: '违约终止', terminatedAt: now().slice(0, 10), consecutiveLow: Math.max(item.consecutiveLow, 3) } : item),
          benefitPlans: state.benefitPlans.map((item) => item.contractId === penalty.contractId && item.state === '待发放' ? { ...item, state: '已冻结' } : item),
          operationLogs: [log('违约惩罚', penalty.contractId, '执行违约', '合同已违约终止，后续权益停止且待发权益冻结'), ...state.operationLogs],
        }
      }),
      releasePenalty: (id) => set((state) => ({
        penalties: state.penalties.map((item) => item.id === id ? { ...item, status: '已解除' } : item),
        operationLogs: [log('违约惩罚', id, '解除违约', `违约记录 ${id} 已人工解除`), ...state.operationLogs],
      })),
      savePenaltyRule: (rule) => set((state) => ({
        penaltyRules: [rule, ...state.penaltyRules.filter((item) => item.id !== rule.id)],
        operationLogs: [log('惩罚规则', rule.id, '保存规则', `规则“${rule.name}”已保存`), ...state.operationLogs],
      })),
      submitChange: (change) => set((state) => ({
        changes: [change, ...state.changes],
        approvals: [{
          id: `APR-CHG-${Date.now()}`,
          bizType: '变更',
          bizId: change.id,
          institutionId: change.institutionId,
          applicant: change.applicant,
          status: '待审批',
          submittedAt: now(),
        }, ...state.approvals],
        operationLogs: [log('合同变更', change.contractId, '提交变更', `${change.field}：${change.before} → ${change.after}；${change.reason}`), ...state.operationLogs],
      })),
      decideChange: (id, passed, reason) => set((state) => {
        const change = state.changes.find((item) => item.id === id)
        if (!change) return state
        const numberFields: Record<string, keyof Pick<Contract, 'amount' | 'target' | 'benefitAmount'>> = {
          签约金额: 'amount',
          消耗目标: 'target',
          权益金额: 'benefitAmount',
        }
        return {
          changes: state.changes.map((item) => item.id === id ? { ...item, status: passed ? '已通过' : '已驳回', approver: '策略管理员' } : item),
          approvals: state.approvals.map((item) => item.bizId === id ? { ...item, status: passed ? '已通过' : '已驳回', approver: '策略管理员', reason } : item),
          contracts: passed && numberFields[change.field]
            ? state.contracts.map((item) => item.id === change.contractId ? { ...item, [numberFields[change.field]]: Number(change.after.replace(/[^\d.]/g, '')) } : item)
            : state.contracts,
          operationLogs: [log('合同变更', change.contractId, passed ? '变更审批通过' : '变更审批驳回', passed ? `${change.field}已更新为${change.after}` : `驳回原因：${reason}`), ...state.operationLogs],
        }
      }),
      terminateContract: (id, type, reason) => set((state) => {
        const contract = state.contracts.find((item) => item.id === id)
        if (!contract) return state
        const status: Contract['status'] = type === '违约终止' ? '违约终止' : type === '提前解约' ? '提前终止' : '已完成'
        const existingPenalty = state.penalties.some((item) => item.contractId === id)
        const newPenalty: Penalty[] = type === '违约终止' && !existingPenalty ? [{
          id: `PEN-${Date.now()}`,
          institutionId: contract.institutionId,
          contractId: id,
          reason,
          status: '已终止',
          triggeredAt: now(),
          executedAt: now(),
          operator: '策略管理员',
          frozen: true,
          terminated: true,
        }] : []
        return {
          contracts: state.contracts.map((item) => item.id === id ? { ...item, status, terminatedAt: now().slice(0, 10) } : item),
          benefitPlans: state.benefitPlans.map((item) => item.contractId === id && item.state === '待发放' ? { ...item, state: '已冻结' } : item),
          penalties: [...newPenalty, ...state.penalties],
          operationLogs: [log('合同终止', id, type, `${reason}；待发权益已冻结，历史发放记录保留`), ...state.operationLogs],
        }
      }),
      startRenewal: (id) => set((state) => {
        const renewal = state.renewals.find((item) => item.id === id)
        const old = renewal && state.contracts.find((item) => item.id === renewal.contractId)
        if (!renewal || !old) return state
        const exists = state.contracts.some((item) => item.institutionId === renewal.institutionId && item.year === renewal.targetYear)
        const newContract: Contract = {
          ...old,
          id: `HT-${renewal.targetYear}-${String(Date.now()).slice(-5)}`,
          year: renewal.targetYear,
          tier: renewal.recommendedTier,
          status: '草稿',
          startDate: `${renewal.targetYear}-01-01`,
          endDate: `${renewal.targetYear}-12-31`,
          signDeadline: `${renewal.targetYear}-01-15T23:59:59+08:00`,
          createdAt: now().slice(0, 10),
          signedAt: undefined,
          signingRecord: undefined,
          terminatedAt: undefined,
          consecutiveLow: 0,
        }
        return {
          renewals: state.renewals.map((item) => item.id === id ? { ...item, status: '已发起' } : item),
          contracts: exists ? state.contracts : [newContract, ...state.contracts],
          operationLogs: [log('合同续约', old.id, '发起续约', `已生成 ${renewal.targetYear} 年 ${renewal.recommendedTier}梯度续约合同草稿`), ...state.operationLogs],
        }
      }),
      resetDemo: () => set({ ...initialData, selectedYear: 2026 }),
    }),
    {
      name: 'soyoung-annual-strategy-v2',
      version: 3,
      migrate: (persisted) => {
        const state = (persisted ?? {}) as Partial<AppState>
        return {
          ...initialData,
          ...state,
          selectedYear: [2026, 2027].includes(state.selectedYear ?? 0) ? state.selectedYear : 2026,
          approvals: (state.approvals?.length ? state.approvals : initialData.approvals).map((item) => {
            const fallback = initialData.approvals.find((approval) => approval.bizId === item.bizId)
            return {
              ...fallback,
              ...item,
              year: item.year ?? state.contracts?.find((contract) => contract.id === item.bizId)?.year ?? 2026,
              steps: item.steps?.length ? item.steps : fallback?.steps,
              currentStep: item.currentStep ?? fallback?.currentStep ?? 1,
              updatedAt: item.updatedAt ?? item.submittedAt,
            }
          }),
          schemes: initialData.schemes,
        }
      },
    },
  ),
)
