import { useMemo } from 'react'
import { Badge, Button, Card, Col, List, Row, Segmented, Space, Table, Tag, Typography } from 'antd'
import { ArrowRightOutlined, CheckCircleFilled, ClockCircleFilled, ExclamationCircleFilled, FileSearchOutlined } from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'
import { formatMoney, MetricCard, PageHeader, ProgressCell, StatusTag } from '../components/Common'

const { Text, Title } = Typography

export default function Overview() {
  const navigate = useNavigate()
  const contracts = useAppStore((state) => state.contracts)
  const performances = useAppStore((state) => state.monthlyPerformances)
  const institutions = useAppStore((state) => state.institutions)
  const benefits = useAppStore((state) => state.benefitPlans)
  const warnings = useAppStore((state) => state.warnings)
  const approvals = useAppStore((state) => state.approvals)
  const selectedYear = useAppStore((state) => state.selectedYear)
  const yearContracts = contracts.filter((item) => item.year === selectedYear)
  const yearPerformance = performances.filter((item) => item.year === selectedYear && item.actual > 0)
  const totalAmount = yearContracts.reduce((sum, item) => sum + item.amount, 0)
  const totalActual = yearPerformance.reduce((sum, item) => sum + item.actual, 0)
  const totalTarget = yearPerformance.reduce((sum, item) => sum + item.target, 0)
  const overallRate = totalTarget ? (totalActual / totalTarget) * 100 : 0

  const institutionMap = useMemo(() => new Map(institutions.map((item) => [item.id, item])), [institutions])
  const monthly = Array.from({ length: 12 }, (_, index) => {
    const items = yearPerformance.filter((item) => item.month === index + 1)
    return {
      month: `${index + 1}月`,
      target: items.reduce((sum, item) => sum + item.target, 0),
      actual: items.reduce((sum, item) => sum + item.actual, 0),
    }
  })
  const dataCutoffMonth = selectedYear === 2026 ? 12 : 12
  const signedMonths = yearContracts.map((item, index) => {
    const [createdYear, createdMonth] = item.createdAt.slice(0, 7).split('-').map(Number)
    if (createdYear === selectedYear && createdMonth <= dataCutoffMonth) return createdMonth
    return ((index * 7) % dataCutoffMonth) + 1
  })
  const signedTrend = Array.from({ length: 12 }, (_, index) => {
    const month = index + 1
    return {
      month: `${month}月`,
      count: month <= dataCutoffMonth ? signedMonths.filter((value) => value === month).length : null,
      amount: month <= dataCutoffMonth
        ? yearContracts.filter((_, contractIndex) => signedMonths[contractIndex] <= month).reduce((sum, item) => sum + item.amount, 0)
        : null,
    }
  })
  const statusCount = [
    { value: yearContracts.filter((item) => ['正常履约', '生效中'].includes(item.status)).length, name: '正常' },
    { value: yearContracts.filter((item) => item.status === '履约预警').length, name: '预警' },
    { value: yearContracts.filter((item) => item.status.includes('终止')).length, name: '终止' },
    { value: yearContracts.filter((item) => ['草稿', '待审批', '待签署'].includes(item.status)).length, name: '待生效' },
  ]
  const riskRows = yearContracts
    .filter((item) => item.consecutiveLow > 0)
    .sort((a, b) => b.consecutiveLow - a.consecutiveLow)
    .slice(0, 6)

  const todoItems = [
    { title: '合同审批', count: approvals.filter((item) => item.status === '待审批').length, path: '/signing/approvals', icon: <FileSearchOutlined />, color: '#2878ff' },
    { title: '权益待发放', count: benefits.filter((item) => item.state === '待发放').length, path: '/benefits/plans', icon: <ClockCircleFilled />, color: '#fa8c16' },
    { title: '即将违约', count: warnings.filter((item) => item.level === '高' && item.status !== '已完成').length, path: '/penalties/institutions', icon: <ExclamationCircleFilled />, color: '#f04438' },
    { title: '合约异常', count: yearContracts.filter((item) => item.status === '履约预警').length, path: '/performance/warnings', icon: <ExclamationCircleFilled />, color: '#f79009' },
    { title: '即将到期', count: yearContracts.filter((item) => item.endDate <= `${selectedYear}-12-31`).length, path: '/contracts/renewals', icon: <CheckCircleFilled />, color: '#12b76a' },
  ]
  const lifecycleStages = [
    { label: '签约建档', count: yearContracts.length, hint: '年度合同', path: '/signing/contracts', state: 'active' },
    { label: '审批生效', count: yearContracts.filter((item) => !['草稿', '待审批'].includes(item.status)).length, hint: '已进入履约', path: '/signing/approvals', state: 'active' },
    { label: '权益履约', count: yearContracts.filter((item) => ['生效中', '正常履约', '履约预警'].includes(item.status)).length, hint: '执行中', path: '/performance/overview', state: 'active' },
    { label: '风险预警', count: warnings.filter((item) => item.status !== '已完成').length, hint: '待 BD 处理', path: '/performance/warnings', state: 'risk' },
    { label: '违约 / 续约', count: yearContracts.filter((item) => item.status.includes('终止')).length, hint: '闭环处置', path: '/contracts/renewals', state: 'risk' },
  ]
  const rhythm = monthly.map((item, index) => {
    const rate = item.target ? (item.actual / item.target) * 100 : 0
    return {
      ...item,
      rate,
      state: index + 1 > dataCutoffMonth ? 'future' : rate >= 100 ? 'normal' : rate >= 80 ? 'warning' : 'error',
    }
  })

  return (
    <>
      <PageHeader
        title={`${selectedYear} 年度策略总览`}
        description="从签约、权益到履约风险，掌握年度广告策略经营全貌"
        extra={<><Tag color="blue">{selectedYear === 2026 ? '数据更新至 2026-12-17' : '2027 年签约准备期'}</Tag><Button type="primary" onClick={() => navigate('/signing/create')}>新建年度合约</Button></>}
      />
      <Card className="annual-command">
        <div className="command-head">
          <div>
            <span className="command-kicker">ANNUAL CONTRACT CONTROL TOWER</span>
            <h3>年度合同生命周期驾驶舱</h3>
            <p>沿签约、审批、履约、预警到违约 / 续约，直接定位当前阻塞与下一步行动</p>
          </div>
          <div className="command-summary">
            <strong>{overallRate.toFixed(1)}%</strong>
            <small>年度累计履约率</small>
          </div>
        </div>
        <div className="lifecycle-command-shell">
          <div className="lifecycle-command">
            {lifecycleStages.map((stage, index) => (
              <div key={stage.label} className={`lifecycle-node ${stage.state}`} onClick={() => navigate(stage.path)}>
                <div className="lifecycle-node-top">
                  <span className="lifecycle-index">{String(index + 1).padStart(2, '0')}</span>
                  <strong>{stage.count}</strong>
                </div>
                <b>{stage.label}</b>
                <small>{stage.hint}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="rhythm-strip">
          <div className="rhythm-title">
            <b>12 个月履约节奏</b>
            <small>绿色达标 · 橙色预警 · 红色异常</small>
          </div>
          <div className="rhythm-scroll">
            <div className="rhythm-months">
              {rhythm.map((item) => (
                <div className={`rhythm-month ${item.state}`} key={item.month}>
                  <span>{item.month}</span>
                  <b>{item.state === 'future' ? '待发生' : `${item.rate.toFixed(0)}%`}</b>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="metric-group-label">年度经营核心指标 · 由统一合同状态实时派生</div>
      <Row gutter={[16, 16]} className="metric-grid">
        <Col span={6}><MetricCard title="签约机构数" value={yearContracts.length} suffix="家" trend="较去年 +12.4%" /></Col>
        <Col span={6}><MetricCard title="签约总金额" value={(totalAmount / 10000).toFixed(1)} suffix="万元" trend="年度目标完成 87.6%" /></Col>
        <Col span={6}><MetricCard title="累计广告消耗" value={(totalActual / 10000).toFixed(1)} suffix="万元" trend="本月环比 +8.2%" tone="green" /></Col>
        <Col span={6}><MetricCard title="整体履约率" value={overallRate.toFixed(1)} suffix="%" trend="较上月 +1.6pp" tone={overallRate >= 100 ? 'green' : 'orange'} /></Col>
        <Col span={6}><MetricCard title="正常履约机构" value={yearContracts.filter((item) => ['正常履约', '生效中'].includes(item.status)).length} suffix="家" trend="运营稳定" tone="green" /></Col>
        <Col span={6}><MetricCard title="风险机构" value={yearContracts.filter((item) => item.status === '履约预警').length} suffix="家" trend="需 BD 跟进" tone="orange" /></Col>
        <Col span={6}><MetricCard title="违约终止机构" value={yearContracts.filter((item) => item.status.includes('终止')).length} suffix="家" trend="权益已同步冻结" tone="red" /></Col>
        <Col span={6}><MetricCard title="权益发放金额" value={(benefits.filter((item) => item.state === '已发放').reduce((sum, item) => sum + item.actualAmount, 0) / 10000).toFixed(1)} suffix="万元" trend="计划执行 71.8%" /></Col>
      </Row>

      <Row gutter={[16, 16]} className="section-row overview-primary">
        <Col span={16}>
          <Card bordered={false} className="chart-card" title="目标 / 实际广告消耗" extra={<Segmented size="small" options={['月度', '累计']} />}>
            <ReactECharts style={{ height: 300 }} option={{
              color: ['#d7e6ff', '#2878ff'],
              tooltip: { trigger: 'axis', valueFormatter: (value: number) => `${(value / 10000).toFixed(1)} 万元` },
              legend: { top: 0, right: 0, data: ['月度目标', '实际消耗'] },
              grid: { top: 48, left: 56, right: 20, bottom: 32 },
              xAxis: { type: 'category', data: monthly.map((item) => item.month), axisLine: { lineStyle: { color: '#e4e7ec' } }, axisTick: { show: false } },
              yAxis: { type: 'value', axisLabel: { formatter: (value: number) => `${value / 10000}万` }, splitLine: { lineStyle: { color: '#f0f2f5' } } },
              series: [
                { name: '月度目标', type: 'bar', barWidth: 18, data: monthly.map((item) => item.target), itemStyle: { borderRadius: [3, 3, 0, 0] } },
                { name: '实际消耗', type: 'bar', barWidth: 18, data: monthly.map((item) => item.actual), itemStyle: { borderRadius: [3, 3, 0, 0] } },
              ],
            }} />
          </Card>
        </Col>
        <Col span={8}>
          <Card bordered={false} className="chart-card" title="履约状态分布" extra={<Button type="link" onClick={() => navigate('/performance/overview')}>查看详情</Button>}>
            <ReactECharts style={{ height: 300 }} option={{
              color: ['#12b76a', '#f79009', '#f04438', '#98a2b3'],
              tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 家（{d}%）' },
              legend: { bottom: 0, icon: 'circle' },
              series: [{ type: 'pie', radius: ['52%', '75%'], center: ['50%', '43%'], label: { show: false }, data: statusCount }],
              graphic: [{ type: 'text', left: 'center', top: '35%', style: { text: `${yearContracts.length}\n签约机构`, textAlign: 'center', fontSize: 18, fontWeight: 700, lineHeight: 28, fill: '#101828' } }],
            }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} className="section-row overview-secondary">
        <Col span={15}>
          <Card bordered={false} className="chart-card" title="签约节奏" extra={<Text type="secondary">月度新增机构与累计金额 · 截至 10 月</Text>}>
            <ReactECharts style={{ height: 280 }} option={{
              color: ['#2878ff', '#12b76a'],
              tooltip: { trigger: 'axis' },
              legend: { top: 0, right: 0 },
              grid: { top: 46, left: 48, right: 58, bottom: 28 },
              xAxis: { type: 'category', data: signedTrend.map((item) => item.month), axisTick: { show: false } },
              yAxis: [
                { type: 'value', name: '机构数', splitLine: { lineStyle: { color: '#f0f2f5' } } },
                { type: 'value', name: '金额', axisLabel: { formatter: (value: number) => `${value / 10000}万` }, splitLine: { show: false } },
              ],
              series: [
                { name: '新增机构', type: 'bar', barWidth: 16, data: signedTrend.map((item) => item.count), itemStyle: { borderRadius: [3, 3, 0, 0] } },
                { name: '累计签约金额', type: 'line', smooth: true, yAxisIndex: 1, symbolSize: 7, data: signedTrend.map((item) => item.amount) },
              ],
            }} />
          </Card>
        </Col>
        <Col span={9}>
          <Card bordered={false} className="chart-card" title="梯度签约分布">
            <ReactECharts style={{ height: 280 }} option={{
              color: ['#2878ff', '#65a1ff', '#b7d2ff'],
              tooltip: { trigger: 'item' },
              xAxis: { type: 'category', data: ['旗舰', '卓越', '成长'], axisTick: { show: false } },
              yAxis: { type: 'value', splitLine: { lineStyle: { color: '#f0f2f5' } } },
              grid: { top: 20, left: 40, right: 15, bottom: 30 },
              series: [{ type: 'bar', barWidth: 44, data: ['旗舰', '卓越', '成长'].map((tier) => yearContracts.filter((item) => item.tier === tier).length), itemStyle: { borderRadius: [5, 5, 0, 0], color: (params: { dataIndex: number }) => ['#2878ff', '#65a1ff', '#b7d2ff'][params.dataIndex] } }],
            }} />
          </Card>
        </Col>
      </Row>

      <Card
        bordered={false}
        className="risk-center section-row"
        title={<span className="risk-center-title"><i className="risk-pulse" />风险处置中心</span>}
        extra={<Button type="link" onClick={() => navigate('/performance/warnings')}>进入全部预警 <ArrowRightOutlined /></Button>}
      >
        <Row gutter={18}>
          <Col span={17}>
            <Table
              className="risk-table"
              size="small"
              rowKey="id"
              pagination={false}
              dataSource={riskRows}
              scroll={{ x: 760 }}
              columns={[
                { title: '风险机构', dataIndex: 'institutionId', width: 170, render: (id: string) => <Space><Badge status={riskRows.find((item) => item.institutionId === id)?.consecutiveLow === 3 ? 'error' : 'warning'} /><b>{institutionMap.get(id)?.shortName}</b></Space> },
                { title: '梯度', dataIndex: 'tier', render: (value: string) => <Tag>{value}</Tag> },
                { title: '连续不达标', dataIndex: 'consecutiveLow', render: (value: number) => <Text type={value >= 3 ? 'danger' : 'warning'} strong>{value} 个月</Text> },
                { title: '最近履约率', render: (_, item) => {
                  const latest = yearPerformance.filter((p) => p.contractId === item.id).at(-1)
                  return <ProgressCell rate={latest?.rate ?? 0} />
                } },
                { title: '预计缺口', render: (_, item) => {
                  const latest = yearPerformance.filter((p) => p.contractId === item.id).at(-1)
                  return <span className="decision-gap">{formatMoney(Math.max(0, (latest?.target ?? 0) - (latest?.actual ?? 0)), true)}</span>
                } },
                { title: '处理 SLA', dataIndex: 'consecutiveLow', render: (value: number) => <Tag color={value >= 3 ? 'error' : 'warning'}>{value >= 3 ? '今日处理' : '48 小时'}</Tag> },
                { title: '状态', dataIndex: 'status', render: (value: string) => <StatusTag status={value} breach={value === '违约终止'} /> },
              ]}
            />
          </Col>
          <Col span={7}>
            <div className="todo-panel">
              <h4>行动队列 <Badge count={todoItems.reduce((sum, item) => sum + item.count, 0)} overflowCount={99} /></h4>
              <List dataSource={todoItems} renderItem={(item) => (
                <List.Item onClick={() => navigate(item.path)} className="todo-item">
                  <Space><span className="todo-icon" style={{ color: item.color, background: `${item.color}14` }}>{item.icon}</span><b>{item.title}</b></Space>
                  <Space><strong>{item.count}</strong><ArrowRightOutlined /></Space>
                </List.Item>
              )} />
            </div>
          </Col>
        </Row>
      </Card>
    </>
  )
}
