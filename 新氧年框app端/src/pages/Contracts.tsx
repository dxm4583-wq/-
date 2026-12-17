import { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Descriptions, Divider, Form, Input, InputNumber, Modal, Popconfirm, Progress, Radio, Row, Select, Space, Table, Tabs, Tag, Timeline, Typography, message } from 'antd'
import { CheckOutlined, CloseOutlined, EditOutlined, EyeOutlined, FileTextOutlined, RedoOutlined, StopOutlined } from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { AIInsightCard, DetailDrawer, downloadCsv, formatMoney, MetricCard, PageHeader, ProgressCell, StatusTag } from '../components/Common'
import { useAppStore } from '../store'
import type { ChangeRecord, Contract, Renewal } from '../types'

const { Text, Title } = Typography

function useContractLookups() {
  const institutions = useAppStore((state) => state.institutions)
  return {
    institutions,
    institutionMap: useMemo(() => new Map(institutions.map((item) => [item.id, item])), [institutions]),
  }
}

function Lifecycle({ contract }: { contract: Contract }) {
  const isTerminated = contract.status.includes('终止')
  const steps = [
    { title: '创建草稿', done: true },
    { title: '审批通过', done: contract.status !== '草稿' && contract.status !== '待审批' },
    { title: '合同签署', done: !!contract.signedAt },
    { title: '正式生效', done: ['生效中', '正常履约', '履约预警', '违约终止', '提前终止', '已完成', '已到期'].includes(contract.status) },
    { title: isTerminated ? '合同终止' : '履约执行', done: ['正常履约', '履约预警', '违约终止', '提前终止', '已完成', '已到期'].includes(contract.status), danger: isTerminated },
    { title: isTerminated ? contract.status : '到期完成', done: ['已完成', '已到期'].includes(contract.status), danger: isTerminated },
  ]
  return <div className="lifecycle">{steps.map((step, index) => <div key={step.title} className={`lifecycle-step ${step.done ? 'done' : ''} ${step.danger ? 'danger' : ''}`}><div><span className="lifecycle-dot">{step.done ? '✓' : index + 1}</span><small>{step.title}</small></div>{index < steps.length - 1 && <span className="lifecycle-line" />}</div>)}</div>
}

