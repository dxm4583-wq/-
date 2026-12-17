import { useMemo, useState } from 'react'
import {
  Alert,
  Button,
  DatePicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Radio,
  Select,
  Space,
  Tag,
  Upload,
  message,
} from 'antd'
import {
  CalculatorOutlined,
  CheckCircleFilled,
  FileAddOutlined,
  InboxOutlined,
  InfoCircleOutlined,
  SafetyCertificateOutlined,
} from '@ant-design/icons'
import dayjs, { type Dayjs } from 'dayjs'
import { useNavigate } from 'react-router-dom'
import MobileAppShell from '../components/MobileAppShell'
import { formatMoney } from '../components/Common'
import { useAppStore } from '../store'
import type { Approval, ApprovalStep, Contract } from '../types'

type ApplyForm = {
  year: 2026 | 2027
  institutionId: string
  signNature: '单店签约' | '集团统签'
  groupId?: string
  signType: NonNullable<Contract['signType']>
  applyType: NonNullable<Contract['applyType']>
  specialReason?: string
  startDate: Dayjs
  endDate: Dayjs
  durationMonths: number
  amountWan: number
  groupBonusCoefficient?: number
  additionalTerms?: string
}

const signTypes = ['新签', '升框', '降框', '不可抗力', '换签', '续约'] as const
const historicalSignTypes = new Set<NonNullable<Contract['signType']>>(['升框', '换签'])
const approvers = ['赵妍', '张文娟', '策略管理员']

const getCalculation = (year: number, amountWan: number, cityTier = 'T2', groupCoefficient = 1) => {
  const flagship = year === 2027 ? 200 : 180
  const excellent = year === 2027 ? 120 : 100
  const tier: Contract['tier'] = amountWan >= flagship ? '旗舰' : amountWan >= excellent ? '卓越' : '成长'
  const baseBonus = tier === '旗舰' ? 18 : tier === '卓越' ? 16 : 14
  const cityAdjustment = cityTier === 'T1' ? 1 : cityTier === 'T2' ? .98 : .95
  const bonusRate = Math.round(baseBonus * cityAdjustment * groupCoefficient * 10) / 10
  const targetRate = year === 2027 ? 172 : 170
  const amount = Math.round(amountWan * 10000)
  return {
    tier,
    frameBand: tier === '旗舰' ? `${flagship}万以上` : tier === '卓越' ? `${excellent}~${flagship}万` : `50~${excellent}万`,
    bonusRate,
    targetRate,
    benefitAmount: Math.round(amount * bonusRate / 100),
    target: Math.round(amount * targetRate / 100),
  }
}

