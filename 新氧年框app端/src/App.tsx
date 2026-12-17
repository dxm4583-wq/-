import { Navigate, Route, Routes } from 'react-router-dom'
import AppLayout, { routeLabels } from './components/AppLayout'
import Overview from './pages/Overview'
import { ContractApprovals, ContractSigningList, CreateContract, SchemeManagement } from './pages/Signing'
import { BenefitConfig, BenefitPlans, BenefitRecords } from './pages/Benefits'
import { InstitutionAnalysis, MonthlyPerformancePage, PerformanceOverview, PerformanceWarnings } from './pages/Performance'
import { PenaltyInstitutions, PenaltyRecords, PenaltyRules } from './pages/Penalties'
import { AllContracts, ContractChanges, ContractRenewals, ContractTerminations } from './pages/Contracts'
import AppContractSign from './pages/AppContractSign'
import AppContractList from './pages/AppContractList'
import AppAnnualApply from './pages/AppAnnualApply'
import AppApprovalList from './pages/AppApprovalList'
import AppApprovalDetail from './pages/AppApprovalDetail'
import AppHub from './pages/AppHub'

const implementedRoutes: Record<string, React.ReactNode> = {
  '/signing/contracts': <ContractSigningList />,
  '/signing/create': <CreateContract />,
  '/signing/schemes': <SchemeManagement />,
  '/signing/approvals': <ContractApprovals />,
  '/benefits/config': <BenefitConfig />,
  '/benefits/plans': <BenefitPlans />,
  '/benefits/records': <BenefitRecords />,
  '/performance/overview': <PerformanceOverview />,
  '/performance/monthly': <MonthlyPerformancePage />,
  '/performance/warnings': <PerformanceWarnings />,
  '/performance/analysis': <InstitutionAnalysis />,
  '/penalties/institutions': <PenaltyInstitutions />,
  '/penalties/rules': <PenaltyRules />,
  '/penalties/records': <PenaltyRecords />,
  '/contracts/all': <AllContracts />,
  '/contracts/changes': <ContractChanges />,
  '/contracts/terminations': <ContractTerminations />,
  '/contracts/renewals': <ContractRenewals />,
}

export default function App() {
  return (
    <Routes>
      <Route path="/app" element={<AppHub />} />
      <Route path="/app/contracts" element={<AppContractList />} />
      <Route path="/app/contracts/apply" element={<AppAnnualApply />} />
      <Route path="/app/contracts/:contractId/sign" element={<AppContractSign />} />
      <Route path="/app/approvals" element={<AppApprovalList />} />
      <Route path="/app/approvals/:approvalId" element={<AppApprovalDetail />} />
      <Route element={<AppLayout />}>
        <Route index element={<Navigate to="/overview" replace />} />
        <Route path="/overview" element={<Overview />} />
        {Object.entries(routeLabels)
          .filter(([path]) => path !== '/overview')
          .map(([path]) => <Route key={path} path={path} element={implementedRoutes[path]} />)}
        <Route path="*" element={<Navigate to="/overview" replace />} />
      </Route>
    </Routes>
  )
}
