import { useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Divider,
  Empty,
  Form,
  Input,
  Modal,
  Progress,
  Select,
  Space,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd'
import {
  ArrowRightOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CloseCircleFilled,
  FileTextOutlined,
  RetweetOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
} from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import MobileAppShell from '../components/MobileAppShell'
import { formatMoney } from '../components/Common'
import { useAppStore } from '../store'
import type { ApprovalStep } from '../types'

const { Text } = Typography

export default function AppApprovalDetail() {
  const { approvalId = '' } = useParams()
  const navigate = useNavigate()
  const approvals = useAppStore((state) => state.approvals)
  const contracts = useAppStore((state) => state.contracts)
  const institutions = useAppStore((state) => state.institutions)
  const benefitPlans = useAppStore((state) => state.benefitPlans)
  const monthlyPerformances = useAppStore((state) => state.monthlyPerformances)
  const advanceApproval = useAppStore((state) => state.advanceApproval)
  const rejectApproval = useAppStore((state) => state.rejectApproval)
  const transferApproval = useAppStore((state) => state.transferApproval)
  const approval = approvals.find((item) => item.id === approvalId)
  const contract = contracts.find((item) => item.id === approval?.bizId)
  const institution = institutions.find((item) => item.id === approval?.institutionId)
  const [tab, setTab] = useState('detail')
  const [action, setAction] = useState<'approve' | 'reject' | 'transfer'>()
  const [form] = Form.useForm()
  const benefits = benefitPlans.filter((item) => item.contractId === contract?.id)
  const previousContract = contracts.find((item) => item.institutionId === contract?.institutionId && item.year === 2026)
  const previousRows = monthlyPerformances.filter((item) => item.contractId === previousContract?.id && item.actual > 0)
  const previousRate = previousRows.length
    ? Math.round(previousRows.reduce((sum, item) => sum + item.rate, 0) / previousRows.length * 10) / 10
    : 0
  const active = !!approval && ['待审批', '审批中'].includes(approval.status)
  const currentStep = approval?.steps?.[approval.currentStep ?? 0]
  const canAct = active && currentStep?.role !== '机构确认'
  const completedCount = approval?.steps?.filter((item) => ['已通过', '已签署'].includes(item.status)).length ?? 0
  const progress = Math.round(completedCount / Math.max(approval?.steps?.length ?? 1, 1) * 100)
  const changeComparison = useMemo(() => {
    if (!contract || !previousContract || !['升框', '降框', '续约'].includes(contract.signType ?? '')) return undefined
    return {
      before: previousContract,
      after: contract,
    }
  }, [contract, previousContract])

  if (!approval || !contract || !institution) {
    return <MobileAppShell title="年框详情" backTo="/app/approvals"><Empty className="mobile-empty-page" description="审批申请不存在或已被移除" /></MobileAppShell>
  }

  const handleAction = async () => {
    const values = await form.validateFields()
    if (action === 'approve') {
      advanceApproval(approval.id, values.opinion)
      message.success(currentStep?.role === '年框策略审批人' ? '年框审批完成，合同已进入待签署' : '审批已通过并流转到下一节点')
    }
    if (action === 'reject') {
      rejectApproval(approval.id, values.reason)
      message.success('申请已驳回并退回草稿')
    }
    if (action === 'transfer') {
      transferApproval(approval.id, values.operator, values.note)
      message.success(`审批已转交给 ${values.operator}`)
    }
    setAction(undefined)
    form.resetFields()
  }

  const footer = canAct ? (
    <footer className="mobile-approval-footer">
      <Button danger onClick={() => setAction('reject')}>驳回</Button>
      <Button icon={<RetweetOutlined />} onClick={() => setAction('transfer')}>转交</Button>
      <Button type="primary" icon={<CheckCircleFilled />} onClick={() => setAction('approve')}>通过</Button>
    </footer>
  ) : (
    <footer className="mobile-approval-result">
      {approval.status === '已通过' && contract.status === '待签署'
        ? <Button type="primary" block onClick={() => navigate(`/app/contracts/${contract.id}/sign`)}>查看机构签署页面 <ArrowRightOutlined /></Button>
        : <span><SafetyCertificateOutlined /> 当前审批状态：{approval.status} · {currentStep?.role ?? '流程已结束'}</span>}
    </footer>
  )

  return (
    <MobileAppShell title="年框详情" backTo="/app/approvals" footer={footer}>
      <div className="approval-detail-page">
        <section className="approval-detail-hero">
          <div className="approval-no">申请单号：{approval.id}</div>
          <header>
            <div>
              <h1>{institution.name}</h1>
              <div><Tag color="blue">{institution.businessCategory}</Tag><Tag>{contract.signNature}</Tag><Tag color={approval.status === '已驳回' ? 'error' : approval.status === '已通过' ? 'success' : 'processing'}>{approval.status}</Tag></div>
            </div>
            {approval.urgency === '紧急' && <Tag color="error">紧急申请</Tag>}
          </header>
          <div className="approval-institution-meta">
            <span>ID：{institution.id}</span>
            <span>城市梯度：{institution.cityTier}</span>
            <span>发起人：{approval.applicant}</span>
          </div>
          <div className="approval-progress"><Progress percent={progress} size="small" showInfo={false} /><span>{completedCount}/{approval.steps?.length ?? 0} 个节点已完成</span></div>
        </section>

        <Tabs
          className="approval-detail-tabs"
          activeKey={tab}
          onChange={setTab}
          items={[
            { key: 'detail', label: '年框详情' },
            { key: 'flow', label: '动作流程' },
          ]}
        />

        {tab === 'detail' ? (
          <div className="approval-detail-content">
            <section className="approval-summary-card">
              <div><b>{contract.signType}</b><span>签约类型</span></div>
              <div><b>{contract.year}</b><span>年框版本</span></div>
              <div><b>{formatMoney(contract.amount, true)}</b><span>年框金额</span></div>
              <footer><span>生效时间段</span><b>{contract.startDate} - {contract.endDate}</b><Button type="link" icon={<FileTextOutlined />}>年框协议说明</Button></footer>
            </section>

            <section className="detail-metric-row">
              <div><b>{contract.frameBand ?? `${contract.tier}档`}</b><span>所属年框档位</span></div>
              <div><b>{contract.bonusRate ?? 16}%</b><span>赠点比例</span></div>
              <div><b>{contract.targetRate ?? 172}%</b><span>消耗目标比例</span></div>
            </section>

            <DetailSection title="申请与机构信息">
              <DetailGrid items={[
                ['机构业务分类', institution.businessCategory ?? '医美'],
                ['机构等级', `${institution.level} 级`],
                ['申请类型', contract.applyType ?? '标准'],
                ['履约周期', `${contract.durationMonths ?? 12} 个月`],
                ['所属 BD', institution.bd],
                ['集团信息', contract.groupName ?? '非集团统签'],
              ]} />
              {contract.applyType === '特殊' && <Alert type="warning" showIcon message="特殊申请说明" description={contract.specialReason ?? '未填写'} />}
            </DetailSection>

            <DetailSection title="年框测算结果">
              <div className="approval-calculation">
                <div><span>预计赠点金额</span><strong>{formatMoney(contract.benefitAmount)}</strong></div>
                <div><span>年度消耗目标</span><strong>{formatMoney(contract.target)}</strong></div>
                <div><span>月均最低消耗</span><strong>{formatMoney(Math.round(contract.target / 12))}</strong></div>
              </div>
            </DetailSection>

            {changeComparison && (
              <DetailSection title={`${contract.signType}前后对比`}>
                <div className="change-comparison">
                  <header><span>对比项</span><span>2026 原合同</span><span>{contract.year} 申请</span></header>
                  <div><b>年框金额</b><span>{formatMoney(changeComparison.before.amount, true)}</span><strong>{formatMoney(changeComparison.after.amount, true)}</strong></div>
                  <div><b>签约梯度</b><span>{changeComparison.before.tier}</span><strong>{changeComparison.after.tier}</strong></div>
                  <div><b>权益金额</b><span>{formatMoney(changeComparison.before.benefitAmount, true)}</span><strong>{formatMoney(changeComparison.after.benefitAmount, true)}</strong></div>
                </div>
              </DetailSection>
            )}

            {contract.year === 2027 && previousContract && (
              <DetailSection title="2026 历史履约摘要">
                <div className="history-performance">
                  <div><span>历史合同状态</span><b>{previousContract.status}</b></div>
                  <div><span>平均履约率</span><b>{previousRate || '--'}{previousRate ? '%' : ''}</b></div>
                  <div><span>连续低履约</span><b>{previousContract.consecutiveLow} 个月</b></div>
                </div>
              </DetailSection>
            )}

            <DetailSection title="权益预览">
              {(benefits.length ? benefits : [
                { id: 'preview-1', name: '广告体验金', plannedAmount: contract.benefitAmount * .55, condition: '合同生效' },
                { id: 'preview-2', name: '营销活动补贴', plannedAmount: contract.benefitAmount * .25, condition: '累计履约率 ≥ 90%' },
                { id: 'preview-3', name: '流量权益与运营服务', plannedAmount: contract.benefitAmount * .2, condition: '季度履约达标' },
              ]).map((item) => (
                <div className="approval-benefit-row" key={item.id}>
                  <CheckCircleFilled /><div><b>{item.name}</b><span>{item.condition}</span></div><strong>{formatMoney(item.plannedAmount)}</strong>
                </div>
              ))}
            </DetailSection>
          </div>
        ) : (
          <div className="approval-flow-content">
            {approval.status === '已驳回' && <Alert type="error" showIcon message="申请已驳回" description={approval.reason} />}
            <section className="approval-timeline">
              {approval.steps?.map((step, index) => <ApprovalTimelineNode key={step.id} step={step} current={index === approval.currentStep} last={index === (approval.steps?.length ?? 0) - 1} />)}
            </section>
            <section className="flow-audit-note">
              <ClockCircleOutlined />
              <div><b>流程留痕</b><span>所有节点操作、意见、转交与签署结果均同步至 PC 合约日志。</span></div>
            </section>
          </div>
        )}
      </div>

      <Modal
        title={action === 'approve' ? `通过 · ${currentStep?.role}` : action === 'reject' ? '驳回年框申请' : '转交审批'}
        open={!!action}
        onCancel={() => { setAction(undefined); form.resetFields() }}
        onOk={handleAction}
        okText={action === 'approve' ? '确认通过' : action === 'reject' ? '确认驳回' : '确认转交'}
        okButtonProps={{ danger: action === 'reject' }}
      >
        <Form form={form} layout="vertical">
          {action === 'approve' && <Form.Item name="opinion" label="审批意见" initialValue="同意该年框申请。"><Input.TextArea rows={3} maxLength={200} showCount /></Form.Item>}
          {action === 'reject' && <Form.Item name="reason" label="驳回原因" rules={[{ required: true, min: 5, message: '请填写至少 5 个字的驳回原因' }]}><Input.TextArea rows={4} maxLength={200} showCount placeholder="说明需要补充或调整的内容" /></Form.Item>}
          {action === 'transfer' && <>
            <Form.Item name="operator" label="转交给" rules={[{ required: true }]}><Select options={['赵妍', '张文娟', '范唯', '策略管理员'].map((value) => ({ value }))} /></Form.Item>
            <Form.Item name="note" label="转交说明" rules={[{ required: true, min: 3 }]}><Input.TextArea rows={3} /></Form.Item>
          </>}
        </Form>
      </Modal>
    </MobileAppShell>
  )
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="approval-detail-section"><header><h2>{title}</h2></header><div>{children}</div></section>
}

function DetailGrid({ items }: { items: [string, React.ReactNode][] }) {
  return <div className="approval-detail-grid">{items.map(([label, value]) => <div key={label}><span>{label}</span><b>{value}</b></div>)}</div>
}

function ApprovalTimelineNode({ step, current, last }: { step: ApprovalStep; current: boolean; last: boolean }) {
  const rejected = step.status === '已驳回'
  const done = ['已通过', '已签署'].includes(step.status)
  return (
    <div className={`approval-timeline-node ${done ? 'done' : ''} ${current ? 'current' : ''} ${rejected ? 'rejected' : ''} ${last ? 'last' : ''}`}>
      <div className="timeline-rail">
        <span>{rejected ? <CloseCircleFilled /> : done ? <CheckCircleFilled /> : current ? <SendOutlined /> : null}</span>
      </div>
      <div className="timeline-card">
        <header><b>【{step.role}】</b><Tag color={rejected ? 'error' : done ? 'success' : current ? 'processing' : 'default'}>{step.status}</Tag></header>
        <div>操作人：{step.operator}</div>
        {step.handledAt && <small>{step.handledAt}</small>}
        {step.opinion && <p>{step.opinion}</p>}
      </div>
    </div>
  )
}
