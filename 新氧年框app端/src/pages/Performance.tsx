import { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Descriptions, Divider, Form, Input, Modal, Row, Select, Space, Table, Tag, Typography, message } from 'antd'
import { CheckOutlined, CommentOutlined, ExportOutlined, EyeOutlined } from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { AIInsightCard, DetailDrawer, downloadCsv, formatMoney, MetricCard, PageHeader, ProgressCell, StatusTag } from '../components/Common'
import { useAppStore } from '../store'
import type { MonthlyPerformance, Warning } from '../types'

const { Text, Title } = Typography

function usePerformanceData() {
  const institutions = useAppStore((state) => state.institutions)
  const contracts = useAppStore((state) => state.contracts)
  const performances = useAppStore((state) => state.monthlyPerformances)
  return {
    institutions,
    contracts,
    performances,
    institutionMap: useMemo(() => new Map(institutions.map((item) => [item.id, item])), [institutions]),
    contractMap: useMemo(() => new Map(contracts.map((item) => [item.id, item])), [contracts]),
  }
}

export function PerformanceOverview() {
  const { institutions, contracts, performances, institutionMap } = usePerformanceData()
  const selectedYear = useAppStore((state) => state.selectedYear)
  const active = performances.filter((item) => item.year === selectedYear && item.actual > 0)
  const latestMonth = Math.max(0, ...active.map((item) => item.month))
  const current = active.filter((item) => item.month === latestMonth)
  const target = active.reduce((sum, item) => sum + item.target, 0)
  const actual = active.reduce((sum, item) => sum + item.actual, 0)
  const rate = target ? actual / target * 100 : 0
  const monthData = Array.from({ length: 12 }, (_, index) => {
    const rows = active.filter((item) => item.month === index + 1)
    return { month: `${index + 1}月`, target: rows.reduce((s, i) => s + i.target, 0), actual: rows.reduce((s, i) => s + i.actual, 0), rate: rows.reduce((s, i) => s + i.actual, 0) / Math.max(rows.reduce((s, i) => s + i.target, 0), 1) * 100 }
  })
  const cityData = [...new Set(institutions.map((item) => item.city))].map((city) => {
    const ids = institutions.filter((item) => item.city === city).map((item) => item.id)
    const rows = current.filter((item) => ids.includes(item.institutionId))
    return { city, rate: rows.length ? rows.reduce((sum, item) => sum + item.rate, 0) / rows.length : 0 }
  }).sort((a, b) => b.rate - a.rate).slice(0, 10)
  const statusData = ['正常', '预警', '异常'].map((name) => ({ name, value: current.filter((item) => item.status === name).length }))
  const streakData = [0, 1, 2, 3].map((count) => ({ name: count === 0 ? '无连续不达标' : `连续${count}月`, value: contracts.filter((item) => item.consecutiveLow === count || (count === 3 && item.consecutiveLow >= 3)).length }))

  return (
    <>
      <PageHeader title="履约总览" description={latestMonth ? `截至 ${selectedYear} 年 ${latestMonth} 月，监控目标、实际、风险与城市表现` : `${selectedYear} 年合同尚未进入履约期，当前展示签约准备数据`} />
      <Row gutter={16} className="metric-grid">
        <Col span={4}><MetricCard title="累计目标消耗" value={(target / 10000).toFixed(1)} suffix="万元" /></Col>
        <Col span={4}><MetricCard title="累计实际消耗" value={(actual / 10000).toFixed(1)} suffix="万元" tone="green" /></Col>
        <Col span={4}><MetricCard title="整体履约率" value={rate.toFixed(1)} suffix="%" tone={rate >= 100 ? 'green' : 'orange'} /></Col>
        <Col span={3}><MetricCard title="正常机构" value={current.filter((item) => item.status === '正常').length} tone="green" /></Col>
        <Col span={3}><MetricCard title="预警机构" value={current.filter((item) => item.status === '预警').length} tone="orange" /></Col>
        <Col span={3}><MetricCard title="异常机构" value={current.filter((item) => item.status === '异常').length} tone="red" /></Col>
        <Col span={3}><MetricCard title="连续低履约" value={contracts.filter((item) => item.consecutiveLow >= 2).length} tone="red" /></Col>
      </Row>
      <Row gutter={[16, 16]} className="section-row">
        <Col span={16}><Card bordered={false} title="月度目标 / 实际消耗">
          <ReactECharts style={{ height: 300 }} option={{
            color: ['#d7e6ff', '#2878ff', '#12b76a'],
            tooltip: { trigger: 'axis' }, legend: { top: 0, right: 0 }, grid: { top: 45, left: 55, right: 55, bottom: 30 },
            xAxis: { type: 'category', data: monthData.map((item) => item.month) },
            yAxis: [{ type: 'value', axisLabel: { formatter: (value: number) => `${value / 10000}万` }, splitLine: { lineStyle: { color: '#f0f2f5' } } }, { type: 'value', axisLabel: { formatter: '{value}%' }, splitLine: { show: false } }],
            series: [
              { name: '目标', type: 'bar', barWidth: 18, data: monthData.map((item) => item.target) },
              { name: '实际', type: 'bar', barWidth: 18, data: monthData.map((item) => item.actual) },
              { name: '履约率', type: 'line', yAxisIndex: 1, smooth: true, data: monthData.map((item) => item.rate.toFixed(1)) },
            ],
          }} />
        </Card></Col>
        <Col span={8}><Card bordered={false} title="当月履约状态">
          <ReactECharts style={{ height: 300 }} option={{
            color: ['#12b76a', '#f79009', '#f04438'], tooltip: { trigger: 'item' }, legend: { bottom: 0 },
            series: [{ type: 'pie', radius: ['50%', '72%'], center: ['50%', '44%'], label: { formatter: '{b}\n{c} 家' }, data: statusData }],
          }} />
        </Card></Col>
        <Col span={12}><Card bordered={false} title="履约率趋势">
          <ReactECharts style={{ height: 260 }} option={{
            color: ['#2878ff'], tooltip: { trigger: 'axis' }, grid: { top: 25, left: 45, right: 20, bottom: 30 },
            xAxis: { type: 'category', data: monthData.map((item) => item.month) }, yAxis: { type: 'value', min: 60, axisLabel: { formatter: '{value}%' }, splitLine: { lineStyle: { color: '#f0f2f5' } } },
            series: [{ type: 'line', smooth: true, symbolSize: 8, areaStyle: { opacity: .08 }, markLine: { data: [{ yAxis: 100, name: '达标线' }, { yAxis: 80, name: '异常线' }] }, data: monthData.map((item) => item.rate.toFixed(1)) }],
          }} />
        </Card></Col>
        <Col span={6}><Card bordered={false} title="连续不达标分布">
          <ReactECharts style={{ height: 260 }} option={{
            color: ['#2878ff'], tooltip: { trigger: 'axis' }, grid: { top: 15, left: 38, right: 10, bottom: 45 },
            xAxis: { type: 'category', data: streakData.map((item) => item.name), axisLabel: { rotate: 25 } }, yAxis: { type: 'value', minInterval: 1 },
            series: [{ type: 'bar', data: streakData.map((item, index) => ({ value: item.value, itemStyle: { color: ['#12b76a', '#65a1ff', '#f79009', '#f04438'][index] } })) }],
          }} />
        </Card></Col>
        <Col span={6}><Card bordered={false} title="城市履约表现">
          <ReactECharts style={{ height: 260 }} option={{
            tooltip: { trigger: 'axis' }, grid: { top: 10, left: 50, right: 25, bottom: 25 },
            xAxis: { type: 'value', min: 60, axisLabel: { formatter: '{value}%' } }, yAxis: { type: 'category', data: cityData.slice(0, 6).reverse().map((item) => item.city) },
            series: [{ type: 'bar', data: cityData.slice(0, 6).reverse().map((item) => ({ value: item.rate.toFixed(1), itemStyle: { color: item.rate >= 100 ? '#12b76a' : item.rate >= 80 ? '#f79009' : '#f04438' } })) }],
          }} />
        </Card></Col>
      </Row>
    </>
  )
}