function ContractDetail({ contract }: { contract: Contract }) {
  const institutions = useAppStore((state) => state.institutions)
  const benefits = useAppStore((state) => state.benefitPlans)
  const performances = useAppStore((state) => state.monthlyPerformances)
  const penalties = useAppStore((state) => state.penalties)
  const changes = useAppStore((state) => state.changes)
  const logs = useAppStore((state) => state.operationLogs)
  const institution = institutions.find((item) => item.id === contract.institutionId)
  const contractBenefits = benefits.filter((item) => item.contractId === contract.id)
  const rows = performances.filter((item) => item.contractId === contract.id)
  const activeRows = rows.filter((item) => item.actual > 0)
  const target = activeRows.reduce((sum, item) => sum + item.target, 0)
  const actual = activeRows.reduce((sum, item) => sum + item.actual, 0)
  const rate = target ? actual / target * 100 : 0
  const penalty = penalties.find((item) => item.contractId === contract.id)
  return <>
    <div className="contract-detail-hero">
      <div><Text type="secondary">合同编号</Text><Title level={3} copyable>{contract.id}</Title><Space><b>{institution?.name}</b><StatusTag status={contract.status} breach={contract.status === '违约终止'} /></Space></div>
      <div><Text type="secondary">签约金额</Text><strong>{formatMoney(contract.amount)}</strong></div>
    </div>
    <Lifecycle contract={contract} />
    <Tabs items={[
      { key: 'basic', label: '基础信息', children: <Descriptions bordered column={2} items={[
        { key: 'institution', label: '签约机构', span: 2, children: institution?.name },
        { key: 'city', label: '城市', children: institution?.city },
        { key: 'bd', label: '负责 BD', children: institution?.bd },
        { key: 'tier', label: '签约方案', children: `${contract.tier}梯度 / ${contract.planId}` },
        { key: 'year', label: '年度', children: contract.year },
        { key: 'amount', label: '签约金额', children: formatMoney(contract.amount) },
        { key: 'target', label: '年度目标', children: formatMoney(contract.target) },
        { key: 'period', label: '合同期限', span: 2, children: `${contract.startDate} ~ ${contract.endDate}` },
      ]} /> },
      { key: 'benefits', label: `权益（${contractBenefits.length}）`, children: <Table size="small" rowKey="id" pagination={false} dataSource={contractBenefits} columns={[
        { title: '权益', dataIndex: 'name' }, { title: '应发', dataIndex: 'plannedAmount', render: (value: number) => formatMoney(value) }, { title: '实发', dataIndex: 'actualAmount', render: (value: number) => formatMoney(value) }, { title: '状态', dataIndex: 'state', render: (value: string) => <StatusTag status={value} /> },
      ]} /> },
      { key: 'performance', label: '履约表现', children: <><Row gutter={16}><Col span={8}><MetricCard title="累计目标" value={formatMoney(target, true)} /></Col><Col span={8}><MetricCard title="累计实际" value={formatMoney(actual, true)} tone="green" /></Col><Col span={8}><MetricCard title="履约率" value={rate.toFixed(1)} suffix="%" tone={rate >= 100 ? 'green' : rate >= 80 ? 'orange' : 'red'} /></Col></Row><div style={{ overflowX: 'auto', marginTop: 18 }}><div className="month-timeline">{rows.map((item) => <div key={item.id} className={`month-cell ${!item.actual ? 'future' : item.status === '异常' ? 'error' : item.status === '预警' ? 'warning' : 'normal'}`}><strong>{item.month}月</strong><b>{item.actual ? `${item.rate}%` : '--'}</b><small>{item.actual ? formatMoney(item.actual, true) : '待履约'}</small></div>)}</div></div></> },
      { key: 'breach', label: '违约信息', children: penalty ? <><Alert type="error" showIcon message={penalty.reason} description={`触发时间：${penalty.triggeredAt}`} /><Descriptions style={{ marginTop: 16 }} bordered column={2} items={[
        { key: 'status', label: '执行状态', children: <StatusTag status={penalty.status} breach={penalty.status === '已终止'} /> },
        { key: 'operator', label: '执行人', children: penalty.operator ?? '-' },
        { key: 'terminated', label: '合同终止', children: penalty.terminated ? '已终止' : '未终止' },
        { key: 'frozen', label: '权益冻结', children: penalty.frozen ? '已冻结' : '未冻结' },
      ]} /></> : <Alert type="success" showIcon message="该合同暂无违约记录" /> },
      { key: 'logs', label: '完整日志', children: <Timeline items={[
        ...changes.filter((item) => item.contractId === contract.id).map((item) => ({ color: 'orange', children: <><b>{item.createdAt} · 合同变更</b><br />{item.field}：{item.before} → {item.after}</> })),
        ...logs.filter((item) => item.bizId === contract.id).map((item) => ({ color: item.action.includes('终止') || item.action.includes('违约') ? 'red' : 'blue', children: <><b>{item.createdAt} · {item.action}</b><br />{item.detail}<br /><Text type="secondary">操作人：{item.operator}</Text></> })),
        { color: 'gray', children: <><b>{contract.createdAt}</b><br />合同创建</> },
      ]} /> },
    ]} />
  </>
}

