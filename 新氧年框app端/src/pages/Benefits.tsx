import { useMemo, useState } from 'react'
import { Button, Card, Col, Descriptions, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Space, Statistic, Switch, Table, Tag, Typography, message } from 'antd'
import { EditOutlined, EyeOutlined, GiftOutlined, LockOutlined, PlusOutlined, SendOutlined } from '@ant-design/icons'
import { DetailDrawer, downloadCsv, formatMoney, MetricCard, PageHeader, StatusTag } from '../components/Common'
import { useAppStore } from '../store'
import type { BenefitDefinition, BenefitPlan } from '../types'

const { Text, Title } = Typography

function useBenefitLookups() {
  const institutions = useAppStore((state) => state.institutions)
  const contracts = useAppStore((state) => state.contracts)
  return {
    institutionMap: useMemo(() => new Map(institutions.map((item) => [item.id, item])), [institutions]),
    contractMap: useMemo(() => new Map(contracts.map((item) => [item.id, item])), [contracts]),
  }
}

export function BenefitConfig() {
  const definitions = useAppStore((state) => state.benefitDefinitions)
  const saveDefinition = useAppStore((state) => state.saveBenefitDefinition)
  const [editing, setEditing] = useState<BenefitDefinition>()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const edit = (item?: BenefitDefinition) => {
    setEditing(item)
    form.setFieldsValue(item ?? { enabled: true, scope: '全部梯度' })
    setOpen(true)
  }
  const save = () => form.validateFields().then((values) => {
    saveDefinition({ ...values, id: editing?.id ?? `BEN-${Date.now()}` })
    setOpen(false)
    message.success('权益配置已保存')
  })
  return (
    <>
      <PageHeader title="权益配置" description="管理年度策略可选权益、适用范围和启停状态" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => edit()}>新增权益</Button>} />
      <Row gutter={[16, 16]}>
        {definitions.map((item) => <Col span={8} key={item.id}><Card bordered={false} className="benefit-definition">
          <div className="benefit-icon"><GiftOutlined /></div>
          <div className="benefit-content">
            <Space><Title level={4}>{item.name}</Title><StatusTag status={item.enabled ? '已启用' : '已停用'} /></Space>
            <Text type="secondary">{item.description}</Text>
            <div className="benefit-meta"><span>类型 <b>{item.type}</b></span><span>单位 <b>{item.unit}</b></span><span>范围 <b>{item.scope}</b></span></div>
            <Space><Button icon={<EditOutlined />} onClick={() => edit(item)}>编辑</Button><Button danger={item.enabled} onClick={() => saveDefinition({ ...item, enabled: !item.enabled })}>{item.enabled ? '停用' : '启用'}</Button></Space>
          </div>
        </Card></Col>)}
      </Row>
      <Modal title={editing ? '编辑权益' : '新增权益'} open={open} onCancel={() => setOpen(false)} onOk={save}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={14}><Form.Item name="name" label="权益名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={10}><Form.Item name="type" label="权益类型" rules={[{ required: true }]}><Select options={['资金类', '流量类', '资源位', '补贴类', '服务类'].map((value) => ({ value }))} /></Form.Item></Col>
            <Col span={10}><Form.Item name="unit" label="计量单位" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={14}><Form.Item name="scope" label="适用范围" rules={[{ required: true }]}><Select options={['全部梯度', '旗舰/卓越', '旗舰'].map((value) => ({ value }))} /></Form.Item></Col>
            <Col span={24}><Form.Item name="description" label="权益说明" rules={[{ required: true }]}><Input.TextArea rows={3} /></Form.Item></Col>
            <Col span={24}><Form.Item name="enabled" label="启用状态" valuePropName="checked"><Switch /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

