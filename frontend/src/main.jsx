import React from 'react'
import ReactDOM from 'react-dom/client'
import Welcome from './Welcome.jsx'
import Provider from './Provider.jsx'
import ReportForm from './ReportForm.jsx'
import ConsentScreen from './ConsentScreen.jsx'
import Confirmation from './Confirmation.jsx'
import ProviderLogin from './ProviderLogin.jsx'
import AcceptInvitation from './AcceptInvitation.jsx'
import ReporterAuth from './ReporterAuth.jsx'
import MyReports from './MyReports.jsx'
import CaseDetail from './CaseDetail.jsx'
import AdminDashboard from './AdminDashboard.jsx'
import './index.css'
import { initializeTheme } from './theme'
import ThemeToggle from './ThemeToggle.jsx'
import { loadGlobalTranslations } from './i18n'

initializeTheme()

const path = window.location.pathname

let Component = Welcome
if (path === '/provider') Component = Provider
if (path === '/form') Component = ReportForm
if (path === '/consent') Component = ConsentScreen
if (path === '/confirmation') Component = Confirmation
if (path === '/provider-login') Component = ProviderLogin
if (path === '/reporter-auth') Component = ReporterAuth
if (path === '/my-reports') Component = MyReports
if (path === '/accept-invitation') Component = AcceptInvitation
if (path === '/case-detail') Component = CaseDetail
if (path === '/admin') Component = AdminDashboard

const root = ReactDOM.createRoot(document.getElementById('root'))
loadGlobalTranslations().then(() => {
  root.render(
    <React.StrictMode>
      <Component />
      <ThemeToggle />
    </React.StrictMode>,
  )
})
