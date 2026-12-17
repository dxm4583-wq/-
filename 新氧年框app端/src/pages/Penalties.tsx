import { useMemo, useState } from 'react'
import { Alert, Button, Card, Col, Descriptions, Divider, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Space, Switch, Table, Tag, Timeline, Typography, message } from 'antd'
import { CheckCircleOutlined, EditOutlined, EyeOutlined, PlusOutlined, StopOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { DetailDrawer, MetricCard, PageHeader, StatusTag } from '../components/Common'
import { useAppStore } from '../store'
import type { Penalty, PenaltyRule } from '../types'

const { Text, Title } = Typography

function usePenaltyLookups() {
  const institutions = useAppStore((state) => state.institutions)
  const contracts = useAppStore((state) => state.contracts)
  return {
    institutionMap: useMemo(() => new Map(institutions.map((item) => [item.id, item])), [institutions]),
    contractMap: useMemo(() => new Map(contracts.map((item) => [item.id, item])), [contracts]),
  }
}

export function PenaltyInstitutions() {
  const penalties = useAppStore((state) => state.penalties)
  const executePenalty = useAppStore((state) => state.executePenalty)
  const releasePenalty = useAppStore((state) => state.releasePenalty)
  const { institutionMap, contractMap } = usePenaltyLookups()
  const [status, setStatus] = useState<string>()
  const [detail, setDetail] = useState<Penalty>()
  const [judging, setJudging] = useState<Penalty>()
  const data = penalties.filter((item) => !status || item.status === status)
  const execute = (item: Penalty) => {
    executePenalty(item.id)
    message.error('违约惩罚已执行：合同终止，后续权益停止并冻结')
  }
  return (
    <>
      <PageHeader title="违约机构列表" description="对触发规则的机构完成判定、惩罚执行、解除与全链路同步" />
      <Row gutter={16} className="metric-grid">
        <Col span={5}><MetricCard title="待判定" value={penalties.filter((item) => item.status === '待判定').length} tone="orange" /></Col>
        <Col span={5}><MetricCard title="待执行" value={penalties.filter((item) => item.status === '待执行').length} tone="red" /></Col>
        <Col span={5}><MetricCard title="执行中" value={penalties.filter((item) => item.status === '执行中').length} tone="orange" /></Col>
        <Col span={5}><MetricCard title="已终止" value={penalties.filter((item) => item.status === '已终止').length} tone="red" /></Col>
        <Col span={4}><MetricCard title="已解除" value={penalties.filter((item) => item.status === '已解除').length} tone="green" /></Col>
      </Row>
      <div className="filter-bar section-row"><Select allowClear placeholder="处理状态" style={{ width: 130 }} onChange={setStatus} options={['待判定', '待执行', '执行中', '已终止', '已解除'].map((value) => ({ value }))} /></div>
      <Card bordered={false} className="table-card">
        <Table rowKey="id" dataSource={data} columns={[
          { title: '记录编号', dataIndex: 'id' },
          { title: '机构', dataIndex: 'institutionId', render: (value: string, item: Penalty) => <Space><b>{institutionMap.get(value)?.name}</b>{item.status === '已终止' && <Tag color="error" className="breach-tag">违约</Tag>}</Space> },
          { title: '合同', dataIndex: 'contractId' },
          { title: '触发原因', dataIndex: 'reason' },
          { title: '连续不达标', dataIndex: 'contractId', render: (value: string) => <Text type="danger" strong>{contractMap.get(value)?.consecutiveLow ?? 0} 个月</Text> },
          { title: '触发时间', dataIndex: 'triggeredAt' },
          { title: '状态', dataIndex: 'status', render: (value: string) => <StatusTag status={value} breach={value === '已终止'} /> },
          { title: '操作', width: 250, render: (_: unknown, item: Penalty) => <Space size={2}>
            <Button type="link" icon={<EyeOutlined />} onClick={() => setDetail(item)}>详情</Button>
            {item.status === '待判定' && <Button type="link" onClick={() => setJudging(item)}>判定</Button>}
            {['待执行', '执行中'].includes(item.status) && <Popconfirm title="确认执行违约惩罚？" description="执行后合同终止，待发权益将冻结。" okButtonProps={{ danger: true }} onConfirm={() => execute(item)}><Button type="link" danger icon={<ThunderboltOutlined />}>执行惩罚</Button></Popconfirm>}
            {!['已解除'].includes(item.status) && <Popconfirm title="确认人工解除该违约记录？" onConfirm={() => { releasePenalty(item.id); message.success('违约记录已解除') }}><Button type="link" icon={<CheckCircleOutlined />}>解除</Button></Popconfirm>}
          </Space> },
        ]} />
      </Card>
      <DetailDrawer open={!!detail} title={detail && <Space><b>违约详情 {detail.id}</b>{detail.status === '已终止' && <Tag color="error" className="breach-tag">违约</Tag>}</Space>} onClose={() => setDetail(undefined)}>
        {detail && <>
          <Alert type="error" showIcon message={detail.reason} description="该机构已触发年度策略违约规则，执行前请核对履约证据与权益处理结果。" />
          <Divider />
          <Descriptions bordered column={2} items={[
            { key: 'institution', label: '机构', span: 2, children: institutionMap.get(detail.institutionId)?.name },
            { key: 'contract', label: '合同', children: detail.contractId },
            { key: 'status', label: '状态', children: <StatusTag status={detail.status} /> },
            { key: 'trigger', label: '触发时间', children: detail.triggeredAt },
            { key: 'execute', label: '执行时间', children: detail.executedAt ?? '-' },
            { key: 'terminate', label: '合同终止', children: detail.terminated ? '是' : '否' },
            { key: 'frozen', label: '权益冻结', children: detail.frozen ? '是' : '否' },
            { key: 'operator', label: '执行人', children: detail.operator ?? '-' },
          ]} />
          <Divider />
          <Title level={5}>规则动作</Title>
          <Timeline items={[
            { color: 'red', children: '标记机构与合同为违约' },
            { color: detail.terminated ? 'red' : 'gray', children: '终止年度策略合同' },
            { color: detail.frozen ? 'red' : 'gray', children: '停止后续权益并冻结待发权益' },
            { color: detail.executedAt ? 'green' : 'gray', children: '生成执行记录并通知 BD 与管理人员' },
          ]} />
        </>}
      </DetailDrawer>
      <Modal title="违约人工判定" open={!!judging} onCancel={() => setJudging(undefined)} footer={null}>
        {judging && <>
          <Alert type="warning" showIcon message="请根据合同条款与履约数据做出判定" description={judging.reason} />
          <Descriptions column={1} style={{ marginTop: 16 }} items={[
            { key: 'institution', label: '机构', children: institutionMap.get(judging.institutionId)?.name },
            { key: 'streak', label: '连续不达标', children: `${contractMap.get(judging.contractId)?.consecutiveLow ?? 0} 个月` },
          ]} />
          <Space style={{ marginTop: 20 }}>
            <Button type="primary" danger onClick={() => { execute(judging); setJudging(undefined) }}>判定违约并执行</Button>
            <Button onClick={() => { releasePenalty(judging.id); setJudging(undefined); message.success('已判定为不违约') }}>判定不违约</Button>
          </Space>
        </>}
      </Modal>
    </>
  )
}

export function PenaltyRules() {
  const rules = useAppStore((state) => state.penaltyRules)
  const saveRule = useAppStore((state) => state.savePenaltyRule)
  const [editing, setEditing] = useState<PenaltyRule>()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const edit = (item?: PenaltyRule) => {
    setEditing(item)
    form.setFieldsValue(item ?? { months: 3, rate: 80, terminate: true, stopBenefits: true, freezeBenefits: true, manualReview: true, enabled: true, effectiveDate: '2026-01-01' })
    setOpen(true)
  }
  const save = () => form.validateFields().then((values) => {
    saveRule({ ...values, id: editing?.id ?? `RULE-${Date.now()}` })
    setOpen(false)
    message.success('惩罚规则已保存')
  })
  return (
    <>
      <PageHeader title="惩罚规则配置" description="配置连续不达标阈值、终止动作、权益冻结和人工复核" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => edit()}>新增规则</Button>} />
      <Alert type="info" showIcon message="默认违约规则" description="连续 3 个月履约率低于 80% 后标记违约，终止合约、停止后续权益并冻结待发权益，同时保留历史发放数据。" style={{ marginBottom: 16 }} />
      <Card bordered={false} className="table-card">
        <Table rowKey="id" dataSource={rules} pagination={false} columns={[
          { title: '规则名称', dataIndex: 'name', render: (value: string) => <b>{value}</b> },
          { title: '连续月数', dataIndex: 'months', render: (value: number) => `${value} 个月` },
          { title: '履约率标准', dataIndex: 'rate', render: (value: number) => `< ${value}%` },
          { title: '终止合同', dataIndex: 'terminate', render: (value: boolean) => value ? '是' : '否' },
          { title: '停止发放', dataIndex: 'stopBenefits', render: (value: boolean) => value ? '是' : '否' },
          { title: '冻结权益', dataIndex: 'freezeBenefits', render: (value: boolean) => value ? '是' : '否' },
          { title: '人工复核', dataIndex: 'manualReview', render: (value: boolean) => value ? '需要' : '无需' },
          { title: '生效时间', dataIndex: 'effectiveDate' },
          { title: '状态', dataIndex: 'enabled', render: (value: boolean) => <StatusTag status={value ? '已启用' : '已停用'} /> },
          { title: '操作', render: (_: unknown, item: PenaltyRule) => <Space><Button type="link" icon={<EditOutlined />} onClick={() => edit(item)}>编辑</Button><Button type="link" danger={item.enabled} onClick={() => saveRule({ ...item, enabled: !item.enabled })}>{item.enabled ? '停用' : '启用'}</Button></Space> },
        ]} />
      </Card>
      <Modal width={680} title={editing ? '编辑惩罚规则' : '新增惩罚规则'} open={open} onCancel={() => setOpen(false)} onOk={save}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={24}><Form.Item name="name" label="规则名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="months" label="连续不达标月数" rules={[{ required: true }]}><InputNumber min={1} max={12} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="rate" label="履约率标准（%）" rules={[{ required: true }]}><InputNumber min={1} max={100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="effectiveDate" label="生效时间" rules={[{ required: true }]}><Input /></Form.Item></Col>
            {[
              ['terminate', '触发后终止合同'],
              ['stopBenefits', '停止后续权益发放'],
              ['freezeBenefits', '冻结全部待发权益'],
              ['manualReview', '执行前需要人工复核'],
              ['enabled', '启用该规则'],
            ].map(([name, label]) => <Col span={12} key={name}><Form.Item name={name} label={label} valuePropName="checked"><Switch /></Form.Item></Col>)}
          </Row>
        </Form>
      </Modal>
    </>
  )
}