export default function AppAnnualApply() {
  const navigate = useNavigate()
  const institutions = useAppStore((state) => state.institutions)
  const contracts = useAppStore((state) => state.contracts)
  const submitAnnualApplication = useAppStore((state) => state.submitAnnualApplication)
  const [form] = Form.useForm<ApplyForm>()
  const [files, setFiles] = useState<string[]>(['营业执照.pdf', '电子签约授权书.pdf'])
  const [saving, setSaving] = useState(false)
  const year = Form.useWatch('year', form) ?? 2027
  const institutionId = Form.useWatch('institutionId', form)
  const signNature = Form.useWatch('signNature', form) ?? '单店签约'
  const applyType = Form.useWatch('applyType', form) ?? '标准'
  const signType = Form.useWatch('signType', form)
  const startDate = Form.useWatch('startDate', form)
  const endDate = Form.useWatch('endDate', form)
  const durationMonths = Form.useWatch('durationMonths', form) ?? 12
  const amountWan = Form.useWatch('amountWan', form) ?? 120
  const groupBonusCoefficient = Form.useWatch('groupBonusCoefficient', form) ?? 1
  const institution = institutions.find((item) => item.id === institutionId)
  const currentContract = contracts.find((item) => item.institutionId === institutionId && item.year === 2026)
  const calculation = useMemo(
    () => getCalculation(year, amountWan, institution?.cityTier, signNature === '集团统签' ? groupBonusCoefficient : 1),
    [amountWan, groupBonusCoefficient, institution?.cityTier, signNature, year],
  )
  const historicalTypeAllowed = year !== 2026 || applyType === '特殊' || (signType ? historicalSignTypes.has(signType) : false)

  const syncPeriod = (baseDate: Dayjs, months: number) => {
    form.setFieldsValue({
      startDate: baseDate,
      endDate: baseDate.add(months - 1, 'month').endOf('month'),
    })
  }

  const handleValuesChange = (changed: Partial<ApplyForm>) => {
    if (changed.year) {
      const nextYear = changed.year
      form.setFieldsValue({
        signType: nextYear === 2026 ? '换签' : '续约',
        applyType: '标准',
        startDate: dayjs(`${nextYear}-01-01`),
        endDate: dayjs(`${nextYear}-12-31`),
        durationMonths: 12,
        amountWan: nextYear === 2026 ? 100 : 120,
        specialReason: undefined,
      })
      return
    }
    if (changed.startDate) {
      syncPeriod(changed.startDate, form.getFieldValue('durationMonths') ?? 12)
      return
    }
    if (changed.durationMonths) {
      const currentStart = form.getFieldValue('startDate') ?? dayjs(`${year}-01-01`)
      syncPeriod(currentStart, changed.durationMonths)
      return
    }
    if (changed.applyType === '标准' && year === 2026 && !historicalSignTypes.has(form.getFieldValue('signType'))) {
      form.setFieldValue('signType', '换签')
    }
  }

  const saveDraft = () => {
    localStorage.setItem('soyoung-app-annual-apply-draft', JSON.stringify({
      ...form.getFieldsValue(),
      startDate: form.getFieldValue('startDate')?.format('YYYY-MM-DD'),
      endDate: form.getFieldValue('endDate')?.format('YYYY-MM-DD'),
      files,
    }))
    message.success('申请草稿已保存')
  }

  const submit = async () => {
    try {
      const values = await form.validateFields()
      if (values.startDate.year() !== values.year || values.endDate.year() !== values.year) {
        message.error(`${values.year} 年框的生效日期和结束日期必须都在 ${values.year} 年内`)
        document.querySelector('.contract-period-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
      const actualMonths = values.endDate.startOf('month').diff(values.startDate.startOf('month'), 'month') + 1
      if (actualMonths !== values.durationMonths) {
        message.error(`当前日期跨度为 ${actualMonths} 个月，与所选 ${values.durationMonths} 个月履约周期不一致`)
        document.querySelector('.contract-period-section')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
      if (values.year === 2026 && values.applyType !== '特殊' && !historicalSignTypes.has(values.signType)) {
        message.error('2026 历史版本仅允许换签、升框或特殊申请')
        document.querySelector('.sign-type-field')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        return
      }
      const duplicate = contracts.some((item) =>
        item.institutionId === values.institutionId
        && item.year === values.year
        && !['草稿', '提前终止', '违约终止', '已到期'].includes(item.status),
      )
      const replacementAllowed = ['换签', '升框'].includes(values.signType) || values.applyType === '特殊'
      if (duplicate && !replacementAllowed) {
        message.error(`${values.year} 年该机构已有有效年框，请选择“换签”或从原合同发起变更`)
        return
      }
      setSaving(true)
      const suffix = String(Date.now()).slice(-5)
      const contractId = `HT-${values.year}-${suffix}`
      const approvalId = `APR-${values.year}-${suffix}`
      const contract: Contract = {
        id: contractId,
        institutionId: values.institutionId,
        year: values.year,
        tier: calculation.tier,
        amount: Math.round(values.amountWan * 10000),
        target: calculation.target,
        benefitAmount: calculation.benefitAmount,
        startDate: values.startDate.format('YYYY-MM-DD'),
        endDate: values.endDate.format('YYYY-MM-DD'),
        signDeadline: values.year === 2026 ? '2026-12-31T23:59:59+08:00' : '2027-01-31T23:59:59+08:00',
        status: '待审批',
        planId: `SCH-${values.year}-${calculation.tier === '旗舰' ? 1 : calculation.tier === '卓越' ? 2 : 3}`,
        createdAt: '2026-12-17',
        consecutiveLow: 0,
        signNature: values.signNature,
        signType: values.signType,
        applyType: values.applyType,
        durationMonths: values.durationMonths,
        frameBand: calculation.frameBand,
        bonusRate: calculation.bonusRate,
        targetRate: calculation.targetRate,
        groupId: values.groupId,
        groupName: values.signNature === '集团统签' ? '新氧合作医疗集团' : undefined,
        groupBonusCoefficient: values.groupBonusCoefficient,
        specialReason: values.specialReason,
        additionalTerms: values.additionalTerms,
        attachments: files,
      }
      const steps: ApprovalStep[] = [
        { id: `${approvalId}-1`, role: '发起人', operator: institution?.bd ?? '当前 BD', status: '已通过', opinion: '资料校验完成，提交年框审批。', handledAt: '2026-12-17 10:30', order: 0 },
        { id: `${approvalId}-2`, role: '大区负责人', operator: approvers[0], status: '待处理', order: 1 },
        { id: `${approvalId}-3`, role: '部门负责人', operator: approvers[1], status: '等待中', order: 2 },
        { id: `${approvalId}-4`, role: '年框策略审批人', operator: approvers[2], status: '等待中', order: 3 },
        { id: `${approvalId}-5`, role: '机构确认', operator: institution?.contact ?? '机构签署人', status: '等待中', order: 4 },
      ]
      const approval: Approval = {
        id: approvalId,
        bizType: '合同',
        bizId: contractId,
        institutionId: values.institutionId,
        applicant: institution?.bd ?? '当前 BD',
        status: '待审批',
        submittedAt: '2026-12-17 10:30',
        year: values.year,
        applyType: values.applyType,
        urgency: values.applyType === '特殊' ? '紧急' : '普通',
        currentStep: 1,
        steps,
        updatedAt: '2026-12-17 10:30',
      }
      submitAnnualApplication(contract, approval)
      localStorage.removeItem('soyoung-app-annual-apply-draft')
      window.setTimeout(() => {
        setSaving(false)
        message.success('年框申请已提交审批')
        navigate(`/app/approvals/${approvalId}`)
      }, 450)
    } catch {
      message.warning('请补全必填信息后再提交')
      document.querySelector('.ant-form-item-has-error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }

  return (
    <MobileAppShell
      title="年框申请"
      backTo="/app/contracts"
      footer={(
        <footer className="mobile-form-footer">
          <Button size="large" onClick={saveDraft}>保存草稿</Button>
          <Button size="large" type="primary" loading={saving} onClick={submit}>提交审批</Button>
        </footer>
      )}
    >
      <Form
        form={form}
        layout="vertical"
        className="annual-apply-form"
        onValuesChange={handleValuesChange}
        initialValues={{
          year: 2027,
          signNature: '单店签约',
          signType: '续约',
          applyType: '标准',
          startDate: dayjs('2027-01-01'),
          endDate: dayjs('2027-12-31'),
          durationMonths: 12,
          amountWan: 120,
          groupBonusCoefficient: 1.08,
        }}
      >
        <section className="apply-version-banner">
          <h1>新氧年度广告合作申请</h1>
          <p>选择年度后自动匹配机构规则、档位与权益。</p>
          <Form.Item name="year" label="年框签约版本" rules={[{ required: true }]}>
            <Radio.Group optionType="button" buttonStyle="solid" options={[
              { label: '2026 历史版本', value: 2026 },
              { label: '2027 当前版本', value: 2027 },
            ]} />
          </Form.Item>
          <div className="version-deadline"><SafetyCertificateOutlined /> {year === 2027 ? '2027 年框申请截止：2027-01-15' : '2026 版本仅支持换签、升框或特殊申请'}</div>
        </section>

        <ApplySection title="选择机构" index="01">
          <Form.Item name="institutionId" label="机构名称" rules={[{ required: true, message: '请选择机构' }]}>
            <Select
              showSearch
              placeholder="搜索机构名称或机构 ID"
              optionFilterProp="label"
              options={institutions.map((item) => ({ value: item.id, label: `${item.name}（${item.id}）` }))}
            />
          </Form.Item>
          {institution ? (
            <div className="institution-reflection">
              <div><span>机构 ID</span><b>{institution.id}</b></div>
              <div><span>城市 / 梯度</span><b>{institution.city} · {institution.cityTier}</b></div>
              <div><span>业务分类</span><b>{institution.businessCategory}</b></div>
              <div><span>机构等级</span><b>{institution.level} 级</b></div>
              <div><span>所属 BD</span><b>{institution.bd}</b></div>
              <div><span>当前年框</span><b>{currentContract ? `2026 · ${currentContract.status}` : '无年框'}</b></div>
            </div>
          ) : <Alert type="info" showIcon message="选择机构后自动带出城市梯度、业务分类和当前年框" />}
        </ApplySection>

        <ApplySection title="签约模式" index="02">
          <Form.Item name="signNature" label="签约性质" rules={[{ required: true }]}>
            <Radio.Group options={['单店签约', '集团统签']} />
          </Form.Item>
          {signNature === '集团统签' && (
            <div className="group-fields">
              <Form.Item name="groupId" label="集团年框 ID" rules={[{ required: true, message: '请输入集团年框 ID' }]}>
                <Input placeholder="输入后反显集团信息" />
              </Form.Item>
              <div className="read-only-field"><span>集团名称</span><b>{form.getFieldValue('groupId') ? '新氧合作医疗集团' : '输入集团年框 ID 后自动反显'}</b></div>
              <Form.Item name="groupBonusCoefficient" label="集团赠点系数">
                <InputNumber min={1} max={1.2} step={.01} precision={2} addonAfter="倍" />
              </Form.Item>
            </div>
          )}
          <Form.Item
            name="signType"
            label="签约类型"
            className="sign-type-field"
            rules={[
              { required: true },
              {
                validator: (_, value) => year !== 2026 || applyType === '特殊' || historicalSignTypes.has(value)
                  ? Promise.resolve()
                  : Promise.reject(new Error('2026 历史版本仅允许换签、升框或特殊申请')),
              },
            ]}
          >
            <Radio.Group
              className="mobile-radio-grid"
              options={signTypes.map((value) => ({
                label: value,
                value,
                disabled: year === 2026 && applyType !== '特殊' && !historicalSignTypes.has(value),
              }))}
            />
          </Form.Item>
          {year === 2026 && (
            <Alert
              type={historicalTypeAllowed ? 'info' : 'error'}
              showIcon
              message="2026 为历史版本，仅支持换签、升框；其他类型须选择特殊申请并说明原因"
            />
          )}
          <Form.Item name="applyType" label="申请类型" rules={[{ required: true }]}>
            <Radio.Group options={['标准', '特殊']} />
          </Form.Item>
          {applyType === '特殊' && (
            <Form.Item name="specialReason" label="特殊申请原因" rules={[{ required: true, min: 10, message: '请填写至少 10 个字的申请原因' }]}>
              <Input.TextArea rows={3} placeholder="说明特殊政策、资源或经营背景" />
            </Form.Item>
          )}
        </ApplySection>

        <ApplySection title="合同周期" index="03" className="contract-period-section">
          <div className="two-column-form">
            <Form.Item
              name="startDate"
              label="生效日期"
              rules={[
                { required: true },
                { validator: (_, value) => !value || value.year() === year ? Promise.resolve() : Promise.reject(new Error(`请选择 ${year} 年日期`)) },
              ]}
            >
              <DatePicker disabledDate={(date) => date.year() !== year} />
            </Form.Item>
            <Form.Item name="endDate" label="结束日期" dependencies={['startDate']} rules={[
              { required: true },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value) return Promise.resolve()
                  if (value.year() !== year) return Promise.reject(new Error(`请选择 ${year} 年日期`))
                  return value.isAfter(getFieldValue('startDate')) ? Promise.resolve() : Promise.reject(new Error('结束日期须晚于生效日期'))
                },
              }),
            ]}><DatePicker disabledDate={(date) => date.year() !== year} /></Form.Item>
          </div>
          <Form.Item name="durationMonths" label="履约周期" rules={[{ required: true }]}>
            <Radio.Group optionType="button" options={[6, 9, 12].map((value) => ({ label: `${value}个月`, value }))} />
          </Form.Item>
          <div className="read-only-field"><span>生效时间段</span><b>{startDate?.format('YYYY/MM/DD')} - {endDate?.format('YYYY/MM/DD')} · {durationMonths}个月</b></div>
        </ApplySection>

        <ApplySection title="年框金额与自动测算" index="04">
          <Form.Item name="amountWan" label="年框金额（万元）" rules={[{ required: true }, { type: 'number', min: 50, message: '年框金额不能低于 50 万元' }]}>
            <InputNumber min={50} precision={0} addonAfter="万元" placeholder="请输入年框金额" />
          </Form.Item>
          <div className="calculation-strip">
            <header><CalculatorOutlined /><div><b>自动测算结果</b><span>{year} 规则 · {institution?.cityTier ?? '待选城市梯度'} · {signNature}</span></div><Tag color="blue">{calculation.tier}</Tag></header>
            <div className="calculation-grid">
              <div><span>所属年框档位</span><b>{calculation.frameBand}</b></div>
              <div><span>赠点比例</span><b>{calculation.bonusRate}%</b></div>
              <div><span>年度消耗目标</span><b>{formatMoney(calculation.target)}</b></div>
              <div><span>月均最低消耗</span><b>{formatMoney(Math.round(calculation.target / 12))}</b></div>
            </div>
          </div>
        </ApplySection>

        <ApplySection title="权益预览" index="05">
          <div className="apply-benefit-total"><span>预计权益总额</span><strong>{formatMoney(calculation.benefitAmount)}</strong><Tag color="success">自动匹配</Tag></div>
          {[
            ['广告体验金', .55, '合同生效后 3 个工作日'],
            ['营销活动补贴', .25, '半年度履约率 ≥ 90%'],
            ['流量权益与专属运营', .2, '按季度履约结果释放'],
          ].map(([name, rate, condition]) => (
            <div className="apply-benefit-row" key={String(name)}>
              <CheckCircleFilled />
              <div><b>{name}</b><span>{condition}</span></div>
              <strong>{formatMoney(Math.round(calculation.benefitAmount * Number(rate)))}</strong>
            </div>
          ))}
          <Alert type="warning" showIcon message="条件型权益未达到履约要求时可能延迟或冻结" />
        </ApplySection>

        <ApplySection title="附件与补充说明" index="06">
          <Upload.Dragger
            multiple
            beforeUpload={(file) => {
              setFiles((items) => [...items, file.name])
              return false
            }}
            fileList={files.map((name, index) => ({ uid: String(index), name, status: 'done' as const }))}
            onRemove={(file) => setFiles((items) => items.filter((item) => item !== file.name))}
          >
            <p className="ant-upload-drag-icon"><InboxOutlined /></p>
            <p>上传营业执照、授权书或集团证明</p>
            <small>支持 PDF、JPG、PNG，单文件不超过 10MB（演示）</small>
          </Upload.Dragger>
          <Divider />
          <Form.Item name="additionalTerms" label="合同补充条款">
            <Input.TextArea rows={3} placeholder="可填写额外权益、特殊结算口径等约定" />
          </Form.Item>
          <div className="submit-notice"><InfoCircleOutlined /> 提交后依次进入大区负责人、部门负责人和年框策略审批。</div>
        </ApplySection>
      </Form>
    </MobileAppShell>
  )
}

function ApplySection({ title, index, children, className = '' }: { title: string; index: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`apply-form-section ${className}`}>
      <header><span>{index}</span><h2>{title}</h2></header>
      <div>{children}</div>
    </section>
  )
}
