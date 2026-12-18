import { useEffect, useMemo, useState } from 'react'
import { Avatar, Badge, Breadcrumb, Button, Dropdown, Layout, Menu, Select, Space, Tooltip, Typography, message } from 'antd'
import {
  ApartmentOutlined,
  AuditOutlined,
  BellOutlined,
  DashboardOutlined,
  FileDoneOutlined,
  FileProtectOutlined,
  GiftOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MonitorOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  UserOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAppStore } from '../store'

const { Header, Sider, Content } = Layout
const { Text } = Typography

export const routeLabels: Record<string, string> = {
  '/overview': '年度策略总览',
  '/signing/contracts': '合约签约列表',
  '/signing/create': '新建年度合约',
  '/signing/schemes': '签约方案管理',
  '/signing/approvals': '合约审批',
  '/benefits/config': '权益配置',
  '/benefits/plans': '权益发放计划',
  '/benefits/records': '权益发放记录',
  '/performance/overview': '履约总览',
  '/performance/monthly': '月度履约明细',
  '/performance/warnings': '履约风险预警',
  '/performance/analysis': '机构履约分析',
  '/penalties/institutions': '违约机构列表',
  '/penalties/rules': '惩罚规则配置',
  '/penalties/records': '惩罚执行记录',
  '/contracts/all': '全部合约',
  '/contracts/changes': '合约变更记录',
  '/contracts/terminations': '合约终止管理',
  '/contracts/renewals': '合约续约管理',
}

const menuItems = [
  { key: '/overview', icon: <DashboardOutlined />, label: '年度策略总览' },
  {
    key: 'signing',
    icon: <FileDoneOutlined />,
    label: '年度策略签约',
    children: [
      { key: '/signing/contracts', label: '合约签约列表' },
      { key: '/signing/create', label: '新建年度合约' },
      { key: '/signing/schemes', label: '签约方案管理' },
      { key: '/signing/approvals', label: '合约审批' },
    ],
  },
  {
    key: 'benefits',
    icon: <GiftOutlined />,
    label: '权益管理',
    children: [
      { key: '/benefits/config', label: '权益配置' },
      { key: '/benefits/plans', label: '权益发放计划' },
      { key: '/benefits/records', label: '权益发放记录' },
    ],
  },
  {
    key: 'performance',
    icon: <MonitorOutlined />,
    label: '履约监控',
    children: [
      { key: '/performance/overview', label: '履约总览' },
      { key: '/performance/monthly', label: '月度履约明细' },
      { key: '/performance/warnings', label: '履约风险预警' },
      { key: '/performance/analysis', label: '机构履约分析' },
    ],
  },
  {
    key: 'penalties',
    icon: <WarningOutlined />,
    label: '违约惩罚',
    children: [
      { key: '/penalties/institutions', label: '违约机构列表' },
      { key: '/penalties/rules', label: '惩罚规则配置' },
      { key: '/penalties/records', label: '惩罚执行记录' },
    ],
  },
  {
    key: 'contracts',
    icon: <FileProtectOutlined />,
    label: '合约管理',
    children: [
      { key: '/contracts/all', label: '全部合约' },
      { key: '/contracts/changes', label: '合约变更记录' },
      { key: '/contracts/terminations', label: '合约终止管理' },
      { key: '/contracts/renewals', label: '合约续约管理' },
    ],
  },
]

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(() => window.innerWidth < 1200)
  const navigate = useNavigate()
  const location = useLocation()
  const selectedYear = useAppStore((state) => state.selectedYear)
  const setSelectedYear = useAppStore((state) => state.setSelectedYear)
  const resetDemo = useAppStore((state) => state.resetDemo)
  const warnings = useAppStore((state) => state.warnings)
  const penalties = useAppStore((state) => state.penalties)
  const unread = warnings.filter((item) => item.status !== '已完成').length + penalties.filter((item) => item.status === '待执行').length
  const openKeys = useMemo(() => {
    const root = location.pathname.split('/')[1]
    return root === 'overview' ? [] : [root]
  }, [location.pathname])

  useEffect(() => {
    const media = window.matchMedia('(max-width: 1199px)')
    const handleChange = (event: MediaQueryListEvent | MediaQueryList) => setCollapsed(event.matches)
    handleChange(media)
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [])

  const handleReset = () => {
    resetDemo()
    message.success('演示数据已恢复为初始状态')
  }

  return (
    <Layout className="app-shell">
      <Sider width={236} collapsedWidth={72} collapsed={collapsed} className="app-sider" trigger={null}>
        <div className="brand">
          <div className="brand-mark">SO</div>
          {!collapsed && <div><strong>新氧年框</strong><small>ANNUAL STRATEGY</small></div>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          defaultOpenKeys={openKeys}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
        <div className="sider-foot">
          <SafetyCertificateOutlined />
          {!collapsed && <span>数据安全中心<br /><small>Mock 演示环境</small></span>}
        </div>
      </Sider>
      <Layout>
        <Header className="app-header">
          <div className="header-left">
            <Button type="text" className="collapse-btn" icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />} onClick={() => setCollapsed(!collapsed)} />
            <div>
              <b>年度广告策略管理平台</b>
              <Breadcrumb items={[{ title: '首页' }, { title: routeLabels[location.pathname] ?? '业务页面' }]} />
            </div>
          </div>
          <Space size={18} className="header-actions">
            <Select value={selectedYear} onChange={setSelectedYear} options={[2024, 2025, 2026, 2027].map((value) => ({ value, label: `${value}年度` }))} />
            <Tooltip title="重置演示数据">
              <Button type="text" icon={<ReloadOutlined />} onClick={handleReset} />
            </Tooltip>
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  { key: 'warning', icon: <WarningOutlined />, label: `${warnings.filter((item) => item.status !== '已完成').length} 条风险预警`, onClick: () => navigate('/performance/warnings') },
                  { key: 'approval', icon: <AuditOutlined />, label: '查看待审批事项', onClick: () => navigate('/signing/approvals') },
                  { key: 'settings', icon: <SettingOutlined />, label: '通知设置' },
                ],
              }}
            >
              <Badge count={unread} size="small"><Button type="text" icon={<BellOutlined />} /></Badge>
            </Dropdown>
            <div className="user-chip">
              <Avatar icon={<UserOutlined />} />
              <div><b>策略管理员</b><Text type="secondary">运营管理中心</Text></div>
            </div>
          </Space>
        </Header>
        <Content className="app-content"><Outlet /></Content>
      </Layout>
    </Layout>
  )
}