export function MonthlyPerformancePage() {
  const { performances, contracts, institutionMap, contractMap } = usePerformanceData()
  const [query, setQuery] = useState('')
  const [month, setMonth] = useState<number>()
  const [status, setStatus] = useState<string>()
  const [detail, setDetail] = useState<MonthlyPerformance>()
  const rows = performances.filter((item) => item.actual > 0 && (!query || institutionMap.get(item.institutionId)?.name.includes(query) || item.contractId.includes(query)) && (!month || item.month === month) && (!status || item.status === status))
  const institutionPerformances = detail ? performances.filter((item) => item.institutionId === detail.institutionId) : []
  return (
    <>
      <PageHeader title="月度履约明细" description="履约率 = 实际广告消耗 / 月度目标消耗 × 100%；低于 80% 判定异常" extra={<Button icon={<ExportOutlined />} onClick={() => downloadCsv('月度履约明细.csv', ['机构', '合同', '月份', '目标', '实际', '履约率', '状态'], rows.map((item) => [institutionMap.get(item.institutionId)?.name ?? '', item.contractId, item.month, item.target, item.actual, item.rate, item.status]))}>导出</Button>} />
      <div className="filter-bar"><Space wrap>
        <Input.Search allowClear placeholder="机构 / 合同编号" style={{ width: 260 }} onSearch={setQuery} />
        <Select allowClear placeholder="月份" style={{ width: 110 }} onChange={setMonth} options={Array.from({ length: 12 }, (_, i) => ({ value: i + 1, label: `${i + 1}月` }))} />
        <Select allowClear placeholder="履约状态" style={{ width: 120 }} onChange={setStatus} options={['正常', '预警', '异常'].map((value) => ({ value }))} />
      </Space></div>
      <Card bordered={false} className="table-card">
        <Table rowKey="id" dataSource={rows} scroll={{ x: 1350 }} pagination={{ pageSize: 15, showSizeChanger: true }} columns={[
          { title: '机构', dataIndex: 'institutionId', fixed: 'left', width: 180, render: (value: string) => <div><b>{institutionMap.get(value)?.shortName}</b><br /><Text type="secondary">{institutionMap.get(value)?.city}</Text></div> },
          { title: '合同', dataIndex: 'contractId', width: 150 },
          { title: '年度', dataIndex: 'year', width: 75 },
          { title: '梯度', dataIndex: 'contractId', width: 80, render: (value: string) => <Tag>{contractMap.get(value)?.tier}</Tag> },
          { title: '月份', dataIndex: 'month', width: 75, sorter: (a: MonthlyPerformance, b: MonthlyPerformance) => a.month - b.month, render: (value: number) => `${value}月` },
          { title: '月度目标', dataIndex: 'target', width: 125, render: (value: number) => formatMoney(value) },
          { title: '实际消耗', dataIndex: 'actual', width: 125, render: (value: number) => formatMoney(value) },
          { title: '履约率', dataIndex: 'rate', width: 170, sorter: (a: MonthlyPerformance, b: MonthlyPerformance) => a.rate - b.rate, render: (value: number) => <ProgressCell rate={value} /> },
          { title: '连续不达标', dataIndex: 'consecutiveLow', width: 110, render: (value: number) => value ? <Text type={value >= 3 ? 'danger' : 'warning'} strong>{value} 个月</Text> : '-' },
          { title: '状态', dataIndex: 'status', width: 95, render: (value: string) => <StatusTag status={value} /> },
          { title: '权益状态', dataIndex: 'contractId', width: 105, render: (value: string) => contractMap.get(value)?.status.includes('终止') ? <StatusTag status="已冻结" /> : <StatusTag status="正常" /> },
          { title: '操作', fixed: 'right', width: 85, render: (_: unknown, item: MonthlyPerformance) => <Button type="link" icon={<EyeOutlined />} onClick={() => setDetail(item)}>详情</Button> },
        ]} />
      </Card>
      <DetailDrawer open={!!detail} title={detail && <Space><b>{institutionMap.get(detail.institutionId)?.name}</b><StatusTag status={contractMap.get(detail.contractId)?.status ?? ''} breach={contractMap.get(detail.contractId)?.status === '违约终止'} /></Space>} onClose={() => setDetail(undefined)} width={920}>
        {detail && <>
          <Descriptions column={4} size="small" bordered items={[
            { key: 'contract', label: '合同', children: detail.contractId },
            { key: 'tier', label: '梯度', children: contractMap.get(detail.contractId)?.tier },
            { key: 'target', label: '年度目标', children: formatMoney(contractMap.get(detail.contractId)?.target ?? 0) },
            { key: 'progress', label: '年度进度', children: `${detail.month}/12` },
          ]} />
          <div className="drawer-section" style={{ marginTop: 22 }}><h4>12 个月履约时间轴</h4><div style={{ overflowX: 'auto' }}><div className="month-timeline">
            {institutionPerformances.map((item) => <div key={item.id} className={`month-cell ${item.actual === 0 ? 'future' : item.status === '异常' ? 'error' : item.status === '预警' ? 'warning' : 'normal'}`}><strong>{item.month}月</strong><b>{item.actual ? `${item.rate}%` : '--'}</b><small>{item.actual ? formatMoney(item.actual, true) : '待履约'}</small></div>)}
          </div></div></div>
          <div className="drawer-section"><h4>月度目标 / 实际趋势</h4><ReactECharts style={{ height: 280 }} option={{
            color: ['#b7d2ff', '#2878ff'], tooltip: { trigger: 'axis' }, legend: {}, grid: { top: 35, left: 50, right: 15, bottom: 25 },
            xAxis: { type: 'category', data: institutionPerformances.map((item) => `${item.month}月`) }, yAxis: { type: 'value', axisLabel: { formatter: (value: number) => `${value / 10000}万` } },
            series: [{ name: '目标', type: 'bar', data: institutionPerformances.map((item) => item.target) }, { name: '实际', type: 'line', smooth: true, data: institutionPerformances.map((item) => item.actual) }],
          }} /></div>
          <AIInsightCard score={detail.consecutiveLow >= 3 ? 88 : detail.rate < 80 ? 72 : 31} title="AI 履约风险识别" conclusion={detail.rate < 80 ? '近期消耗节奏低于年度计划，预计年末存在目标缺口。' : '当前履约节奏整体稳定，建议保持月度投放强度。'} suggestions={detail.rate < 80 ? ['安排 BD 专项跟进', '调整下月投放预算', '冻结条件型权益'] : ['维持预算节奏', '关注季末波动']} evidence={`近 3 个月履约率、消耗趋势、连续不达标 ${detail.consecutiveLow} 个月`} />
        </>}
      </DetailDrawer>
    </>
  )
}