export function AllContracts() {
  const contracts = useAppStore((state) => state.contracts)
  const submitChange = useAppStore((state) => state.submitChange)
  const terminateContract = useAppStore((state) => state.terminateContract)
  const renewals = useAppStore((state) => state.renewals)
  const startRenewal = useAppStore((state) => state.startRenewal)
  const { institutions, institutionMap } = useContractLookups()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<string>()
  const [year, setYear] = useState<number>()
  const [detail, setDetail] = useState<Contract>()
  const [changing, setChanging] = useState<Contract>()
  const [terminating, setTerminating] = useState<Contract>()
  const [changeForm] = Form.useForm()
  const [terminationForm] = Form.useForm()
  const data = contracts.filter((item) => (!query || item.id.includes(query) || institutionMap.get(item.institutionId)?.name.includes(query)) && (!status || item.status === status) && (!year || item.year === year))
  const createChange = () => changeForm.validateFields().then((values) => {
    if (!changing) return
    const beforeMap: Record<string, string> = {
      签约金额: formatMoney(changing.amount),
      消耗目标: formatMoney(changing.target),
      权益金额: formatMoney(changing.benefitAmount),
      合同期限: `${changing.startDate} ~ ${changing.endDate}`,
      合同条款: '原合同约定',
    }
    const change: ChangeRecord = {
      id: `CHG-${Date.now()}`,
      contractId: changing.id,
      institutionId: changing.institutionId,
      field: values.field,
      before: beforeMap[values.field],
      after: values.after,
      reason: values.reason,
      applicant: institutionMap.get(changing.institutionId)?.bd ?? '当前用户',
      status: '待审批',
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
    }
    submitChange(change)
    setChanging(undefined)
    changeForm.resetFields()
    message.success('合同变更已提交审批')
  })
  const terminate = () => terminationForm.validateFields().then((values) => {
    if (terminating) terminateContract(terminating.id, values.type, values.reason)
    setTerminating(undefined)
    terminationForm.resetFields()
    message.warning('合同终止处理已完成，权益状态已同步')
  })
  const renewalFor = (contract: Contract) => renewals.find((item) => item.contractId === contract.id)
  return (
    <>
      <PageHeader title="全部合约" description="集中管理合同全生命周期，查看、变更、终止与续约状态" extra={<Button onClick={() => downloadCsv('全部合约.csv', ['编号', '机构', '年度', '金额', '目标', '状态'], data.map((item) => [item.id, institutionMap.get(item.institutionId)?.name ?? '', item.year, item.amount, item.target, item.status]))}>导出全部</Button>} />
      <Row gutter={16} className="metric-grid">
        <Col span={4}><MetricCard title="全部合约" value={contracts.length} /></Col>
        <Col span={4}><MetricCard title="生效 / 正常" value={contracts.filter((item) => ['生效中', '正常履约'].includes(item.status)).length} tone="green" /></Col>
        <Col span={4}><MetricCard title="履约预警" value={contracts.filter((item) => item.status === '履约预警').length} tone="orange" /></Col>
        <Col span={4}><MetricCard title="违约终止" value={contracts.filter((item) => item.status === '违约终止').length} tone="red" /></Col>
        <Col span={4}><MetricCard title="提前终止" value={contracts.filter((item) => item.status === '提前终止').length} tone="red" /></Col>
        <Col span={4}><MetricCard title="待审批 / 签署" value={contracts.filter((item) => ['待审批', '待签署'].includes(item.status)).length} /></Col>
      </Row>
      <div className="filter-bar section-row"><Space wrap>
        <Input.Search allowClear placeholder="机构名 / 合同编号" style={{ width: 260 }} onSearch={setQuery} />
        <Select allowClear placeholder="年度" style={{ width: 110 }} onChange={setYear} options={[...new Set(contracts.map((item) => item.year))].map((value) => ({ value }))} />
        <Select allowClear placeholder="合同状态" style={{ width: 140 }} onChange={setStatus} options={['草稿', '待审批', '待签署', '生效中', '正常履约', '履约预警', '违约终止', '提前终止', '已完成', '已到期'].map((value) => ({ value }))} />
        <Select allowClear placeholder="机构城市" style={{ width: 120 }} options={[...new Set(institutions.map((item) => item.city))].map((value) => ({ value }))} />
      </Space></div>
      <Card bordered={false} className="table-card">
        <Table rowKey="id" dataSource={data} scroll={{ x: 1600 }} columns={[
          { title: '合同编号', dataIndex: 'id', fixed: 'left', width: 150, render: (value: string) => <Text copyable strong>{value}</Text> },
          { title: '机构', dataIndex: 'institutionId', width: 190, render: (value: string) => <div><b>{institutionMap.get(value)?.shortName}</b><br /><Text type="secondary">{institutionMap.get(value)?.city}</Text></div> },
          { title: '年度', dataIndex: 'year', width: 75 },
          { title: '梯度', dataIndex: 'tier', width: 80, render: (value: string) => <Tag>{value}</Tag> },
          { title: '签约金额', dataIndex: 'amount', width: 125, sorter: (a: Contract, b: Contract) => a.amount - b.amount, render: (value: number) => formatMoney(value) },
          { title: '年度目标', dataIndex: 'target', width: 125, render: (value: number) => formatMoney(value) },
          { title: '合同期限', width: 190, render: (_: unknown, item: Contract) => `${item.startDate} ~ ${item.endDate}` },
          { title: '状态', dataIndex: 'status', width: 145, render: (value: string) => <StatusTag status={value} breach={value === '违约终止'} /> },
          { title: '履约进度', width: 170, render: (_: unknown, item: Contract) => <ProgressCell rate={Math.max(0, 100 - item.consecutiveLow * 12)} /> },
          { title: '操作', fixed: 'right', width: 245, render: (_: unknown, item: Contract) => <Space size={1}>
            <Button type="link" icon={<EyeOutlined />} onClick={() => setDetail(item)}>详情</Button>
            <Button type="link" icon={<EditOutlined />} disabled={item.status.includes('终止')} onClick={() => setChanging(item)}>变更</Button>
            <Button type="link" danger icon={<StopOutlined />} disabled={item.status.includes('终止')} onClick={() => setTerminating(item)}>终止</Button>
            <Button type="link" icon={<RedoOutlined />} disabled={!renewalFor(item) || renewalFor(item)?.status === '已发起'} onClick={() => { const renewal = renewalFor(item); if (renewal) { startRenewal(renewal.id); message.success('已生成下一年度续约合同草稿') } }}>续约</Button>
          </Space> },
        ]} pagination={{ pageSize: 12, showSizeChanger: true }} />
      </Card>
      <DetailDrawer open={!!detail} title="合约详情" onClose={() => setDetail(undefined)} width={980}>{detail && <ContractDetail contract={detail} />}</DetailDrawer>
      <Modal title={`合同变更 · ${changing?.id ?? ''}`} open={!!changing} onCancel={() => setChanging(undefined)} onOk={createChange}>
        <Form form={changeForm} layout="vertical">
          <Alert type="info" showIcon message="合同变更需提交审批，通过后自动更新合同" style={{ marginBottom: 16 }} />
          <Form.Item name="field" label="变更类型" rules={[{ required: true }]}><Select options={['签约金额', '合同期限', '消耗目标', '权益金额', '合同条款'].map((value) => ({ value }))} /></Form.Item>
          <Form.Item name="after" label="变更后内容" rules={[{ required: true }]}><Input placeholder="金额请填写纯数字，期限或条款填写完整内容" /></Form.Item>
          <Form.Item name="reason" label="变更原因" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
      <Modal title={`终止合同 · ${terminating?.id ?? ''}`} open={!!terminating} onCancel={() => setTerminating(undefined)} okText="确认终止" okButtonProps={{ danger: true }} onOk={terminate}>
        <Form form={terminationForm} layout="vertical">
          <Alert type="warning" showIcon message="合同终止后，待发权益将冻结，历史发放数据保留" style={{ marginBottom: 16 }} />
          <Form.Item name="type" label="终止类型" rules={[{ required: true }]}><Radio.Group options={['正常到期', '违约终止', '提前解约']} /></Form.Item>
          <Form.Item name="reason" label="终止原因" rules={[{ required: true, min: 5 }]}><Input.TextArea rows={4} /></Form.Item>
        </Form>
      </Modal>
    </>
  )
}

