import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { ConfigProvider, App as AntApp } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#2878ff',
          colorSuccess: '#12b76a',
          colorWarning: '#f79009',
          colorError: '#f04438',
          borderRadius: 6,
          colorText: '#101828',
          colorTextSecondary: '#667085',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
        },
        components: {
          Layout: { headerBg: '#fff', siderBg: '#101828' },
          Menu: { darkItemBg: '#101828', darkSubMenuItemBg: '#0b1220', darkItemSelectedBg: '#2878ff' },
          Card: { headerHeight: 52 },
          Table: { headerBg: '#f8fafc', headerColor: '#475467' },
        },
      }}
    >
      <AntApp>
        <HashRouter><App /></HashRouter>
      </AntApp>
    </ConfigProvider>
  </StrictMode>,
)
