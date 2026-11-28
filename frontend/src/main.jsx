import React from 'react'
import ReactDOM from 'react-dom/client'
import Welcome from './Welcome.jsx'
import Provider from './Provider.jsx'
import Login from './Login.jsx'
import Signup from './Signup.jsx'
import './index.css'

const path = window.location.pathname

let Component = Welcome
if (path === '/provider') Component = Provider
if (path === '/login') Component = Login
if (path === '/signup') Component = Signup

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Component />
  </React.StrictMode>,
)
