import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  Button,
  Checkbox,
  Collapse,
  Descriptions,
  Divider,
  Drawer,
  Dropdown,
  Empty,
  Form,
  Input,
  Modal,
  Progress,
  Radio,
  Result,
  Skeleton,
  Space,
  Tag,
  Typography,
  message,
} from 'antd'
import {
  AppstoreOutlined,
  ArrowLeftOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
  CustomerServiceOutlined,
  DownloadOutlined,
  EditOutlined,
  EllipsisOutlined,
  FileTextOutlined,
  FileProtectOutlined,
  InfoCircleOutlined,
  LockOutlined,
  SafetyCertificateFilled,
  SolutionOutlined,
} from '@ant-design/icons'
import { useNavigate, useParams } from 'react-router-dom'
import { formatMoney, StatusTag } from '../components/Common'
import { useAppStore } from '../store'
import type { BenefitPlan, ContractSigningRecord } from '../types'

const { Text, Title } = Typography
const DEMO_CODE = '888888'
const DAY_MS = 24 * 60 * 60 * 1000

type Signer = {
  name: string
  role: '法定代表人' | '授权经营负责人'
  phone: string
}

export function getSigningDeadlineState(deadlineValue: string, now = new Date()) {
  const deadline = new Date(deadlineValue)
  const valid = !Number.isNaN(deadline.getTime())
  const expired = !valid || now.getTime() > deadline.getTime()
  const sameDay = valid
    && now.getFullYear() === deadline.getFullYear()
    && now.getMonth() === deadline.getMonth()
    && now.getDate() === deadline.getDate()
  return {
    deadline,
    expired,
    sameDay: sameDay && !expired,
    daysLeft: expired ? 0 : Math.max(1, Math.ceil((deadline.getTime() - now.getTime()) / DAY_MS)),
  }
}

const maskPhone = (phone: string) => phone.replace(/^(\d{3})\d{4}(\d{4})$/, '$1****$2')
const localDate = (date: Date) => [
  date.getFullYear(),
  String(date.getMonth() + 1).padStart(2, '0'),
  String(date.getDate()).padStart(2, '0'),
].join('-')

const confirmations = [
  '已核对机构主体和签署人身份。',
  '已阅读年度目标及月度履约要求。',
  '已阅读权益发放与冻结规则。',
  '已阅读并同意完整合同及电子签约授权书。',
]

const terms = [
  ['合同主体', '签署主体须为机构法人或经有效授权的经营负责人。'],
  ['付款与充值', '年度合作款按平台充值规则执行，到账金额计入本合同履约。'],
  ['消耗口径', '以新氧商业广告系统最终确认的有效广告消耗数据为准。'],
  ['数据确认', '每月第 5 个工作日前完成上月数据确认，逾期视为认可。'],
  ['权益规则', '条件型权益按履约结果释放，未达标部分可延迟或冻结。'],
  ['违约处理', '连续 3 个月履约率低于 80% 时，平台可终止合同并冻结未发权益。'],
  ['合同终止', '终止前已发权益及已发生消耗按实际记录结算。'],
  ['争议解决', '协商不成时，提交合同签署地有管辖权的人民法院处理。'],
]

function SignaturePad({ onChange, disabled = false }: { onChange: (summary: string) => void; disabled?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const hasInk = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = window.devicePixelRatio || 1
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    canvas.width = width * ratio
    canvas.height = height * ratio
    const context = canvas.getContext('2d')
    context?.scale(ratio, ratio)
    if (context) {
      context.strokeStyle = '#172b4d'
      context.lineWidth = 2.4
      context.lineCap = 'round'
      context.lineJoin = 'round'
    }
  }, [])

  const point = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
  const start = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return
    drawing.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    const context = event.currentTarget.getContext('2d')
    const current = point(event)
    context?.beginPath()
    context?.moveTo(current.x, current.y)
  }
  const move = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled || !drawing.current) return
    const current = point(event)
    const context = event.currentTarget.getContext('2d')
    context?.lineTo(current.x, current.y)
    context?.stroke()
    if (!hasInk.current) {
      hasInk.current = true
      onChange('手写签名已采集')
    }
  }
  const stop = () => { drawing.current = false }
  const clear = () => {
    if (disabled) return
    const canvas = canvasRef.current
    const context = canvas?.getContext('2d')
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height)
    hasInk.current = false
    onChange('')
  }

  return (
    <div className="mobile-signature">
      <canvas
        ref={canvasRef}
        aria-label="手写签名区域"
        aria-disabled={disabled}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
      />
      <span>请在框内签署本人姓名</span>
      <Button type="link" disabled={disabled} onClick={clear}>清空重签</Button>
    </div>
  )
}