export function PerformanceWarnings() {
  const warnings = useAppStore((state) => state.warnings)
  const followWarning = useAppStore((state) => state.followWarning)
  const resolveWarning = useAppStore((state) => state.resolveWarning)
  const { institutionMap } = usePerformanceData()
  const [status, setStatus] = useState<string>()
  const [level, setLevel] = useState<string>()
  const [detail, setDetail] = useState<Warning>()
  const [action, setAction] = useState<{ item: Warning; type: 'follow' | 'resolve' }>()
  const [note, setNote] = useState('')
  const data = warnings.filter((item) => (!status || item.status === status) && (!level || item.level === level))
  const submitAction = () => {
    if (!action || !note.trim()) return
    action.type === 'follow' ? followWarning(action.item.id, note) : resolveWarning(action.item.id, note)
    message.success(action.type === 'follow' ? 'BD 跟进记录已保存' : '风险已标记处理完成')
    setAction(undefined)
    setNote('')
  }
  return (
    <>
      <PageHeader title="履约风险预警" description="识别当月低履约、连续不达标、累计严重落后及到期风险" />
      <Row gutter={16} className="metric-grid">
        <Col span={6}><MetricCard title="待处理预警" value={warnings.filter((item) => item.status === '待处理').length} tone="red" /></Col>
        <Col span={6}><MetricCard title="跟进中" value={warnings.filter((item) => item.status === '跟进中').length} tone="orange" /></Col>
        <Col span={6}><MetricCard title="高风险" value={warnings.filter((item) => item.level === '高').length} tone="red" /></Col>
        <Col span={6}><MetricCard title="本月已处理" value={warnings.filter((item) => item.status === '已完成').length} tone="green" /></Col>
      </Row>
      <div className="filter-bar section-row"><Space><Select allowClear placeholder="风险等级" style={{ width: 120 }} onChange={setLevel} options={['高', '中', '低'].map((value) => ({ value }))} /><Select allowClear placeholder="处理状态" style={{ width: 120 }} onChange={setStatus} options={['待处理', '跟进中', '已完成'].map((value) => ({ value }))} /></Space></div>
      <Card bordered={false} className="table-card"><Table rowKey="id" dataSource={data} columns={[
        { title: '风险等级', dataIndex: 'level', render: (value: string) => <Tag color={value === '高' ? 'error' : value === '中' ? 'warning' : 'blue'}>{value}风险</Tag> },
        { title: '机构', dataIndex: 'institutionId', render: (value: string) => <b>{institutionMap.get(value)?.name}</b> },
        { title: '预警类型', dataIndex: 'type' },
        { title: '风险说明', dataIndex: 'title' },
        { title: '负责人', dataIndex: 'owner' },
        { title: '创建时间', dataIndex: 'createdAt' },
        { title: '状态', dataIndex: 'status', render: (value: string) => <StatusTag status={value} /> },
        { title: '操作', width: 230, render: (_: unknown, item: Warning) => <Space size={2}><Button type="link" onClick={() => setDetail(item)}>详情</Button><Button type="link" icon={<CommentOutlined />} disabled={item.status === '已完成'} onClick={() => setAction({ item, type: 'follow' })}>BD 跟进</Button><Button type="link" icon={<CheckOutlined />} disabled={item.status === '已完成'} onClick={() => setAction({ item, type: 'resolve' })}>处理完成</Button></Space> },
      ]} /></Card>
      <DetailDrawer open={!!detail} title="履约风险详情" onClose={() => setDetail(undefined)}>
        {detail && <><Descriptions bordered column={1} items={[
          { key: 'institution', label: '机构', children: institutionMap.get(detail.institutionId)?.name },
          { key: 'type', label: '预警类型', children: detail.type },
          { key: 'level', label: '风险等级', children: <Tag color={detail.level === '高' ? 'error' : 'warning'}>{detail.level}</Tag> },
          { key: 'detail', label: '风险说明', children: detail.detail },
          { key: 'owner', label: '负责人', children: detail.owner },
          { key: 'note', label: '跟进备注', children: detail.note ?? '暂无' },
        ]} /><Divider /><AIInsightCard score={detail.level === '高' ? 89 : 64} title="AI 下降原因分析" conclusion="预算释放节奏与计划存在偏差，核心项目曝光转化下降是主要影响因素。" suggestions={['复盘高消耗项目', '调整投放结构', '48 小时内 BD 回访']} evidence="月度消耗、项目点击率、咨询转化与历史同期对比" /></>}
      </DetailDrawer>
      <Modal title={action?.type === 'follow' ? '记录 BD 跟进' : '确认处理完成'} open={!!action} onCancel={() => setAction(undefined)} okButtonProps={{ disabled: !note.trim() }} onOk={submitAction}>
        <Form layout="vertical"><Form.Item label={action?.type === 'follow' ? '跟进记录' : '处理结果'} required><Input.TextArea rows={4} value={note} onChange={(e) => setNote(e.target.value)} placeholder="请填写具体沟通情况或处理结果" /></Form.Item></Form>
      </Modal>
    </>
  )
}

