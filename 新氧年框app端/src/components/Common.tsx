import type { ReactNode } from 'react'
import { Alert, Button, Card, Drawer, Empty, Space, Spin, Statistic, Tag, Typography } from 'antd'
import { BulbOutlined, ExportOutlined, ReloadOutlined } from '@ant-design/icons'
import type { ContractStatus, PerformanceStatus } from '../types'

const { Text, Title } = Typography

export function PageHeader({
  title,
  description,
  extra,
}: {
  title: string
  description: string
  extra?: ReactNode
}) {
  return (
    <header className="page-header">
      <div>
        <Title level={3}>{title}</Title>
        <Text type="secondary">{description}</Text>
      </div>
      {extra && <Space wrap>{extra}</Space>}
    </header>
  )
}

export function MetricCard({
  title,
  value,
  suffix,
  prefix,
  trend,
  tone = 'blue',
}: {
  title: string
  value: string | number
  suffix?: string
  prefix?: string
  trend?: string
  tone?: 'blue' | 'green' | 'orange' | 'red'
}) {
  return (
    <Card className={`metric-card metric-${tone}`} bordered={false}>
      <Statistic title={title} value={value} suffix={suffix} prefix={prefix} />
      {trend && <div className="metric-trend">{trend}</div>}
    </Card>
  )
}

const statusColors: Record<string, string> = {
  草稿: 'default',
  待审批: 'processing',
  待签署: 'cyan',
  生效中: 'blue',
  正常履约: 'success',
  正常: 'success',
  履约预警: 'warning',
  预警: 'warning',
  异常: 'error',
  违约终止: 'error',
  提前终止: 'volcano',
  已完成: 'success',
  已到期: 'default',
  已发放: 'success',
  待发放: 'processing',
  已冻结: 'error',
  发放失败: 'error',
  待处理: 'warning',
  跟进中: 'processing',
  已通过: 'success',
  已驳回: 'error',
  已启用: 'success',
  已停用: 'default',
  成功: 'success',
  失败: 'error',
  已发起: 'processing',
  待评估: 'warning',
  待判定: 'warning',
  待执行: 'error',
  执行中: 'processing',
  已终止: 'error',
  已解除: 'success',
}

export function StatusTag({ status, breach }: { status: ContractStatus | PerformanceStatus | string; breach?: boolean }) {
  return (
    <Space size={4}>
      {breach && <Tag color="error" className="breach-tag">违约</Tag>}
      <Tag color={statusColors[status] ?? 'default'}>{status}</Tag>
    </Space>
  )
}

export function ProgressCell({ rate }: { rate: number }) {
  const tone = rate >= 100 ? 'var(--success)' : rate >= 80 ? 'var(--warning)' : 'var(--danger)'
  return (
    <div className="progress-cell">
      <div className="progress-track"><span style={{ width: `${Math.min(rate, 100)}%`, background: tone }} /></div>
      <b style={{ color: tone }}>{rate.toFixed(1)}%</b>
    </div>
  )
}

export function AIInsightCard({
  score,
  title,
  conclusion,
  suggestions,
  evidence,
}: {
  score: number
  title: string
  conclusion: string
  suggestions: string[]
  evidence: string
}) {
  return (
    <Card className="ai-card" bordered={false}>
      <div className="ai-card-head">
        <Space><span className="ai-icon"><BulbOutlined /></span><b>{title}</b></Space>
        <div className={`risk-score ${score >= 75 ? 'high' : score >= 45 ? 'medium' : 'low'}`}>
          <small>风险评分</small><strong>{score}</strong>
        </div>
      </div>
      <p>{conclusion}</p>
      <div className="ai-suggestions">
        {suggestions.map((item) => <span key={item}>{item}</span>)}
      </div>
      <Text type="secondary">数据依据：{evidence}</Text>
    </Card>
  )
}

export function DetailDrawer({
  open,
  title,
  onClose,
  children,
  width = 720,
}: {
  open: boolean
  title: ReactNode
  onClose: () => void
  children: ReactNode
  width?: number
}) {
  return <Drawer open={open} title={title} onClose={onClose} width={width}>{children}</Drawer>
}

export function EmptyState({ description = '暂无符合条件的数据' }: { description?: string }) {
  return <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={description} />
}

export function LoadingState() {
  return <div className="state-panel"><Spin size="large" /><span>正在加载数据...</span></div>
}

export function ErrorState({ onRetry }: { onRetry?: () => void }) {
  return <Alert type="error" showIcon message="数据加载失败" description="请检查网络后重试" action={onRetry && <Button icon={<ReloadOutlined />} onClick={onRetry}>重试</Button>} />
}

export function ExportButton({ onClick }: { onClick: () => void }) {
  return <Button icon={<ExportOutlined />} onClick={onClick}>导出</Button>
}

export function formatMoney(value: number, compact = false) {
  if (compact && value >= 10000) return `${(value / 10000).toFixed(1)}万`
  return new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY', maximumFractionDigits: 0 }).format(value)
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const content = [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n')
  const blob = new Blob([`\uFEFF${content}`], { type: 'text/csv;charset=utf-8' })
  const anchor = document.createElement('a')
  anchor.href = URL.createObjectURL(blob)
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(anchor.href)
}