export function ContractChanges() {
  const changes = useAppStore((state) => state.changes)
  const decideChange = useAppStore((state) => state.decideChange)
  const contracts = useAppStore((state) => state.contracts)
  const submitChange = useAppStore((state) => state.submitChange)
  const { institutionMap } = useContractLookups()
  const [status, setStatus] = useState<string>()
  const [open, setOpen] = useState(false)
  const [rejecting, setRejecting] = useState<string>()
  const [reason, setReason] = useState('')
  const [form] = Form.useForm()
  const data = changes.filter((item) => !status || item.status === status)
  const create = () => form.validateFields().then((values) => {
    const contract = contracts.find((item) => item.id === values.contractId)
    if (!contract) return
    submitChange({ id: `CHG-${Date.now()}`, contractId: contract.id, institutionId: contract.institutionId, field: values.field, before: values.before, after: values.after, reason: values.reason, applicant: institutionMap.get(contract.institutionId)?.bd ?? '当前用户', status: '待审批', createdAt: new Date().toLocaleString('zh-CN', { hour12: false }) })
    setOpen(false)
    form.resetFields()
    message.success('变更申请已提交')
  })
  return (
    <>
      <PageHeader title="合约变更记录" description="记录金额、期限、目标、权益和条款变更的前后值及审批轨迹" extra={<Button type="primary" onClick={() => setOpen(true)}>发起变更</Button>} />
      <div className="filter-bar"><Select allowClear placeholder="审批状态" style={{ width: 130 }} onChange={setStatus} options={['待审批', '已通过', '已驳回'].map((value) => ({ value }))} /></div>
      <Card bordered={false} className="table-card"><Table rowKey="id" dataSource={data} locale={{ emptyText: '暂无合同变更记录' }} columns={[
        { title: '变更编号', dataIndex: 'id' },
        { title: '机构', dataIndex: 'institutionId', render: (value: string) => <b>{institutionMap.get(value)?.name}</b> },
        { title: '合同', dataIndex: 'contractId' },
        { title: '变更字段', dataIndex: 'field', render: (value: string) => <Tag color="blue">{value}</Tag> },
        { title: '变更前', dataIndex: 'before' },
        { title: '变更后', dataIndex: 'after', render: (value: string) => <Text strong>{value}</Text> },
        { title: '原因', dataIndex: 'reason' },
        { title: '申请人', dataIndex: 'applicant' },
        { title: '审批人', dataIndex: 'approver', render: (value?: string) => value ?? '-' },
        { title: '时间', dataIndex: 'createdAt' },
        { title: '状态', dataIndex: 'status', render: (value: string) => <StatusTag status={value} /> },
        { title: '操作', width: 150, render: (_: unknown, item: ChangeRecord) => item.status === '待审批' ? <Space><Button type="link" icon={<CheckOutlined />} onClick={() => { decideChange(item.id, true); message.success('变更审批已通过，合同已更新') }}>通过</Button><Button type="link" danger icon={<CloseOutlined />} onClick={() => setRejecting(item.id)}>驳回</Button></Space> : '-' },
      ]} scroll={{ x: 1500 }} /></Card>
      <Modal title="发起合同变更" open={open} onCancel={() => setOpen(false)} onOk={create}>
        <Form form={form} layout="vertical">
          <Form.Item name="contractId" label="合同" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={contracts.filter((item) => !item.status.includes('终止')).map((item) => ({ value: item.id, label: `${item.id} · ${institutionMap.get(item.institutionId)?.name}` }))} /></Form.Item>
          <Form.Item name="field" label="变更字段" rules={[{ required: true }]}><Select options={['签约金额', '合同期限', '消耗目标', '权益金额', '合同条款'].map((value) => ({ value }))} /></Form.Item>
          <Form.Item name="before" label="变更前" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="after" label="变更后" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="reason" label="变更原因" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item>
        </Form>
      </Modal>
      <Modal title="驳回变更申请" open={!!rejecting} onCancel={() => setRejecting(undefined)} okButtonProps={{ danger: true, disabled: !reason.trim() }} onOk={() => { if (rejecting) decideChange(rejecting, false, reason); setRejecting(undefined); setReason(''); message.warning('变更申请已驳回') }}><Input.TextArea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="请输入驳回原因" /></Modal>
    </>
  )
}