export function InstitutionAnalysis() {
  const { institutions, contracts, performances } = usePerformanceData()
  const [institutionId, setInstitutionId] = useState(institutions[3]?.id)
  const institution = institutions.find((item) => item.id === institutionId)
  const contract = contracts.find((item) => item.institutionId === institutionId)
  const rows = performances.filter((item) => item.institutionId === institutionId)
  const current = rows.filter((item) => item.actual > 0).at(-1)
  const risk = contract?.consecutiveLow && contract.consecutiveLow >= 3 ? 91 : current && current.rate < 80 ? 76 : current && current.rate < 100 ? 51 : 24
  return (
    <>
      <PageHeader title="机构履约分析" description="切换机构查看 AI 风险评分、原因、建议及完整数据依据" extra={<Select showSearch optionFilterProp="label" value={institutionId} onChange={setInstitutionId} style={{ width: 320 }} options={institutions.map((item) => ({ value: item.id, label: `${item.name} · ${item.city}` }))} />} />
      {institution && contract && <>
        <Row gutter={16}>
          <Col span={16}><Card bordered={false}>
            <Space size={18}><div className="institution-avatar">{institution.shortName.slice(0, 2)}</div><div><Title level={3}>{institution.name}</Title><Space><Tag>{institution.city}</Tag><Tag>{institution.level}级机构</Tag><Text type="secondary">BD：{institution.bd}</Text><StatusTag status={contract.status} breach={contract.status === '违约终止'} /></Space></div></Space>
            <Divider />
            <Row gutter={24}><Col span={6}><StatisticBlock label="签约金额" value={formatMoney(contract.amount)} /></Col><Col span={6}><StatisticBlock label="年度目标" value={formatMoney(contract.target)} /></Col><Col span={6}><StatisticBlock label="当前履约率" value={`${current?.rate ?? 0}%`} /></Col><Col span={6}><StatisticBlock label="连续不达标" value={`${contract.consecutiveLow} 个月`} danger={contract.consecutiveLow >= 3} /></Col></Row>
          </Card></Col>
          <Col span={8}><AIInsightCard score={risk} title="AI 履约风险评分" conclusion={risk >= 75 ? '高概率触发年度违约规则，需要立即干预投放节奏。' : risk >= 45 ? '履约节奏存在波动，建议持续跟踪下月预算释放。' : '机构履约稳定，年末目标可按当前节奏完成。'} suggestions={risk >= 75 ? ['BD 专项沟通', '重排投放预算', '预冻结待发权益'] : ['关注环比趋势', '优化权益激励']} evidence="近 10 月履约率、连续低履约、城市基准、梯度目标" /></Col>
        </Row>
        <Row gutter={16} className="section-row">
          <Col span={16}><Card bordered={false} title="月度履约趋势"><ReactECharts style={{ height: 320 }} option={{
            color: ['#b7d2ff', '#2878ff'], tooltip: { trigger: 'axis' }, legend: {}, grid: { top: 40, left: 55, right: 20, bottom: 30 },
            xAxis: { type: 'category', data: rows.map((item) => `${item.month}月`) }, yAxis: { type: 'value', axisLabel: { formatter: (value: number) => `${value / 10000}万` } },
            series: [{ name: '月度目标', type: 'bar', data: rows.map((item) => item.target) }, { name: '实际消耗', type: 'line', smooth: true, data: rows.map((item) => item.actual) }],
          }} /></Card></Col>
          <Col span={8}><Card bordered={false} title="分析结论与建议" className="analysis-notes">
            <Alert type={risk >= 75 ? 'error' : risk >= 45 ? 'warning' : 'success'} showIcon message={risk >= 75 ? '建议立即干预' : risk >= 45 ? '建议持续跟进' : '履约健康'} />
            <div><b>下降原因</b><p>近期预算释放速度低于计划，重点品类投放转化波动，导致实际消耗未达到月度基准。</p></div>
            <div><b>权益优化</b><p>将后续营销补贴与下一月履约率绑定，优先释放可快速带动投放的流量权益。</p></div>
            <div><b>建议措施</b><p>由 BD 在 48 小时内完成预算确认，并建立未来三周逐周消耗目标。</p></div>
          </Card></Col>
        </Row>
      </>}
    </>
  )
}

function StatisticBlock({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return <div className="stat-block"><Text type="secondary">{label}</Text><strong style={{ color: danger ? 'var(--danger)' : undefined }}>{value}</strong></div>
}
