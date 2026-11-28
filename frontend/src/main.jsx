import React from 'react'
import ReactDOM from 'react-dom/client'
import Welcome from './Welcome.jsx'
import Provider from './Provider.jsx'
import ReportForm from './ReportForm.jsx'
import ConsentScreen from './ConsentScreen.jsx'
import Confirmation from './Confirmation.jsx'
import ProviderLogin from './ProviderLogin.jsx'
import AcceptInvitation from './AcceptInvitation.jsx'
import CaseDetail from './CaseDetail.jsx'
import AdminDashboard from './AdminDashboard.jsx'
import './index.css'

const path = window.location.pathname

let Component = Welcome
if (path === '/provider') Component = Provider
if (path === '/form') Component = ReportForm
if (path === '/consent') Component = ConsentScreen
if (path === '/confirmation') Component = Confirmation
if (path === '/provider-login') Component = ProviderLogin
if (path === '/accept-invitation') Component = AcceptInvitation
if (path === '/case-detail') Component = CaseDetail
if (path === '/admin') Component = AdminDashboard

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Component />
  </React.StrictMode>
)