export default function AppContractSign() {
  const { contractId = '' } = useParams()
  const navigate = useNavigate()
  const appMenuItems = [
    { key: 'hub', icon: <AppstoreOutlined />, label: '返回年框工作台', onClick: () => navigate('/app') },
    { type: 'divider' as const },
    { key: 'contracts', icon: <FileTextOutlined />, label: '年框合同', onClick: () => navigate('/app/contracts') },
    { key: 'approvals', icon: <SolutionOutlined />, label: '审批中心', onClick: () => navigate('/app/approvals') },
    { type: 'divider' as const },
    { key: 'service', icon: <CustomerServiceOutlined />, label: '联系客服', onClick: () => message.info('客服热线：400-888-7711') },
  ]
  const contracts = useAppStore((state) => state.contracts)
  const institutions = useAppStore((state) => state.institutions)
  const benefitPlans = useAppStore((state) => state.benefitPlans)
  const schemes = useAppStore((state) => state.schemes)
  const signContract = useAppStore((state) => state.signContract)
  const contract = contracts.find((item) => item.id === contractId)
  const institution = institutions.find((item) => item.id === contract?.institutionId)
  const scheme = schemes.find((item) => item.id === contract?.planId)
  const benefits = benefitPlans.filter((item) => item.contractId === contractId)
  const draftKey = `soyoung-app-sign-draft-${contractId}`
  const contactKey = `soyoung-app-sign-contact-${contractId}`
  const [loading, setLoading] = useState(true)
  const [checked, setChecked] = useState<boolean[]>([false, false, false, false])
  const [code, setCode] = useState('')
  const [verified, setVerified] = useState(false)
  const [countdown, setCountdown] = useState(0)
  const [signMethod, setSignMethod] = useState<'手写签名' | '企业电子章'>('手写签名')
  const [signature, setSignature] = useState('')
  const [fullContract, setFullContract] = useState(false)
  const [ruleOpen, setRuleOpen] = useState(false)
  const [identityOpen, setIdentityOpen] = useState(false)
  const [contactOpen, setContactOpen] = useState(false)
  const [benefitsOpen, setBenefitsOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [validationError, setValidationError] = useState<'confirmations' | 'verification' | 'signature' | ''>('')
  const [now, setNow] = useState(() => new Date())
  const [signer, setSigner] = useState<Signer>({
    name: '王海宁',
    role: '法定代表人',
    phone: '13800132180',
  })
  const [contact, setContact] = useState(() => {
    const saved = localStorage.getItem(contactKey)
    return saved ? JSON.parse(saved) : {
      invoiceTitle: institution?.name ?? '北京联合丽格第一医疗美容医院',
      taxNo: '9111**********6X',
      invoiceType: '增值税专用发票',
      contactName: institution?.contact ?? '王经理',
      phone: institution?.phone ?? '138****2180',
      email: 'business@institution.cn',
    }
  })
  const [contactForm] = Form.useForm()
  const [identityForm] = Form.useForm<Signer>()
  const confirmationRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 450)
    const saved = localStorage.getItem(draftKey)
    if (saved) {
      try {
        const draft = JSON.parse(saved)
        setChecked(draft.checked ?? [false, false, false, false])
        setSignMethod(draft.signMethod ?? '手写签名')
        setSignature(draft.signMethod === '企业电子章' ? '企业电子章授权确认' : '')
        if (draft.signer) setSigner(draft.signer)
      } catch {
        localStorage.removeItem(draftKey)
      }
    }
    return () => window.clearTimeout(timer)
  }, [draftKey])

  useEffect(() => {
    if (!countdown) return
    const timer = window.setInterval(() => setCountdown((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearInterval(timer)
  }, [countdown])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  const monthlyTarget = contract ? Math.round(contract.target / 12) : 0
  const quarterlyTargets = useMemo(() => Array.from({ length: 4 }, (_, index) => ({
    quarter: `Q${index + 1}`,
    target: monthlyTarget * 3,
  })), [monthlyTarget])
  const allChecked = checked.every(Boolean)
  const signed = !!contract?.signingRecord || (!!contract?.signedAt && contract?.status !== '待签署')
  const signDeadline = contract?.signDeadline ?? (contract ? `${contract.endDate}T23:59:59+08:00` : '')
  const deadlineState = useMemo(() => getSigningDeadlineState(signDeadline, now), [signDeadline, now])
  const expired = deadlineState.expired
  const unavailable = !!contract && (contract.status !== '待签署' || expired)
  const incompleteCount = checked.filter((item) => !item).length + (verified ? 0 : 1) + (signature ? 0 : 1)

  if (loading) return <div className="mobile-stage"><main className="mobile-contract-shell"><div className="mobile-skeleton"><Skeleton active paragraph={{ rows: 12 }} /></div></main></div>
  if (!contract || !institution) return <div className="mobile-stage"><main className="mobile-contract-shell"><Result status="404" title="未找到合同" subTitle={`合同 ${contractId || '-'} 不存在或已被移除`} extra={<Button type="primary" onClick={() => navigate('/overview')}>返回平台首页</Button>} /></main></div>

  const signedRecord = contract.signingRecord
  const sendCode = () => {
    if (unavailable) return
    setCountdown(60)
    message.success('验证码已发送，演示验证码为 888888')
  }
  const verify = () => {
    if (unavailable) return
    if (code !== DEMO_CODE) {
      setVerified(false)
      message.error('验证码错误，请输入 888888')
      return
    }
    setVerified(true)
    message.success('身份验证通过')
  }
  const saveDraft = () => {
    localStorage.setItem(draftKey, JSON.stringify({ checked, signMethod, signer }))
    message.success('签署进度已暂存')
    navigate('/app/contracts')
  }
  const submit = () => {
    if (expired) {
      message.error('合同已超过签署截止时间，无法继续签署')
      return
    }
    if (contract.status !== '待签署') {
      message.warning(`当前合同状态为“${contract.status}”，无法签署`)
      return
    }
    if (!allChecked) {
      setValidationError('confirmations')
      confirmationRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      message.warning('请逐项完成四项签署前确认')
      return
    }
    if (!verified) {
      setValidationError('verification')
      document.getElementById('identity-verification')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      message.warning('请先完成手机验证码验证')
      return
    }
    if (!signature) {
      setValidationError('signature')
      document.getElementById('electronic-signature')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      message.warning('请完成手写签名或确认使用企业电子章')
      return
    }
    setValidationError('')
    setSubmitting(true)
    window.setTimeout(() => {
      const signedOn = new Date()
      const signedAt = signedOn.toLocaleString('zh-CN', { hour12: false })
      const contractualStart = new Date(`${contract.startDate}T00:00:00+08:00`)
      const record: ContractSigningRecord = {
        signerName: signer.name,
        signerPhone: maskPhone(signer.phone),
        signerRole: signer.role,
        method: signMethod,
        verificationPassed: true,
        signatureSummary: signature,
        device: `Web · ${navigator.platform || 'Mobile'}`,
        ip: '117.136.38.**',
        signedAt,
        effectiveDate: localDate(signedOn > contractualStart ? signedOn : contractualStart),
      }
      const success = signContract(contract.id, record)
      setSubmitting(false)
      if (success) {
        localStorage.removeItem(draftKey)
        window.scrollTo({ top: 0, behavior: 'smooth' })
        message.success('合同签署成功')
      } else {
        message.info('合同已签署，无需重复提交')
      }
    }, 700)
  }
  const saveContact = () => contactForm.validateFields().then((values) => {
    setContact(values)
    localStorage.setItem(contactKey, JSON.stringify(values))
    setContactOpen(false)
    message.success('发票与联系人信息已保存')
  })
  const saveIdentity = () => identityForm.validateFields().then((values) => {
    setSigner(values)
    setVerified(false)
    setCode('')
    setCountdown(0)
    setIdentityOpen(false)
    message.success('签署人信息已更新，请重新完成手机验证')
  })

  if (signed) {
    return (
      <div className="mobile-stage">
        <main className="mobile-contract-shell mobile-result-shell">
          <header className="mobile-topbar">
            <Button type="text" aria-label="返回" icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)} />
            <b>年度策略签约</b>
            <Dropdown trigger={['click']} menu={{ items: appMenuItems }}>
              <Button type="text" aria-label="更多操作" icon={<EllipsisOutlined />} />
            </Dropdown>
          </header>
          <section className="mobile-success">
            <div className="success-mark"><CheckCircleFilled /></div>
            <Title level={2}>合同签署成功</Title>
            <Text type="secondary">电子合同已存证，签署结果已同步至新氧年度策略平台</Text>
            <div className="success-contract">
              <span>合同编号</span><b>{contract.id}</b>
              <span>签署时间</span><b>{signedRecord?.signedAt ?? contract.signedAt}</b>
              <span>合同约定起始日</span><b>{contract.startDate}</b>
              <span>实际生效日</span><b>{signedRecord?.effectiveDate ?? contract.startDate}</b>
              <span>签署方式</span><b>{signedRecord?.method ?? '电子签署'}</b>
            </div>
            <div className="next-step"><ClockCircleOutlined /><div><b>下一步：等待首期权益发放</b><span>预计合同生效后 3 个工作日内生成发放任务</span></div></div>
            <Space direction="vertical" size={10} style={{ width: '100%' }}>
              <Button block size="large" type="primary" onClick={() => setFullContract(true)}>查看电子合同</Button>
              <Button block size="large" onClick={() => setBenefitsOpen(true)}>查看权益计划</Button>
              <Button block size="large" type="text" onClick={() => navigate('/app/contracts')}>返回合同列表</Button>
            </Space>
          </section>
          <Drawer className="mobile-contract-drawer" title="电子合同" placement="bottom" height="92%" open={fullContract} onClose={() => setFullContract(false)}>
            <FullContract contractId={contract.id} institutionName={institution.name} year={contract.year} />
          </Drawer>
          <Drawer className="mobile-contract-drawer" title="权益发放计划" placement="bottom" height="76%" open={benefitsOpen} onClose={() => setBenefitsOpen(false)}>
            <BenefitPlanDetails benefits={benefits} />
          </Drawer>
        </main>
      </div>
    )
  }

  return (
    <div className="mobile-stage">
      <main className="mobile-contract-shell">
        <header className="mobile-topbar">
          <Button type="text" aria-label="返回" icon={<ArrowLeftOutlined />} onClick={() => window.history.length > 1 ? navigate(-1) : message.info('当前为独立演示入口')} />
          <b>年度策略签约</b>
          <Dropdown trigger={['click']} menu={{ items: appMenuItems }}>
            <Button type="text" aria-label="更多操作" icon={<EllipsisOutlined />} />
          </Dropdown>
        </header>
        <div className="secure-strip"><LockOutlined /> 新氧企业签 · 数据加密保护 · 全程可信存证</div>
        <div className="mobile-content">
          {expired && <Alert showIcon type="error" message="合同已过签署截止时间" description="当前页面仅供查看，验证码、电子签名和确认签署均已禁用。请联系新氧 BD 重新发起合同。" action={<Button size="small" onClick={() => message.info(`已为您记录重新发起申请，负责人：${institution.bd}`)}>联系 BD</Button>} />}
          {!expired && contract.status !== '待签署' && <Alert showIcon type="warning" message={`当前合同状态为“${contract.status}”`} description="仅待签署合同可完成电子签署，当前页面为只读状态。" />}
          <section className="mobile-status-card">
            <div>
              <span className="mobile-kicker">CONTRACT STATUS</span>
              <Space>{expired ? <Tag color="error">已过期</Tag> : <StatusTag status={contract.status} />}<Text type="secondary">签署截止 {deadlineState.deadline.toLocaleString('zh-CN', { hour12: false }).replaceAll('/', '-')}</Text></Space>
            </div>
            <div className={`deadline ${expired ? 'is-expired' : ''}`}><b>{expired ? '只读' : deadlineState.sameDay ? '今天' : deadlineState.daysLeft}</b><span>{expired ? '签署已截止' : deadlineState.sameDay ? '今日截止' : '天后截止'}</span></div>
          </section>

          <MobileSection title="签约主体与身份" extra={<Button type="link" disabled={unavailable} onClick={() => { identityForm.setFieldsValue(signer); setIdentityOpen(true) }}>信息有误</Button>}>
            <Descriptions className="mobile-descriptions" size="small" column={1} colon={false} items={[
              { key: 'institution', label: '机构名称', children: institution.name },
              { key: 'id', label: '机构 ID', children: institution.id },
              { key: 'city', label: '所在城市', children: institution.city },
              { key: 'subject', label: '签署主体', children: institution.name },
              { key: 'credit', label: '统一社会信用代码', children: '9111**********6X' },
              { key: 'bd', label: '合作负责人', children: `${institution.bd}（新氧 BD）` },
            ]} />
            <Divider />
            <div className="current-signer">
              <div className="signer-avatar">{signer.name.slice(0, 1)}</div>
              <div><span>当前签署人</span><b>{signer.name} · {maskPhone(signer.phone)}</b><small>{signer.role} · {verified ? '手机验证已通过' : '实名认证已通过'}</small></div>
              <SafetyCertificateFilled />
            </div>
          </MobileSection>

          <MobileSection title="关键承诺摘要" className="commitment-card" extra={<Tag color="blue">{contract.tier}梯度</Tag>}>
            <div className="contract-id"><span>合同编号</span><b>{contract.id}</b></div>
            <div className="key-figures">
              <div><span>合同金额</span><strong>{formatMoney(contract.amount)}</strong><small>合同总额含税，以电子合同正文为准</small></div>
              <div><span>年度广告消耗目标</span><strong>{formatMoney(contract.target)}</strong><small>月均最低 {formatMoney(monthlyTarget)}</small></div>
            </div>
            <div className="summary-grid">
              <div><span>合作年度</span><b>{contract.year} 年</b></div>
              <div><span>权益总额</span><b>{formatMoney(contract.benefitAmount)}</b></div>
              <div><span>合同期限</span><b>{contract.startDate}<br />至 {contract.endDate}</b></div>
            </div>
            <div className="mobile-actions">
              <Button icon={<DownloadOutlined />} onClick={() => message.success('合同 PDF 已加入下载任务（演示）')}>下载合同 PDF</Button>
              <Button type="primary" ghost onClick={() => setFullContract(true)}>查看完整合同</Button>
            </div>
          </MobileSection>

          <MobileSection title="年度履约承诺" extra={<Button type="link" onClick={() => setRuleOpen(true)}>规则详情</Button>}>
            <div className="performance-target">
              <div><span>年度目标</span><b>{formatMoney(contract.target)}</b></div>
              <div><span>月均最低</span><b>{formatMoney(monthlyTarget)}</b></div>
            </div>
            <div className="thresholds">
              <span className="normal">≥100% 正常</span><span className="warning">80%-100% 预警</span><span className="danger">&lt;80% 异常</span>
            </div>
            <div className="rhythm-mobile">
              <div className="rhythm-head"><b>12 月履约节奏</b><small>每月最低 {formatMoney(monthlyTarget, true)}</small></div>
              <div className="rhythm-bars">{Array.from({ length: 12 }, (_, index) => <div key={index}><span style={{ height: `${35 + ((index * 7) % 35)}%` }} /><small>{index + 1}月</small></div>)}</div>
            </div>
            <Collapse ghost size="small" items={[{ key: 'quarter', label: '展开查看季度目标', children: <div className="quarter-grid">{quarterlyTargets.map((item) => <div key={item.quarter}><b>{item.quarter}</b><span>{formatMoney(item.target, true)}</span></div>)}</div> }]} />
            <Alert type="warning" showIcon message="连续 3 个月履约率低于 80% 将触发违约" description="履约率 = 实际广告消耗 ÷ 月度目标消耗 × 100%" />
          </MobileSection>

          <MobileSection title="合同权益清单" extra={<Text strong>{formatMoney(contract.benefitAmount)}</Text>}>
            <div className="benefit-summary">
              <div><span>首期预计发放</span><b>{formatMoney(benefits[0]?.plannedAmount ?? contract.benefitAmount * .55)}</b></div>
              <div><span>条件型权益</span><b>{formatMoney(benefits.slice(1).reduce((sum, item) => sum + item.plannedAmount, 0))}</b></div>
            </div>
            <Collapse
              className="benefit-collapse"
              ghost
              defaultActiveKey={['0']}
              items={(benefits.length ? benefits : [
                { name: '广告体验金', type: '资金类', plannedAmount: contract.benefitAmount * .55, plannedDate: '合同生效后 3 日', condition: '合同生效', state: '待发放' },
                { name: '营销活动补贴', type: '补贴类', plannedAmount: contract.benefitAmount * .25, plannedDate: `${contract.year}-06-15`, condition: '累计履约率 ≥ 90%', state: '待发放' },
                { name: '专属流量与运营服务', type: '服务类', plannedAmount: contract.benefitAmount * .2, plannedDate: '按季度', condition: '季度履约达标', state: '待发放' },
              ]).map((item, index) => ({
                key: String(index),
                label: <div className="benefit-label"><span className="benefit-badge">{index + 1}</span><div><b>{item.name}</b><small>{item.type}</small></div><strong>{formatMoney(item.plannedAmount)}</strong></div>,
                children: <div className="benefit-detail"><span>发放时间：{item.plannedDate}</span><span>发放条件：{item.condition}</span><span>有效期：发放后 90 天</span><Tag color="processing">{item.state}</Tag></div>,
              }))}
            />
            <Alert type="info" showIcon message="合同生效后生成发放计划" description="未满足履约条件的权益可能延迟发放或冻结。" />
          </MobileSection>

          <MobileSection title="关键合同条款" extra={<Text type="secondary">V3.3 · {contract.year === 2027 ? '2026-12-15' : '2026-01-01'}</Text>}>
            <div className="term-list">{terms.map(([title, content], index) => <button key={title} type="button" onClick={() => setFullContract(true)}><span>{String(index + 1).padStart(2, '0')}</span><div><b>{title}</b><small>{content}</small></div></button>)}</div>
            <div className="risk-note"><InfoCircleOutlined /><span>请重点关注权益冻结、违约终止及数据确认条款。</span></div>
          </MobileSection>

          <MobileSection title="发票与业务联系人" extra={<Button type="link" icon={<EditOutlined />} onClick={() => { contactForm.setFieldsValue(contact); setContactOpen(true) }}>编辑</Button>}>
            <Descriptions className="mobile-descriptions" size="small" column={1} colon={false} items={[
              { key: 'invoice', label: '发票抬头', children: contact.invoiceTitle },
              { key: 'tax', label: '纳税人识别号', children: contact.taxNo },
              { key: 'type', label: '开票类型', children: contact.invoiceType },
              { key: 'contact', label: '业务联系人', children: `${contact.contactName} · ${contact.phone}` },
              { key: 'email', label: '联系邮箱', children: contact.email },
            ]} />
          </MobileSection>

          <div ref={confirmationRef}>
            <MobileSection title="签署前确认" className={validationError === 'confirmations' ? 'section-error' : !allChecked && checked.some(Boolean) ? 'confirmation-warning' : ''}>
              <div className="confirmation-list">{confirmations.map((item, index) => <Checkbox key={item} disabled={unavailable} checked={checked[index]} onChange={(event) => { setValidationError(''); setChecked((values) => values.map((value, i) => i === index ? event.target.checked : value)) }}>{item}</Checkbox>)}</div>
              <Progress percent={checked.filter(Boolean).length * 25} size="small" strokeColor="#2878ff" format={() => `${checked.filter(Boolean).length}/4 已确认`} />
            </MobileSection>
          </div>

          <div id="identity-verification">
            <MobileSection title="身份验证" className={validationError === 'verification' ? 'section-error' : ''}>
              <div className="verified-phone"><span>验证手机号</span><b>{maskPhone(signer.phone)}</b><Tag color={verified ? 'success' : 'default'}>{verified ? '已验证' : '待验证'}</Tag></div>
              <div className="code-row"><Input inputMode="numeric" maxLength={6} value={code} onChange={(event) => { setValidationError(''); setCode(event.target.value.replace(/\D/g, '')) }} placeholder="请输入 6 位验证码" disabled={unavailable || verified} /><Button disabled={unavailable || countdown > 0 || verified} onClick={sendCode}>{countdown ? `${countdown}s` : '发送验证码'}</Button><Button type="primary" disabled={unavailable || code.length !== 6 || verified} onClick={verify}>验证</Button></div>
              <Text type="secondary">演示环境验证码：<Text code>888888</Text></Text>
            </MobileSection>
          </div>

          <div id="electronic-signature">
            <MobileSection title="电子签名" className={validationError === 'signature' ? 'section-error' : ''}>
              <Radio.Group className="sign-method" disabled={unavailable} value={signMethod} onChange={(event) => {
                setValidationError('')
                const value = event.target.value as '手写签名' | '企业电子章'
                setSignMethod(value)
                setSignature(value === '企业电子章' ? '企业电子章授权确认' : '')
              }}>
                <Radio.Button value="手写签名">本人手写签名</Radio.Button>
                <Radio.Button value="企业电子章">使用企业电子章</Radio.Button>
              </Radio.Group>
              {signMethod === '手写签名' ? <SignaturePad disabled={unavailable} onChange={setSignature} /> : <div className="company-seal"><div className="seal-preview">新氧医美<br />电子合同专用章</div><div><b>企业电子章授权有效</b><span>已核验用章授权书与签署人身份</span><Tag color="success">可用于本合同签署</Tag></div></div>}
              <div className="security-record"><FileProtectOutlined /><div><b>签署安全记录</b><span>时间：提交时生成 · 设备：当前 Web 设备</span><span>IP：117.136.38.** · 已启用可信时间戳</span></div></div>
            </MobileSection>
          </div>
        </div>

        <footer className="mobile-sign-footer">
          <div className={expired ? 'footer-expired' : ''}><LockOutlined /> {expired ? '合同已过期，当前为只读状态' : incompleteCount ? `还需完成 ${incompleteCount} 项 · 签署后电子合同具有法律效力` : '信息已齐备 · 可确认签署'}</div>
          <Space.Compact block>
            <Button size="large" onClick={saveDraft}>暂存退出</Button>
            <Button size="large" type="primary" loading={submitting} disabled={unavailable} onClick={submit}>{expired ? '合同已过期' : '确认签署'}</Button>
          </Space.Compact>
        </footer>

        <Drawer className="mobile-contract-drawer" title="完整合同正文" placement="bottom" height="92%" open={fullContract} onClose={() => setFullContract(false)}>
          <FullContract contractId={contract.id} institutionName={institution.name} year={contract.year} />
        </Drawer>
        <Modal title="履约规则详情" open={ruleOpen} onCancel={() => setRuleOpen(false)} footer={<Button type="primary" onClick={() => setRuleOpen(false)}>我已了解</Button>}>
          <div className="rule-list">
            <div className="normal"><b>正常</b><span>月度履约率 ≥ 100%，按计划释放权益。</span></div>
            <div className="warning"><b>预警</b><span>80% ≤ 履约率 &lt; 100%，BD 跟进并调整投放。</span></div>
            <div className="danger"><b>异常</b><span>履约率 &lt; 80%，当期条件型权益暂停发放。</span></div>
            <div className="breach"><b>违约</b><span>连续 3 个月异常，合同可终止且未发权益冻结。</span></div>
          </div>
        </Modal>
        <Modal title="重新验证签署身份" open={identityOpen} onCancel={() => setIdentityOpen(false)} onOk={saveIdentity} okText="更新并重新验证">
          <Alert type="info" showIcon message="切换签署人需重新完成企业授权与实名认证" />
          <Form form={identityForm} layout="vertical" style={{ marginTop: 18 }}>
            <Form.Item name="name" label="签署人姓名" rules={[{ required: true, message: '请输入签署人姓名' }, { min: 2, message: '姓名至少 2 个字' }]}><Input /></Form.Item>
            <Form.Item name="role" label="授权身份" rules={[{ required: true }]}><Radio.Group options={['法定代表人', '授权经营负责人']} /></Form.Item>
            <Form.Item name="phone" label="手机号码" rules={[{ required: true, message: '请输入手机号码' }, { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的 11 位手机号码' }]}><Input inputMode="tel" maxLength={11} /></Form.Item>
          </Form>
        </Modal>
        <Modal title="编辑发票与联系人" open={contactOpen} onCancel={() => setContactOpen(false)} onOk={saveContact} okText="保存信息">
          <Form form={contactForm} layout="vertical">
            <Form.Item name="invoiceTitle" label="发票抬头" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="taxNo" label="纳税人识别号" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="invoiceType" label="开票类型" rules={[{ required: true }]}><Radio.Group options={['增值税专用发票', '增值税普通发票']} /></Form.Item>
            <Form.Item name="contactName" label="业务联系人" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="phone" label="联系电话" rules={[{ required: true }]}><Input /></Form.Item>
            <Form.Item name="email" label="联系邮箱" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
          </Form>
        </Modal>
      </main>
    </div>
  )
}

function MobileSection({ title, extra, children, className = '' }: { title: string; extra?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return <section className={`mobile-section ${className}`}><header><h2>{title}</h2>{extra}</header><div className="mobile-section-body">{children}</div></section>
}

function FullContract({ contractId, institutionName, year }: { contractId: string; institutionName: string; year: number }) {
  return (
    <article className="full-contract">
      <div className="contract-document-head"><SafetyCertificateFilled /><div><h2>新氧年度广告策略合作合同</h2><span>合同编号：{contractId}</span></div></div>
      <p>甲方：北京新氧科技有限公司</p>
      <p>乙方：{institutionName}</p>
      <p>双方基于平等、自愿、诚实信用原则，就 {year} 年度广告策略合作达成以下约定。</p>
      {terms.map(([title, content], index) => <section key={title}><h3>第{index + 1}条 {title}</h3><p>{content} 双方应依照本合同约定及时履行通知、确认及配合义务，相关操作记录、系统数据和电子存证均作为合同履行依据。</p></section>)}
      <Divider />
      <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="附件：电子签约授权书、权益发放规则、履约口径说明" />
    </article>
  )
}

function BenefitPlanDetails({ benefits }: { benefits: BenefitPlan[] }) {
  if (!benefits.length) return <Empty description="权益计划将在合同生效后生成" />
  return (
    <div className="mobile-benefit-plans">
      {benefits.map((item) => (
        <section key={item.id}>
          <header><div><b>{item.name}</b><span>{item.type}</span></div><Tag color={item.state === '已发放' ? 'success' : 'processing'}>{item.state}</Tag></header>
          <strong>{formatMoney(item.plannedAmount)}</strong>
          <dl>
            <dt>计划发放</dt><dd>{item.plannedDate}</dd>
            <dt>发放条件</dt><dd>{item.condition}</dd>
            <dt>有效期</dt><dd>发放后 90 天</dd>
          </dl>
        </section>
      ))}
    </div>
  )
}
