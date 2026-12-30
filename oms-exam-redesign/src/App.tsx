import React, { useState } from 'react'
import { AppProvider, useApp } from '@/lib/app'
import { canAccessPage, FULLSCREEN_PAGES } from '@/lib/navigation'
import { AccessDenied, AppShell, HelpModal, NotFound, PendingQueueDrawer } from '@/components/AppShell'
import { PrototypePanel } from '@/components/PrototypePanel'
import { ToastHost } from '@/components/ToastHost'
import OverviewPage from '@/pages/OverviewPage'
import DashboardPage from '@/pages/DashboardPage'
import ManagePage from '@/pages/ManagePage'
import ExamineesPage from '@/pages/ExamineesPage'
import RecordsPage from '@/pages/RecordsPage'
import ExportsPage from '@/pages/ExportsPage'
import BillsPage from '@/pages/BillsPage'
import SettingsPage from '@/pages/SettingsPage'
import ConfigsPage from '@/pages/ConfigsPage'
import ConfigDetailPage from '@/pages/ConfigDetailPage'
import LivePage from '@/pages/LivePage'
import MonitorPage from '@/pages/MonitorPage'
import ReplayPage from '@/pages/ReplayPage'
import ExamineeVideoPage from '@/pages/ExamineeVideoPage'
import LandingPage from '@/pages/LandingPage'

function PageRouter() {
  const { page, params } = useApp()
  switch (page) {
    case 'overview':
      return <OverviewPage />
    case 'dashboard':
      return <DashboardPage mode="examinees" />
    case 'dashboard-supervisors':
      return <DashboardPage mode="supervisors" />
    case 'dashboard-location-configs':
      return <DashboardPage mode="location-configs" />
    case 'manage':
      return <ManagePage />
    case 'examinees':
      return <ExamineesPage />
    case 'records':
      return <RecordsPage />
    case 'exports':
      return <ExportsPage />
    case 'bills':
      return <BillsPage />
    case 'settings':
      return <SettingsPage />
    case 'configs':
      return <ConfigsPage />
    case 'config-detail':
      return <ConfigDetailPage configId={params.configId} />
    case 'invigilation':
      return <LivePage mode="panel" />
    case 'video-board':
      return <LivePage mode="video" />
    case 'answer-info':
      return <LivePage mode="answers" />
    case 'monitor':
      return <MonitorPage />
    case 'replay':
      return <ReplayPage examineeId={params.examineeId} />
    case 'examinee-video':
      return <ExamineeVideoPage examineeId={params.examineeId} />
    case 'landing':
      return <LandingPage />
    case 'not-found':
      return <NotFound />
    default:
      return <NotFound />
  }
}

function AppContent() {
  const { role, page, stage, scenario, params } = useApp()
  const [queueOpen, setQueueOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)

  const isCandidate = role === 'candidate' || page === 'landing'
  const allowed = page === 'not-found' || page === 'landing' || canAccessPage(role, page)
  const isFullscreen = FULLSCREEN_PAGES.includes(page)
  const key = `${page}-${stage}-${scenario}-${role}-${params.examineeId || params.configId || ''}`

  let content: React.ReactNode
  if (isCandidate) {
    content = <PageRouter />
  } else if (!allowed) {
    content = <AppShell onOpenHelp={() => setHelpOpen(true)} onOpenQueue={() => setQueueOpen(true)}><AccessDenied /></AppShell>
  } else if (isFullscreen) {
    content = <PageRouter />
  } else {
    content = (
      <AppShell onOpenHelp={() => setHelpOpen(true)} onOpenQueue={() => setQueueOpen(true)}>
        <PageRouter />
      </AppShell>
    )
  }

  return (
    <>
      <React.Fragment key={key}>{content}</React.Fragment>
      <PendingQueueDrawer open={queueOpen} onClose={() => setQueueOpen(false)} />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <PrototypePanel />
      <ToastHost />
    </>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  )
}