export function BenefitPlans() {
  const plans = useAppStore((state) => state.benefitPlans)
  const issueBenefits = useAppStore((state) => state.issueBenefits)
  const freezeBenefit = useAppStore((state) => state.freezeBenefit)
  const { institutionMap } = useBenefitLookups()
  const [query, setQuery] = useState('')
  const [stateFilter, setStateFilter] = useState<string>()
  const [type, setType] = useState<string>()
  const [selectedRows, setSelectedRows] = useState<BenefitPlan[]>([])
  const [detail, setDetail] = useState<BenefitPlan>()
  const data = plans.filter((item) => (!query || institutionMap.get(item.institutionId)?.name.includes(query) || item.contractId.includes(query)) && (!stateFilter || item.state === stateFilter) && (!type || item.type === type))
  const planned = plans.reduce((sum, item) => sum + item.plannedAmount, 0)
  const actual = plans.reduce((sum, item) => sum + item.actualAmount, 0)
  const executeIssue = (ids: string[]) => {
    const count = plans.filter((item) => ids.includes(item.id) && item.state === '待发放').length
    issueBenefits(ids)
    setSelectedRows([])
    message.success(`已完成 ${count} 项权益发放`)
  }
  return (
    <>
      <PageHeader title="权益发放计划" description="按合同履约条件管理权益应发、实发、补发与冻结" extra={<Button type="primary" icon={<SendOutlined />} disabled={!selectedRows.some((item) => item.state === '待发放')} onClick={() => executeIssue(selectedRows.map((item) => item.id))}>批量发放</Button>} />
      <Row gutter={16} className="metric-grid">
        <Col span={5}><MetricCard title="计划权益总额" value={(planned / 10000).toFixed(1)} suffix="万元" /></Col>
        <Col span={5}><MetricCard title="已发权益" value={(actual / 10000).toFixed(1)} suffix="万元" tone="green" /></Col>
        <Col span={5}><MetricCard title="待发放" value={plans.filter((item) => item.state === '待发放').length} suffix="项" tone="orange" /></Col>
        <Col span={5}><MetricCard title="已冻结" value={plans.filter((item) => item.state === '已冻结').length} suffix="项" tone="red" /></Col>
        <Col span={4}><MetricCard title="发放完成率" value={planned ? ((actual / planned) * 100).toFixed(1) : 0} suffix="%" tone="green" /></Col>
      </Row>
      <div className="filter-bar section-row"><Space wrap>
        <Input.Search placeholder="机构名 / 合同编号" allowClear style={{ width: 250 }} onSearch={setQuery} />
        <Select allowClear placeholder="权益类型" style={{ width: 130 }} onChange={setType} options={[...new Set(plans.map((item) => item.type))].map((value) => ({ value }))} />
        <Select allowClear placeholder="发放状态" style={{ width: 130 }} onChange={setStateFilter} options={['待发放', '已发放', '已冻结', '发放失败'].map((value) => ({ value }))} />
      </Space></div>
      <Card bordered={false} className="table-card">
        <Table rowKey="id" dataSource={data} rowSelection={{ onChange: (_, rows) => setSelectedRows(rows) }} scroll={{ x: 1300 }} columns={[
          { title: '机构', dataIndex: 'institutionId', width: 180, fixed: 'left', render: (value: string) => <b>{institutionMap.get(value)?.shortName}</b> },
          { title: '合同', dataIndex: 'contractId', width: 150 },
          { title: '权益', dataIndex: 'name', width: 140 },
          { title: '类型', dataIndex: 'type', width: 90 },
          { title: '应发', dataIndex: 'plannedAmount', width: 110, render: (value: number) => formatMoney(value) },
          { title: '实发', dataIndex: 'actualAmount', width: 110, render: (value: number) => formatMoney(value) },
          { title: '计划日期', dataIndex: 'plannedDate', width: 110 },
          { title: '发放条件', dataIndex: 'condition', width: 180 },
          { title: '状态', dataIndex: 'state', width: 100, render: (value: string) => <StatusTag status={value} /> },
          { title: '操作', fixed: 'right', width: 210, render: (_: unknown, item: BenefitPlan) => <Space size={2}><Button type="link" icon={<EyeOutlined />} onClick={() => setDetail(item)}>详情</Button>{item.state === '待发放' && <><Button type="link" onClick={() => executeIssue([item.id])}>发放</Button><Button type="link" onClick={() => executeIssue([item.id])}>补发</Button><Popconfirm title="确认冻结该项待发权益？" onConfirm={() => { freezeBenefit(item.id); message.warning('权益已冻结') }}><Button type="link" danger icon={<LockOutlined />}>冻结</Button></Popconfirm></>}</Space> },
        ]} />
      </Card>
      <DetailDrawer open={!!detail} title="权益发放计划详情" onClose={() => setDetail(undefined)}>
        {detail && <Descriptions bordered column={2} items={[
          { key: 'institution', label: '机构', span: 2, children: institutionMap.get(detail.institutionId)?.name },
          { key: 'contract', label: '合同', children: detail.contractId },
          { key: 'benefit', label: '权益', children: detail.name },
          { key: 'planned', label: '应发金额', children: formatMoney(detail.plannedAmount) },
          { key: 'actual', label: '实发金额', children: formatMoney(detail.actualAmount) },
          { key: 'date', label: '计划日期', children: detail.plannedDate },
          { key: 'state', label: '状态', children: <StatusTag status={detail.state} /> },
          { key: 'condition', label: '发放条件', span: 2, children: detail.condition },
        ]} />}
      </DetailDrawer>
    </>
  )
}