export function PenaltyRecords() {
  const penalties = useAppStore((state) => state.penalties)
  const logs = useAppStore((state) => state.operationLogs)
  const { institutionMap } = usePenaltyLookups()
  const [detail, setDetail] = useState<Penalty>()
  const records = penalties.filter((item) => item.executedAt || item.status === '已解除')
  return (
    <>
      <PageHeader title="惩罚执行记录" description="查看违约原因、触发与执行时间、终止冻结状态及完整操作日志" />
      <Card bordered={false} className="table-card"><Table rowKey="id" dataSource={records} columns={[
        { title: '执行编号', dataIndex: 'id' },
        { title: '机构', dataIndex: 'institutionId', render: (value: string) => <b>{institutionMap.get(value)?.name}</b> },
        { title: '违约原因', dataIndex: 'reason' },
        { title: '触发时间', dataIndex: 'triggeredAt' },
        { title: '执行时间', dataIndex: 'executedAt', render: (value?: string) => value ?? '-' },
        { title: '合同终止', dataIndex: 'terminated', render: (value: boolean) => <Tag color={value ? 'error' : 'default'}>{value ? '已终止' : '未终止'}</Tag> },
        { title: '权益冻结', dataIndex: 'frozen', render: (value: boolean) => <Tag color={value ? 'error' : 'default'}>{value ? '已冻结' : '未冻结'}</Tag> },
        { title: '执行人', dataIndex: 'operator', render: (value?: string) => value ?? '-' },
        { title: '结果', dataIndex: 'status', render: (value: string) => <StatusTag status={value} breach={value === '已终止'} /> },
        { title: '操作', render: (_: unknown, item: Penalty) => <Button type="link" icon={<EyeOutlined />} onClick={() => setDetail(item)}>日志详情</Button> },
      ]} /></Card>
      <DetailDrawer open={!!detail} title="违约执行日志" onClose={() => setDetail(undefined)}>
        {detail && <>
          <Descriptions bordered column={1} items={[
            { key: 'institution', label: '机构', children: institutionMap.get(detail.institutionId)?.name },
            { key: 'reason', label: '原因', children: detail.reason },
            { key: 'result', label: '执行结果', children: <StatusTag status={detail.status} breach={detail.status === '已终止'} /> },
          ]} />
          <Divider />
          <Timeline items={[
            { color: 'orange', children: <><b>{detail.triggeredAt}</b><br />系统检测到连续低履约并生成违约候选</> },
            ...logs.filter((item) => item.bizId === detail.contractId).map((item) => ({ color: item.action === '执行违约' ? 'red' : 'blue', children: <><b>{item.createdAt} · {item.action}</b><br />{item.detail}<br /><Text type="secondary">操作人：{item.operator}</Text></> })),
            ...(detail.executedAt ? [{ color: 'green', children: <><b>{detail.executedAt}</b><br />合同终止与权益冻结同步完成</> }] : []),
          ]} />
        </>}
      </DetailDrawer>
    </>
  )
}
