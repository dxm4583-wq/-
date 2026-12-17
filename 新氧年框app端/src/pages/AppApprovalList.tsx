import { useMemo, useState } from 'react'
import { Badge, Button, Empty, Input, Segmented, Select, Tabs, Tag, Typography } from 'antd'
import { ClockCircleOutlined, FilterOutlined, PlusOutlined, RightOutlined, SearchOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import MobileAppShell from '../components/MobileAppShell'
import { formatMoney } from '../components/Common'
import { useAppStore } from '../store'
import type { Approval } from '../types'

const { Text } = Typography
type ListMode = 'todo' | 'done' | 'cc'

export default function AppApprovalList() {
  const navigate = useNavigate()
  const approvals = useAppStore((state) => state.approvals)
  const contracts = useAppStore((state) => state.contracts)
  const institutions = useAppStore((state) => state.institutions)
  const [mode, setMode] = useState<ListMode>('todo')
  const [year, setYear] = useState<2026 | 2027>(2027)
  const [keyword, setKeyword] = useState('')
  const [signType, setSignType] = useState<string>()
  const [filterOpen, setFilterOpen] = useState(false)

  const viewApprovals = useMemo(() => approvals.filter((approval) => {
    const contract = contracts.find((item) => item.id === approval.bizId)
    const institution = institutions.find((item) => item.id === approval.institutionId)
    const matchesMode = mode === 'todo'
      ? ['待审批', '审批中'].includes(approval.status)
      : mode === 'done'
        ? ['已通过', '已驳回'].includes(approval.status)
        : approval.status !== '待审批'
    const matchesKeyword = !keyword
      || approval.id.toLowerCase().includes(keyword.toLowerCase())
      || institution?.name.includes(keyword)
      || approval.applicant.includes(keyword)
    return matchesMode && contract?.year === year && matchesKeyword && (!signType || contract.signType === signType)
  }), [approvals, contracts, institutions, keyword, mode, signType, year])

  const approvalsInYear = approvals.filter((item) => {
    const contract = contracts.find((contractItem) => contractItem.id === item.bizId)
    return contract?.year === year
  })
  const counts = {
    todo: approvalsInYear.filter((item) => ['待审批', '审批中'].includes(item.status)).length,
    done: approvalsInYear.filter((item) => ['已通过', '已驳回'].includes(item.status)).length,
    cc: approvalsInYear.filter((item) => item.status !== '待审批').length,
  }

  return (
    <MobileAppShell title="年框审批" backTo="/app/contracts">
      <div className="mobile-approval-page">
        <section className="approval-list-head">
          <div>
            <span>ANNUAL APPROVAL</span>
            <h1>审批工作台</h1>
            <Text type="secondary">查看年框申请、流转节点与机构确认进度。</Text>
          </div>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/app/contracts/apply')}>发起申请</Button>
        </section>

        <Tabs
          className="approval-mode-tabs"
          activeKey={mode}
          onChange={(key) => setMode(key as ListMode)}
          items={[
            { key: 'todo', label: <span>待我审批 <Badge count={counts.todo} /></span> },
            { key: 'done', label: `我已审批 ${counts.done}` },
            { key: 'cc', label: `抄送我 ${counts.cc}` },
          ]}
        />

        <section className="approval-filter-panel">
          <Segmented block value={year} onChange={(value) => setYear(value as 2026 | 2027)} options={[2026, 2027].map((value) => ({ label: `${value} 年`, value }))} />
          <div className="approval-search">
            <Input allowClear prefix={<SearchOutlined />} value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索机构、申请单号、发起人" />
            <Button aria-label="筛选" type={filterOpen ? 'primary' : 'default'} icon={<FilterOutlined />} onClick={() => setFilterOpen((value) => !value)} />
          </div>
          {filterOpen && <Select allowClear value={signType} onChange={setSignType} placeholder="按签约类型筛选" options={['新签', '升框', '降框', '不可抗力', '换签', '续约'].map((value) => ({ value }))} />}
        </section>

        <div className="approval-list-meta"><span>共 {viewApprovals.length} 条申请</span><small>按更新时间倒序</small></div>
        <section className="mobile-approval-list">
          {!viewApprovals.length ? <Empty description={`${year} 年暂无相关审批`} /> : viewApprovals.map((approval) => (
            <ApprovalCard
              key={approval.id}
              approval={approval}
              contract={contracts.find((item) => item.id === approval.bizId)}
              institution={institutions.find((item) => item.id === approval.institutionId)}
              onClick={() => navigate(`/app/approvals/${approval.id}`)}
            />
          ))}
        </section>
      </div>
    </MobileAppShell>
  )
}

function ApprovalCard({
  approval,
  contract,
  institution,
  onClick,
}: {
  approval: Approval
  contract?: ReturnType<typeof useAppStore.getState>['contracts'][number]
  institution?: ReturnType<typeof useAppStore.getState>['institutions'][number]
  onClick: () => void
}) {
  const currentStep = approval.steps?.[approval.currentStep ?? 0]
  const statusColor = approval.status === '已通过' ? 'success' : approval.status === '已驳回' ? 'error' : 'processing'
  return (
    <button type="button" className="approval-card" onClick={onClick}>
      <header>
        <div>
          <b>{institution?.name ?? approval.institutionId}</b>
          <span>{institution?.id} · {institution?.city} {institution?.cityTier}</span>
        </div>
        <Tag color={statusColor}>{approval.status}</Tag>
      </header>
      <div className="approval-card-tags">
        <Tag color="blue">{institution?.businessCategory ?? '医美'}</Tag>
        <Tag>{contract?.signNature ?? '单店签约'}</Tag>
        {approval.urgency === '紧急' && <Tag color="error">紧急</Tag>}
      </div>
      <div className="approval-card-grid">
        <div><span>申请单号</span><b>{approval.id}</b></div>
        <div><span>签约类型</span><b>{contract?.signType ?? '新签'}</b></div>
        <div><span>年框金额</span><b>{formatMoney(contract?.amount ?? 0, true)}</b></div>
        <div><span>所属档位</span><b>{contract?.frameBand ?? `${contract?.tier ?? '-'}档`}</b></div>
      </div>
      <footer>
        <span><ClockCircleOutlined /> {currentStep ? `当前：${currentStep.role} · ${currentStep.operator}` : `更新于 ${approval.updatedAt ?? approval.submittedAt}`}</span>
        <RightOutlined />
      </footer>
    </button>
  )
}
