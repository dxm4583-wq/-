import {
  AuditOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileDoneOutlined,
  FileProtectOutlined,
  FormOutlined,
  HistoryOutlined,
  RightOutlined,
  SafetyCertificateOutlined,
  SignatureOutlined,
  SolutionOutlined,
} from '@ant-design/icons'
import { Segmented, Tag } from 'antd'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import MobileAppShell from '../components/MobileAppShell'
import { formatMoney } from '../components/Common'
import { useAppStore } from '../store'

const moduleEntries = [
  {
    key: 'apply',
    title: '发起年框申请',
    description: '机构选择、档位测算与权益预览',
    icon: <FormOutlined />,
    path: '/app/contracts/apply',
    tone: 'blue',
  },
  {
    key: 'approval',
    title: '审批中心',
    description: '处理待办、查看节点与审批意见',
    icon: <AuditOutlined />,
    path: '/app/approvals',
    tone: 'orange',
  },
  {
    key: 'contracts',
    title: '合同中心',
    description: '查看申请、签署及生效状态',
    icon: <FileProtectOutlined />,
    path: '/app/contracts',
    tone: 'navy',
  },
  {
    key: 'sign',
    title: '机构电子签署',
    description: '验证身份并完成企业电子签',
    icon: <SignatureOutlined />,
    path: '/app/contracts/HT-2027-0005/sign',
    tone: 'green',
  },
] as const

export default function AppHub() {
  const navigate = useNavigate()
  const contracts = useAppStore((state) => state.contracts)
  const approvals = useAppStore((state) => state.approvals)
  const monthlyPerformances = useAppStore((state) => state.monthlyPerformances)
  const operationLogs = useAppStore((state) => state.operationLogs)
  const [year, setYear] = useState<2026 | 2027>(2027)

  const yearContracts = useMemo(
    () => contracts.filter((contract) => contract.year === year),
    [contracts, year],
  )
  const yearContractIds = useMemo(
    () => new Set(yearContracts.map((contract) => contract.id)),
    [yearContracts],
  )
  const yearApprovals = approvals.filter((approval) => yearContractIds.has(approval.bizId))
  const pendingApprovals = yearApprovals.filter((approval) => ['待审批', '审批中'].includes(approval.status)).length
  const pendingSigns = yearContracts.filter((contract) => contract.status === '待签署').length
  const drafts = yearContracts.filter((contract) => contract.status === '草稿').length

  const historyContracts = contracts.filter((contract) => contract.year === 2026)
  const historyContractIds = new Set(historyContracts.map((contract) => contract.id))
  const historyRows = monthlyPerformances.filter((row) => historyContractIds.has(row.contractId) && row.actual > 0)
  const historyTarget = historyRows.reduce((sum, row) => sum + row.target, 0)
  const historyActual = historyRows.reduce((sum, row) => sum + row.actual, 0)
  const historyRate = historyTarget ? historyActual / historyTarget * 100 : 0

  const recentLogs = operationLogs
    .filter((log) => yearContractIds.has(log.bizId))
    .slice(0, 5)

  const workbenchStats = [
    { key: 'approval', label: '待审批', value: pendingApprovals, path: '/app/approvals', icon: <AuditOutlined /> },
    { key: 'sign', label: '待签署', value: pendingSigns, path: '/app/contracts', icon: <SignatureOutlined /> },
    { key: 'draft', label: '草稿申请', value: drafts, path: '/app/contracts', icon: <FileDoneOutlined /> },
  ]

  return (
    <MobileAppShell title="新氧年框工作台" backTo="/overview" className="mobile-hub-shell">
      <div className="mobile-hub-page">
        <section className="hub-hero">
          <div className="hub-identity">
            <span className="hub-avatar">策</span>
            <div>
              <b>策略管理员</b>
              <span>新氧商业化 · 运营管理中心</span>
            </div>
            <SafetyCertificateOutlined />
          </div>
          <div className="hub-season">
            <div>
              <span>当前工作季</span>
              <strong>{year} 年框</strong>
            </div>
            <Segmented
              value={year}
              onChange={(value) => setYear(value as 2026 | 2027)}
              options={[2026, 2027].map((value) => ({ label: `${value}`, value }))}
            />
          </div>
        </section>

        <section className="hub-todo-strip" aria-label={`${year} 年框待办`}>
          {workbenchStats.map((item) => (
            <button key={item.key} type="button" onClick={() => navigate(item.path)}>
              <span>{item.icon}{item.label}</span>
              <strong>{item.value}</strong>
              <small>点击处理 <RightOutlined /></small>
            </button>
          ))}
        </section>

        <section className="hub-section">
          <header>
            <div><span>WORKBENCH</span><h1>业务入口</h1></div>
            <Tag color="blue">{year} 年</Tag>
          </header>
          <div className="hub-module-grid">
            {moduleEntries.map((item) => (
              <button key={item.key} type="button" className={`hub-module-card ${item.tone}`} onClick={() => navigate(item.path)}>
                <span className="hub-module-icon">{item.icon}</span>
                <b>{item.title}</b>
                <small>{item.description}</small>
                <RightOutlined className="hub-module-arrow" />
              </button>
            ))}
          </div>
        </section>

        <section className="hub-section">
          <header>
            <div><span>DEMO PATHS</span><h2>快速查看不同页面</h2></div>
          </header>
          <div className="hub-demo-list">
            <DemoLink icon={<FormOutlined />} title="2027 年框申请" meta="机构反显与自动测算" onClick={() => navigate('/app/contracts/apply')} />
            <DemoLink icon={<SolutionOutlined />} title="待审批详情" meta="APR-2027-0001 · 多节点流程" onClick={() => navigate('/app/approvals/APR-2027-0001')} />
            <DemoLink icon={<SignatureOutlined />} title="2027 机构签署" meta="HT-2027-0005 · 企业电子签" onClick={() => navigate('/app/contracts/HT-2027-0005/sign')} />
            <DemoLink icon={<HistoryOutlined />} title="2026 履约合同" meta="历史合同与履约状态" onClick={() => navigate('/app/contracts')} />
          </div>
        </section>

        <section className="hub-history">
          <header>
            <div><HistoryOutlined /><span>2026 历史履约摘要</span></div>
            <Tag color={historyRate >= 100 ? 'success' : 'warning'}>{historyRate.toFixed(1)}%</Tag>
          </header>
          <div>
            <span><small>历史合同</small><b>{historyContracts.length} 份</b></span>
            <span><small>累计目标</small><b>{formatMoney(historyTarget, true)}</b></span>
            <span><small>实际消耗</small><b>{formatMoney(historyActual, true)}</b></span>
          </div>
        </section>

        <section className="hub-section hub-activity">
          <header>
            <div><span>ACTIVITY</span><h2>最近处理动态</h2></div>
            <ClockCircleOutlined />
          </header>
          {!recentLogs.length ? (
            <div className="hub-empty">暂无 {year} 年业务动态</div>
          ) : (
            <div className="hub-log-list">
              {recentLogs.map((log) => (
                <article key={log.id}>
                  <CheckCircleOutlined />
                  <div><b>{log.action}</b><p>{log.detail}</p><small>{log.operator} · {log.createdAt}</small></div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </MobileAppShell>
  )
}

function DemoLink({ icon, title, meta, onClick }: { icon: React.ReactNode; title: string; meta: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick}>
      <span>{icon}</span>
      <div><b>{title}</b><small>{meta}</small></div>
      <RightOutlined />
    </button>
  )
}