export function ContractTerminations() {
  const contracts = useAppStore((state) => state.contracts)
  const benefits = useAppStore((state) => state.benefitPlans)
  const terminateContract = useAppStore((state) => state.terminateContract)
  const { institutionMap } = useContractLookups()
  const [filter, setFilter] = useState('可终止')
  const [selected, setSelected] = useState<Contract>()
  const [form] = Form.useForm()
  const data = contracts.filter((item) => filter === '已终止' ? item.status.includes('终止') : !item.status.includes('终止') && !['草稿', '待审批'].includes(item.status))
  const submit = () => form.validateFields().then((values) => {
    if (selected) terminateContract(selected.id, values.type, values.reason)
    setSelected(undefined)
    form.resetFields()
    message.warning('终止完成，合同与权益状态已联动')
  })
  return (
    <>
      <PageHeader title="合约终止管理" description="处理正常到期、违约终止和提前解约，明确剩余权益后续安排" />
      <Tabs activeKey={filter} onChange={setFilter} items={['可终止', '已终止'].map((key) => ({ key, label: key }))} />
      <Card bordered={false} className="table-card"><Table rowKey="id" dataSource={data} columns={[
        { title: '合同', dataIndex: 'id' },
        { title: '机构', dataIndex: 'institutionId', render: (value: string) => <b>{institutionMap.get(value)?.name}</b> },
        { title: '状态', dataIndex: 'status', render: (value: string) => <StatusTag status={value} breach={value === '违约终止'} /> },
        { title: '合同到期日', dataIndex: 'endDate' },
        { title: '已发权益', render: (_: unknown, item: Contract) => formatMoney(benefits.filter((benefit) => benefit.contractId === item.id && benefit.state === '已发放').reduce((sum, benefit) => sum + benefit.actualAmount, 0)) },
        { title: '待发权益', render: (_: unknown, item: Contract) => formatMoney(benefits.filter((benefit) => benefit.contractId === item.id && benefit.state === '待发放').reduce((sum, benefit) => sum + benefit.plannedAmount, 0)) },
        { title: '冻结权益', render: (_: unknown, item: Contract) => formatMoney(benefits.filter((benefit) => benefit.contractId === item.id && benefit.state === '已冻结').reduce((sum, benefit) => sum + benefit.plannedAmount, 0)) },
        { title: '操作', render: (_: unknown, item: Contract) => filter === '可终止' ? <Button type="link" danger icon={<StopOutlined />} onClick={() => setSelected(item)}>发起终止</Button> : <Button type="link" icon={<EyeOutlined />}>查看记录</Button> },
      ]} /></Card>
      <Modal title="确认合同终止" width={620} open={!!selected} onCancel={() => setSelected(undefined)} okText="确认终止" okButtonProps={{ danger: true }} onOk={submit}>
        {selected && <>
          <Alert type="warning" showIcon message={`${institutionMap.get(selected.institutionId)?.name} · ${selected.id}`} description="请核对已发和待发权益。终止后历史发放保留，全部待发权益自动冻结。" style={{ marginBottom: 16 }} />
          <Row gutter={12} style={{ marginBottom: 18 }}>
            <Col span={12}><Card size="small"><Text type="secondary">已发权益</Text><Title level={4}>{formatMoney(benefits.filter((item) => item.contractId === selected.id && item.state === '已发放').reduce((sum, item) => sum + item.actualAmount, 0))}</Title></Card></Col>
            <Col span={12}><Card size="small"><Text type="secondary">待发权益</Text><Title level={4} type="danger">{formatMoney(benefits.filter((item) => item.contractId === selected.id && item.state === '待发放').reduce((sum, item) => sum + item.plannedAmount, 0))}</Title></Card></Col>
          </Row>
          <Form form={form} layout="vertical">
            <Form.Item name="type" label="终止类型" rules={[{ required: true }]}><Radio.Group options={['正常到期', '违约终止', '提前解约']} /></Form.Item>
            <Form.Item name="reason" label="终止原因" rules={[{ required: true, min: 5 }]}><Input.TextArea rows={4} /></Form.Item>
          </Form>
        </>}
      </Modal>
    </>
  )
}

