import { useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Descriptions,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Radio,
  Row,
  Select,
  Space,
  Steps,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd'
import {
  CheckCircleOutlined,
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  EditOutlined,
  EyeOutlined,
  FileAddOutlined,
  SendOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { useNavigate } from 'react-router-dom'
import { DetailDrawer, downloadCsv, formatMoney, PageHeader, StatusTag } from '../components/Common'
import { useAppStore } from '../store'
import type { Contract, Scheme } from '../types'

const { Text, Title } = Typography
const { RangePicker } = DatePicker

function useLookups() {
  const institutions = useAppStore((state) => state.institutions)
  return {
    institutions,
    institutionMap: useMemo(() => new Map(institutions.map((item) => [item.id, item])), [institutions]),
  }
}

export function ContractSigningList() {
  const contracts = useAppStore((state) => state.contracts)
  const updateContract = useAppStore((state) => state.updateContract)
  const voidContract = useAppStore((state) => state.voidContract)
  const submitContract = useAppStore((state) => state.submitContract)
  const { institutions, institutionMap } = useLookups()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<string>()
  const [tier, setTier] = useState<string>()
  const [city, setCity] = useState<string>()
  const [selected, setSelected] = useState<Contract>()
  const [editing, setEditing] = useState<Contract>()
  const [form] = Form.useForm()
  const data = contracts.filter((item) => {
    const institution = institutionMap.get(item.institutionId)
    return (!query || item.id.toLowerCase().includes(query.toLowerCase()) || institution?.name.includes(query) || item.institutionId.includes(query))
      && (!status || item.status === status)
      && (!tier || item.tier === tier)
      && (!city || institution?.city === city)
  })

  const columns = [
    { title: '合同编号', dataIndex: 'id', width: 150, fixed: 'left' as const, render: (value: string) => <Text copyable strong>{value}</Text> },
    { title: '机构', dataIndex: 'institutionId', width: 190, render: (value: string) => <div><b>{institutionMap.get(value)?.shortName}</b><br /><Text type="secondary">{value}</Text></div> },
    { title: '城市', dataIndex: 'institutionId', width: 85, render: (value: string) => institutionMap.get(value)?.city },
    { title: 'BD', dataIndex: 'institutionId', width: 80, render: (value: string) => institutionMap.get(value)?.bd },
    { title: '年度', dataIndex: 'year', width: 75 },
    { title: '梯度', dataIndex: 'tier', width: 80, render: (value: string) => <Tag color={value === '旗舰' ? 'blue' : value === '卓越' ? 'cyan' : 'default'}>{value}</Tag> },
    { title: '签约金额', dataIndex: 'amount', width: 125, sorter: (a: Contract, b: Contract) => a.amount - b.amount, render: (value: number) => formatMoney(value) },
    { title: '消耗目标', dataIndex: 'target', width: 125, render: (value: number) => formatMoney(value) },
    { title: '权益', dataIndex: 'benefitAmount', width: 115, render: (value: number) => formatMoney(value) },
    { title: '起止时间', width: 190, render: (_: unknown, item: Contract) => `${item.startDate} ~ ${item.endDate}` },
    { title: '状态', dataIndex: 'status', width: 145, render: (value: string) => <StatusTag status={value} breach={value === '违约终止'} /> },
    {
      title: '操作',
      fixed: 'right' as const,
      width: 245,
      render: (_: unknown, item: Contract) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => setSelected(item)}>详情</Button>
          <Button type="link" size="small" disabled={item.status.includes('终止')} onClick={() => { setEditing(item); form.setFieldsValue(item) }}>编辑</Button>
          {item.status === '草稿' && <Button type="link" size="small" onClick={() => submitContract({ ...item, status: '待审批' })}>提交审批</Button>}
          <Popconfirm title="确认作废该合同？" onConfirm={() => { voidContract(item.id); message.success('合同已作废') }}>
            <Button type="link" size="small" danger disabled={item.status.includes('终止')}>作废</Button>
          </Popconfirm>
          <Button type="link" size="small" icon={<DownloadOutlined />} onClick={() => {
            downloadCsv(`${item.id}.csv`, ['合同编号', '机构', '金额', '状态'], [[item.id, institutionMap.get(item.institutionId)?.name ?? '', item.amount, item.status]])
          }}>下载</Button>
        </Space>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="合约签约列表" description="管理年度策略合同从草稿、审批到签署生效的全过程" extra={<Button type="primary" icon={<FileAddOutlined />} href="/signing/create">新建年度合约</Button>} />
      <div className="filter-bar">
        <Space wrap size={12}>
          <Input.Search allowClear placeholder="机构名 / ID / 合同编号" style={{ width: 260 }} onSearch={setQuery} onChange={(e) => !e.target.value && setQuery('')} />
          <Select allowClear placeholder="城市" style={{ width: 110 }} onChange={setCity} options={[...new Set(institutions.map((item) => item.city))].map((value) => ({ value }))} />
          <Select allowClear placeholder="合同状态" style={{ width: 130 }} onChange={setStatus} options={['草稿', '待审批', '待签署', '生效中', '正常履约', '履约预警', '违约终止', '提前终止'].map((value) => ({ value }))} />
          <Select allowClear placeholder="签约梯度" style={{ width: 110 }} onChange={setTier} options={['旗舰', '卓越', '成长'].map((value) => ({ value }))} />
          <RangePicker />
        </Space>
      </div>
      <Card bordered={false} className="table-card">
        <div className="table-toolbar"><Title level={4}>合同列表 <Text type="secondary">共 {data.length} 份</Text></Title><Button onClick={() => downloadCsv('合约签约列表.csv', ['编号', '机构', '金额', '状态'], data.map((item) => [item.id, institutionMap.get(item.institutionId)?.name ?? '', item.amount, item.status]))}>导出列表</Button></div>
        <Table rowKey="id" dataSource={data} columns={columns} scroll={{ x: 1750 }} pagination={{ pageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 条` }} />
      </Card>
      <DetailDrawer open={!!selected} title={selected && <Space><b>{selected.id}</b><StatusTag status={selected.status} breach={selected.status === '违约终止'} /></Space>} onClose={() => setSelected(undefined)}>
        {selected && <>
          <Descriptions column={2} bordered size="small" items={[
            { key: 'institution', label: '签约机构', span: 2, children: institutionMap.get(selected.institutionId)?.name },
            { key: 'city', label: '城市', children: institutionMap.get(selected.institutionId)?.city },
            { key: 'bd', label: '负责 BD', children: institutionMap.get(selected.institutionId)?.bd },
            { key: 'tier', label: '签约梯度', children: selected.tier },
            { key: 'year', label: '年度', children: selected.year },
            { key: 'amount', label: '签约金额', children: formatMoney(selected.amount) },
            { key: 'target', label: '消耗目标', children: formatMoney(selected.target) },
            { key: 'benefit', label: '权益金额', children: formatMoney(selected.benefitAmount) },
            { key: 'period', label: '合同期限', children: `${selected.startDate} ~ ${selected.endDate}` },
          ]} />
          <Divider />
          <Alert showIcon type={selected.status === '履约预警' ? 'warning' : selected.status.includes('终止') ? 'error' : 'success'} message="合同状态说明" description={selected.status.includes('终止') ? '该合同已终止，未发放权益将保持冻结。' : '合同当前处于正常业务流转中。'} />
        </>}
      </DetailDrawer>
      <Modal title="编辑年度合同" open={!!editing} onCancel={() => setEditing(undefined)} onOk={() => form.validateFields().then((values) => {
        if (editing) updateContract(editing.id, values)
        setEditing(undefined)
        message.success('合同信息已更新')
      })}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={12}><Form.Item name="tier" label="签约梯度" rules={[{ required: true }]}><Select options={['旗舰', '卓越', '成长'].map((value) => ({ value }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="amount" label="签约金额" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="target" label="消耗目标" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="benefitAmount" label="权益金额" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

export function CreateContract() {
  const navigate = useNavigate()
  const institutions = useAppStore((state) => state.institutions)
  const schemes = useAppStore((state) => state.schemes)
  const selectedYear = useAppStore((state) => state.selectedYear)
  const submitContract = useAppStore((state) => state.submitContract)
  const [current, setCurrent] = useState(0)
  const [form] = Form.useForm()
  const selectedSchemeId = Form.useWatch('planId', form)
  const scheme = schemes.find((item) => item.id === selectedSchemeId)
  const steps = ['选择机构', '选择方案', '配置权益', '合同信息', '确认提交']
  const next = async () => {
    const fieldsByStep = [['institutionId'], ['planId'], ['benefitAmount'], ['dateRange']]
    await form.validateFields(fieldsByStep[current])
    setCurrent((value) => value + 1)
  }
  const submit = async () => {
    const values = await form.validateFields()
    const selectedInstitution = institutions.find((item) => item.id === values.institutionId)
    const contract: Contract = {
      id: `HT-${selectedYear}-${String(Date.now()).slice(-5)}`,
      institutionId: values.institutionId,
      year: selectedYear,
      tier: scheme?.tier ?? '成长',
      amount: scheme?.amount ?? 600000,
      target: scheme?.target ?? 1020000,
      benefitAmount: values.benefitAmount,
      startDate: values.dateRange[0].format('YYYY-MM-DD'),
      endDate: values.dateRange[1].format('YYYY-MM-DD'),
      signDeadline: values.dateRange[0].add(30, 'day').endOf('day').format('YYYY-MM-DDTHH:mm:ssZ'),
      status: '待审批',
      planId: values.planId,
      createdAt: dayjs().format('YYYY-MM-DD'),
      consecutiveLow: 0,
    }
    submitContract(contract)
    message.success(`已提交 ${selectedInstitution?.shortName} 的年度合同审批`)
    navigate('/signing/approvals')
  }

  return (
    <>
      <PageHeader title="新建年度合约" description="按 5 个步骤完成机构年度策略合同配置与审批提交" />
      <Card bordered={false}>
        <Steps current={current} items={steps.map((title) => ({ title }))} />
        <Divider />
        <Form form={form} layout="vertical" initialValues={{ benefitAmount: selectedYear === 2027 ? 100800 : 96000, dateRange: [dayjs(`${selectedYear}-01-01`), dayjs(`${selectedYear}-12-31`)] }} style={{ maxWidth: 860, margin: '20px auto' }}>
          {current === 0 && <>
            <Title level={4}>选择签约机构</Title>
            <Alert type="info" showIcon message="同一机构同一年度仅允许存在一份生效合同" style={{ marginBottom: 18 }} />
            <Form.Item name="institutionId" label="机构" rules={[{ required: true, message: '请选择签约机构' }]}>
              <Select showSearch optionFilterProp="label" placeholder="搜索机构名称或 ID" options={institutions.map((item) => ({ value: item.id, label: `${item.name} · ${item.city} · BD ${item.bd}` }))} />
            </Form.Item>
          </>}
          {current === 1 && <>
            <Title level={4}>选择签约方案</Title>
            <Form.Item name="planId" rules={[{ required: true, message: '请选择签约方案' }]}>
              <Radio.Group className="scheme-radio">
                <Row gutter={16}>{schemes.filter((item) => item.enabled && item.year === selectedYear).map((item) => <Col span={8} key={item.id}><Radio.Button value={item.id} className="scheme-option"><b>{item.name}</b><strong>{formatMoney(item.amount)}</strong><small>年度目标 {formatMoney(item.target)}</small><small>月最低 {formatMoney(item.monthlyMinimum)}</small></Radio.Button></Col>)}</Row>
              </Radio.Group>
            </Form.Item>
          </>}
          {current === 2 && <>
            <Title level={4}>配置合同权益</Title>
            <Alert type="success" showIcon message={`已选择 ${scheme?.name ?? '签约方案'}`} description={scheme ? `方案基准权益 ${formatMoney(scheme.benefitAmount)}，可在审批前调整。` : ''} style={{ marginBottom: 18 }} />
            <Form.Item name="benefitAmount" label="权益总额" rules={[{ required: true }]}><InputNumber min={0} addonAfter="元" style={{ width: 300 }} /></Form.Item>
            <Descriptions bordered column={1} items={[
              { key: 'ad', label: '广告体验金', children: '合同生效后发放 55%' },
              { key: 'subsidy', label: '营销活动补贴', children: '半年度履约达标后发放 25%' },
              { key: 'service', label: '流量 / 运营服务', children: '按季度达标情况发放 20%' },
            ]} />
          </>}
          {current === 3 && <>
            <Title level={4}>完善合同信息</Title>
            <Row gutter={16}>
              <Col span={12}><Form.Item name="dateRange" label="合同期限" rules={[{ required: true }]}><RangePicker style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={12}><Form.Item name="signMethod" label="签署方式" initialValue="电子签"><Select options={['电子签', '线下签署'].map((value) => ({ value }))} /></Form.Item></Col>
            </Row>
            <Form.Item name="terms" label="补充条款"><Input.TextArea rows={5} placeholder="可填写特殊发放条件、违约处理约定等" /></Form.Item>
          </>}
          {current === 4 && <>
            <Title level={4}>确认合同信息</Title>
            <Alert type="warning" showIcon message="提交后将进入合同审批流程" description="审批通过后自动生成权益发放计划，并同步至全部合约。" style={{ marginBottom: 18 }} />
            <Descriptions bordered column={2} items={[
              { key: 'institution', label: '签约机构', span: 2, children: institutions.find((item) => item.id === form.getFieldValue('institutionId'))?.name },
              { key: 'scheme', label: '签约方案', children: scheme?.name },
              { key: 'tier', label: '签约梯度', children: scheme?.tier },
              { key: 'amount', label: '签约金额', children: formatMoney(scheme?.amount ?? 0) },
              { key: 'target', label: '消耗目标', children: formatMoney(scheme?.target ?? 0) },
              { key: 'benefit', label: '权益总额', children: formatMoney(form.getFieldValue('benefitAmount') ?? 0) },
              { key: 'period', label: '合同期限', children: form.getFieldValue('dateRange')?.map((item: dayjs.Dayjs) => item.format('YYYY-MM-DD')).join(' ~ ') },
            ]} />
          </>}
          <div className="form-actions">
            <Space><Button onClick={() => { localStorage.setItem('soyoung-contract-draft', JSON.stringify(form.getFieldsValue())); message.success('草稿已暂存') }}>暂存草稿</Button></Space>
            <Space>{current > 0 && <Button onClick={() => setCurrent((value) => value - 1)}>上一步</Button>}{current < 4 ? <Button type="primary" onClick={next}>下一步</Button> : <Button type="primary" icon={<SendOutlined />} onClick={submit}>提交审批</Button>}</Space>
          </div>
        </Form>
      </Card>
    </>
  )
}

export function SchemeManagement() {
  const schemes = useAppStore((state) => state.schemes)
  const saveScheme = useAppStore((state) => state.saveScheme)
  const [editing, setEditing] = useState<Scheme>()
  const [open, setOpen] = useState(false)
  const [form] = Form.useForm()
  const edit = (item?: Scheme) => {
    setEditing(item)
    form.setFieldsValue(item ?? { year: 2026, tier: '成长', enabled: true, issueRule: '达标后发放', penaltyRule: '连续3月低于80%终止' })
    setOpen(true)
  }
  const save = () => form.validateFields().then((values) => {
    saveScheme({ ...values, id: editing?.id ?? `SCH-${Date.now()}` })
    setOpen(false)
    message.success('签约方案已保存')
  })
  return (
    <>
      <PageHeader title="签约方案管理" description="统一配置年度金额、消耗目标、权益与违约规则" extra={<Button type="primary" onClick={() => edit()}>新增方案</Button>} />
      <Row gutter={[16, 16]}>
        {schemes.map((item) => <Col span={8} key={item.id}><Card bordered={false} className="scheme-card" title={<Space><span className={`tier-dot tier-${item.tier}`} />{item.name}</Space>} extra={<StatusTag status={item.enabled ? '已启用' : '已停用'} />}>
          <div className="scheme-price">{formatMoney(item.amount)}<small>/ 年</small></div>
          <Descriptions column={1} size="small" items={[
            { key: 'target', label: '年度消耗目标', children: formatMoney(item.target) },
            { key: 'month', label: '月最低标准', children: formatMoney(item.monthlyMinimum) },
            { key: 'benefit', label: '权益金额', children: formatMoney(item.benefitAmount) },
            { key: 'issue', label: '发放规则', children: item.issueRule },
            { key: 'penalty', label: '违约规则', children: item.penaltyRule },
          ]} />
          <Divider />
          <Space>
            <Button icon={<EditOutlined />} onClick={() => edit(item)}>编辑</Button>
            <Button icon={<CopyOutlined />} onClick={() => { saveScheme({ ...item, id: `SCH-${Date.now()}`, name: `${item.name}（副本）` }); message.success('方案已复制') }}>复制</Button>
            <Button danger={item.enabled} onClick={() => saveScheme({ ...item, enabled: !item.enabled })}>{item.enabled ? '停用' : '启用'}</Button>
          </Space>
        </Card></Col>)}
      </Row>
      <Modal width={680} title={editing ? '编辑签约方案' : '新增签约方案'} open={open} onCancel={() => setOpen(false)} onOk={save}>
        <Form form={form} layout="vertical">
          <Row gutter={16}>
            <Col span={16}><Form.Item name="name" label="方案名称" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="year" label="适用年度" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="tier" label="签约梯度" rules={[{ required: true }]}><Select options={['旗舰', '卓越', '成长'].map((value) => ({ value }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="amount" label="年度金额" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="target" label="消耗目标" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="monthlyMinimum" label="月最低标准" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="benefitAmount" label="权益金额" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={24}><Form.Item name="issueRule" label="权益发放规则" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={24}><Form.Item name="penaltyRule" label="违约规则" rules={[{ required: true }]}><Input /></Form.Item></Col>
            <Col span={24}><Form.Item name="enabled" label="启用状态" valuePropName="checked"><Switch /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </>
  )
}

export function ContractApprovals() {
  const approvals = useAppStore((state) => state.approvals)
  const contracts = useAppStore((state) => state.contracts)
  const decideApproval = useAppStore((state) => state.decideApproval)
  const { institutionMap } = useLookups()
  const [active, setActive] = useState('待审批')
  const [selectedId, setSelectedId] = useState<string>()
  const [rejecting, setRejecting] = useState<string>()
  const [reason, setReason] = useState('')
  const selected = approvals.find((item) => item.id === selectedId)
  const selectedContract = contracts.find((item) => item.id === selected?.bizId)
  const data = approvals.filter((item) => item.status === active)
  return (
    <>
      <PageHeader title="合约审批" description="审查年度策略合同金额、目标和权益配置，审批结果实时同步" />
      <Card bordered={false} className="table-card">
        <Tabs activeKey={active} onChange={setActive} items={['待审批', '审批中', '已通过', '已驳回'].map((key) => ({ key, label: <BadgeLabel text={key} count={approvals.filter((item) => item.status === key).length} /> }))} style={{ padding: '0 16px' }} />
        <Table rowKey="id" dataSource={data} pagination={{ pageSize: 10 }} columns={[
          { title: '审批编号', dataIndex: 'id' },
          { title: '机构', dataIndex: 'institutionId', render: (value: string) => <b>{institutionMap.get(value)?.name}</b> },
          { title: '合同编号', dataIndex: 'bizId' },
          { title: '申请人', dataIndex: 'applicant' },
          { title: '提交时间', dataIndex: 'submittedAt' },
          { title: '状态', dataIndex: 'status', render: (value: string) => <StatusTag status={value} /> },
          { title: '操作', render: (_: unknown, item) => <Space><Button type="link" onClick={() => setSelectedId(item.id)}>审批详情</Button>{['待审批', '审批中'].includes(item.status) && <><Button type="link" icon={<CheckCircleOutlined />} onClick={() => { decideApproval(item.id, true); message.success('审批已通过，权益计划已生成') }}>通过</Button><Button type="link" danger icon={<DeleteOutlined />} onClick={() => setRejecting(item.id)}>驳回</Button></>}</Space> },
        ]} />
      </Card>
      <DetailDrawer open={!!selected} title="合同审批详情" onClose={() => setSelectedId(undefined)}>
        {selected && selectedContract && <>
          <Descriptions bordered column={2} items={[
            { key: 'institution', label: '机构', span: 2, children: institutionMap.get(selected.institutionId)?.name },
            { key: 'contract', label: '合同编号', children: selectedContract.id },
            { key: 'tier', label: '梯度', children: selectedContract.tier },
            { key: 'amount', label: '签约金额', children: formatMoney(selectedContract.amount) },
            { key: 'target', label: '消耗目标', children: formatMoney(selectedContract.target) },
            { key: 'benefit', label: '权益金额', children: formatMoney(selectedContract.benefitAmount) },
            { key: 'period', label: '期限', children: `${selectedContract.startDate} ~ ${selectedContract.endDate}` },
          ]} />
          {['待审批', '审批中'].includes(selected.status) && <Space style={{ marginTop: 20 }}><Button type="primary" onClick={() => { decideApproval(selected.id, true); setSelectedId(undefined); message.success('审批已通过') }}>审批通过</Button><Button danger onClick={() => setRejecting(selected.id)}>驳回申请</Button></Space>}
        </>}
      </DetailDrawer>
      <Modal title="驳回合同审批" open={!!rejecting} okButtonProps={{ danger: true, disabled: !reason.trim() }} okText="确认驳回" onCancel={() => { setRejecting(undefined); setReason('') }} onOk={() => {
        if (rejecting) decideApproval(rejecting, false, reason)
        setRejecting(undefined)
        setReason('')
        setSelectedId(undefined)
        message.warning('审批已驳回')
      }}>
        <Alert type="warning" showIcon message="驳回后合同将退回草稿状态" style={{ marginBottom: 16 }} />
        <Input.TextArea rows={4} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="请填写驳回原因（必填）" />
      </Modal>
    </>
  )
}

function BadgeLabel({ text, count }: { text: string; count: number }) {
  return <Space>{text}<Tag>{count}</Tag></Space>
}
