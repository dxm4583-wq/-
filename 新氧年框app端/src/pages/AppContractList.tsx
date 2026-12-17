import { FileProtectOutlined, PlusOutlined, RightOutlined, SolutionOutlined } from '@ant-design/icons'
import { Button, Empty, Segmented, Space, Tag, Typography } from 'antd'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { StatusTag } from '../components/Common'
import { useAppStore } from '../store'
import { getSigningDeadlineState } from './AppContractSign'
import MobileAppShell from '../components/MobileAppShell'

const { Text } = Typography

export default function AppContractList() {
  const navigate = useNavigate()
  const contracts = useAppStore((state) => state.contracts)
  const institutions = useAppStore((state) => state.institutions)
  const [year, setYear] = useState<2026 | 2027>(2027)
  const appContracts = contracts
    .filter((item) => item.year === year && (['草稿', '待审批', '待签署', '生效中'].includes(item.status) || !!item.signingRecord))
    .sort((left, right) => right.id.localeCompare(left.id))

  return (
    <MobileAppShell title="我的年度合同" backTo="/app">
        <div className="secure-strip"><FileProtectOutlined /> 新氧企业签 · 合同状态已实时同步</div>
        <div className="mobile-contract-list">
          <header>
            <span>ANNUAL CONTRACTS</span>
            <h1>年框申请与签署</h1>
            <Text type="secondary">发起年度申请，跟进审批并完成机构电子签署。</Text>
            <Space.Compact block className="mobile-contract-quick-actions">
              <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('/app/contracts/apply')}>发起年框申请</Button>
              <Button icon={<SolutionOutlined />} onClick={() => navigate('/app/approvals')}>审批中心</Button>
            </Space.Compact>
          </header>
          <Segmented block value={year} onChange={(value) => setYear(value as 2026 | 2027)} options={[2026, 2027].map((value) => ({ label: `${value} 年`, value }))} />
          <div className="mobile-contract-list-label"><span>{year} 年合同</span><small>{appContracts.length} 份</small></div>
          {!appContracts.length ? <Empty description="暂无可查看合同" /> : appContracts.map((contract) => {
            const institution = institutions.find((item) => item.id === contract.institutionId)
            const deadline = contract.signDeadline ?? `${contract.endDate}T23:59:59+08:00`
            const expired = contract.status === '待签署' && getSigningDeadlineState(deadline).expired
            return (
              <button key={contract.id} type="button" className="mobile-contract-list-item" onClick={() => {
                const approval = useAppStore.getState().approvals.find((item) => item.bizId === contract.id)
                if (approval && ['待审批', '审批中'].includes(approval.status)) navigate(`/app/approvals/${approval.id}`)
                else navigate(`/app/contracts/${contract.id}/sign`)
              }}>
                <div className="contract-list-status">
                  {expired ? <Tag color="error">已过期</Tag> : <StatusTag status={contract.status} />}
                  <span>{contract.year} 年 · {contract.tier}梯度</span>
                </div>
                <b>{institution?.name ?? contract.institutionId}</b>
                <small>{contract.id}</small>
                <div className="contract-list-foot">
                  <span>{['待审批', '审批中'].includes(contract.status) ? '查看审批进度' : expired ? '已截止，仅可查看' : contract.status === '待签署' ? `签署截止 ${deadline.slice(0, 10)}` : contract.signedAt ? `签署于 ${contract.signedAt}` : '查看合同详情'}</span>
                  <RightOutlined />
                </div>
              </button>
            )
          })}
        </div>
    </MobileAppShell>
  )
}
