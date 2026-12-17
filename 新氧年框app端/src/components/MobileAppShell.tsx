import { AppstoreOutlined, ArrowLeftOutlined, CustomerServiceOutlined, EllipsisOutlined, FileTextOutlined, SolutionOutlined } from '@ant-design/icons'
import { Button, Dropdown, message } from 'antd'
import { useNavigate } from 'react-router-dom'

interface MobileAppShellProps {
  title: string
  children: React.ReactNode
  footer?: React.ReactNode
  backTo?: string
  className?: string
}

export default function MobileAppShell({ title, children, footer, backTo, className = '' }: MobileAppShellProps) {
  const navigate = useNavigate()
  const goBack = () => {
    if (backTo) navigate(backTo)
    else if (window.history.length > 1) navigate(-1)
    else navigate('/app')
  }

  return (
    <div className="mobile-stage">
      <main className={`mobile-contract-shell mobile-native-shell ${className}`}>
        <header className="mobile-native-topbar">
          <Button type="text" aria-label="返回" icon={<ArrowLeftOutlined />} onClick={goBack} />
          <b>{title}</b>
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                { key: 'hub', icon: <AppstoreOutlined />, label: '返回年框工作台', onClick: () => navigate('/app') },
                { type: 'divider' },
                { key: 'contracts', icon: <FileTextOutlined />, label: '年框合同', onClick: () => navigate('/app/contracts') },
                { key: 'approvals', icon: <SolutionOutlined />, label: '审批中心', onClick: () => navigate('/app/approvals') },
                { type: 'divider' },
                { key: 'service', icon: <CustomerServiceOutlined />, label: '联系客服', onClick: () => message.info('客服热线：400-888-7711') },
              ],
            }}
          >
            <Button type="text" aria-label="更多操作" icon={<EllipsisOutlined />} />
          </Dropdown>
        </header>
        {children}
        {footer}
      </main>
    </div>
  )
}