export function ContractRenewals() {
  const renewals = useAppStore((state) => state.renewals)
  const contracts = useAppStore((state) => state.contracts)
  const performances = useAppStore((state) => state.monthlyPerformances)
  const startRenewal = useAppStore((state) => state.startRenewal)
  const { institutionMap } = useContractLookups()
  const [detail, setDetail] = useState<Renewal>()
  const contractMap = useMemo(() => new Map(contracts.map((item) => [item.id, item])), [contracts])
  return (
    <>
      <PageHeader title="合约续约管理" description="结合历史履约与 AI 推荐梯度，一键发起下一年度合同" />
      <Row gutter={16} className="metric-grid">
        <Col span={6}><MetricCard title="待续约评估" value={renewals.filter((item) => item.status === '待评估').length} tone="orange" /></Col>
        <Col span={6}><MetricCard title="已发起续约" value={renewals.filter((item) => item.status === '已发起').length} /></Col>
        <Col span={6}><MetricCard title="建议升梯" value={renewals.filter((item) => contractMap.get(item.contractId)?.tier !== item.recommendedTier).length} tone="green" /></Col>
        <Col span={6}><MetricCard title="预计续约金额" value={(renewals.reduce((sum, item) => sum + (contractMap.get(item.contractId)?.amount ?? 0), 0) / 10000).toFixed(1)} suffix="万元" /></Col>
      </Row>
      <Card bordered={false} className="table-card section-row"><Table rowKey="id" dataSource={renewals} columns={[
        { title: '机构', dataIndex: 'institutionId', render: (value: string) => <b>{institutionMap.get(value)?.name}</b> },
        { title: '当前合同', dataIndex: 'contractId' },
        { title: '当前梯度', dataIndex: 'contractId', render: (value: string) => contractMap.get(value)?.tier },
        { title: '历史履约', dataIndex: 'contractId', width: 180, render: (value: string) => {
          const rows = performances.filter((item) => item.contractId === value && item.actual > 0)
          const rate = rows.reduce((sum, item) => sum + item.actual, 0) / Math.max(rows.reduce((sum, item) => sum + item.target, 0), 1) * 100
          return <Progress percent={Number(rate.toFixed(1))} size="small" status={rate < 80 ? 'exception' : 'normal'} />
        } },
        { title: '续约年度', dataIndex: 'targetYear' },
        { title: 'AI 推荐梯度', dataIndex: 'recommendedTier', render: (value: string) => <Tag color="blue">{value}</Tag> },
        { title: '状态', dataIndex: 'status', render: (value: string) => <StatusTag status={value} /> },
        { title: '操作', width: 220, render: (_: unknown, item: Renewal) => <Space><Button type="link" icon={<EyeOutlined />} onClick={() => setDetail(item)}>续约分析</Button><Popconfirm title="生成下一年度续约合同草稿？" onConfirm={() => { startRenewal(item.id); message.success('续约合同草稿已生成，可前往全部合约编辑并提交') }}><Button type="link" icon={<RedoOutlined />} disabled={item.status === '已发起'}>一键发起</Button></Popconfirm></Space> },
      ]} /></Card>
      <DetailDrawer open={!!detail} title="AI 续约分析" onClose={() => setDetail(undefined)} width={850}>
        {detail && (() => {
          const contract = contractMap.get(detail.contractId)
          const rows = performances.filter((item) => item.contractId === detail.contractId)
          return <>
            <Descriptions bordered column={2} items={[
              { key: 'institution', label: '机构', span: 2, children: institutionMap.get(detail.institutionId)?.name },
              { key: 'current', label: '当前梯度', children: contract?.tier },
              { key: 'recommend', label: '推荐梯度', children: <Tag color="blue">{detail.recommendedTier}</Tag> },
              { key: 'year', label: '续约年度', children: detail.targetYear },
              { key: 'amount', label: '历史签约金额', children: formatMoney(contract?.amount ?? 0) },
            ]} />
            <Divider />
            <Title level={5}>历史履约趋势</Title>
            <ReactECharts style={{ height: 260 }} option={{
              color: ['#2878ff'], tooltip: { trigger: 'axis' }, grid: { top: 20, left: 45, right: 15, bottom: 30 },
              xAxis: { type: 'category', data: rows.map((item) => `${item.month}月`) }, yAxis: { type: 'value', min: 50, axisLabel: { formatter: '{value}%' } },
              series: [{ type: 'line', smooth: true, areaStyle: { opacity: .08 }, markLine: { data: [{ yAxis: 100 }] }, data: rows.map((item) => item.actual ? item.rate : null) }],
            }} />
            <AIInsightCard score={contract?.consecutiveLow ? 58 : 24} title="AI 续约建议" conclusion={`建议 ${detail.targetYear} 年采用“${detail.recommendedTier}”梯度。机构历史履约${contract?.consecutiveLow ? '存在短期波动，需增加月度约束' : '稳定，具备持续增长空间'}。`} suggestions={['沿用核心流量权益', '按季度设置阶梯目标', '增加月度复盘机制']} evidence="历史 12 月履约率、签约金额、权益使用、同城市同梯度基准" />
          </>
        })()}
      </DetailDrawer>
    </>
  )
}