export function BenefitRecords() {
  const records = useAppStore((state) => state.benefitRecords)
  const { institutionMap } = useBenefitLookups()
  const [query, setQuery] = useState('')
  const [detailId, setDetailId] = useState<string>()
  const detail = records.find((item) => item.id === detailId)
  const data = records.filter((item) => !query || item.batchNo.includes(query) || institutionMap.get(item.institutionId)?.name.includes(query))
  return (
    <>
      <PageHeader title="权益发放记录" description="保留每次权益发放批次、结果与失败原因，历史记录不可删除" extra={<Button onClick={() => downloadCsv('权益发放记录.csv', ['批次', '机构', '权益', '数量', '时间', '结果'], data.map((item) => [item.batchNo, institutionMap.get(item.institutionId)?.name ?? '', item.name, item.amount, item.issuedAt, item.result]))}>导出记录</Button>} />
      <div className="filter-bar"><Input.Search placeholder="批次号 / 机构名称" allowClear style={{ width: 280 }} onSearch={setQuery} /></div>
      <Card bordered={false} className="table-card">
        <div className="table-toolbar"><Title level={4}>发放明细</Title><Space><Statistic title="成功批次" value={records.filter((item) => item.result === '成功').length} /><Statistic title="发放金额" value={records.reduce((sum, item) => sum + item.amount, 0)} formatter={(value) => formatMoney(Number(value))} /></Space></div>
        <Table rowKey="id" dataSource={data} locale={{ emptyText: '暂无发放记录，可前往权益发放计划执行发放' }} columns={[
          { title: '发放批次', dataIndex: 'batchNo', render: (value: string) => <Text copyable>{value}</Text> },
          { title: '机构', dataIndex: 'institutionId', render: (value: string) => institutionMap.get(value)?.name },
          { title: '权益', dataIndex: 'name' },
          { title: '数量 / 金额', dataIndex: 'amount', render: (value: number) => formatMoney(value) },
          { title: '发放时间', dataIndex: 'issuedAt' },
          { title: '操作人', dataIndex: 'operator' },
          { title: '结果', dataIndex: 'result', render: (value: string) => <StatusTag status={value} /> },
          { title: '失败原因', dataIndex: 'failureReason', render: (value?: string) => value ?? '-' },
          { title: '操作', render: (_: unknown, item) => <Button type="link" onClick={() => setDetailId(item.id)}>详情</Button> },
        ]} />
      </Card>
      <DetailDrawer open={!!detail} title="权益发放记录详情" onClose={() => setDetailId(undefined)}>
        {detail && <Descriptions bordered column={1} items={[
          { key: 'batch', label: '发放批次', children: detail.batchNo },
          { key: 'institution', label: '机构', children: institutionMap.get(detail.institutionId)?.name },
          { key: 'benefit', label: '权益', children: detail.name },
          { key: 'amount', label: '发放数量 / 金额', children: formatMoney(detail.amount) },
          { key: 'time', label: '发放时间', children: detail.issuedAt },
          { key: 'operator', label: '操作人', children: detail.operator },
          { key: 'result', label: '结果', children: <StatusTag status={detail.result} /> },
        ]} />}
      </DetailDrawer>
    </>
  )
}
