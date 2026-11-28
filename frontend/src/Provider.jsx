import { useEffect, useState } from 'react'
import { apiFetch } from './api'

export default function Provider() {
  const [view, setView] = useState('loaded')
  const [showExitToast, setShowExitToast] = useState(false)

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const [cases, setCases] = useState([])
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('shukta_auth_user') || '{}')
    } catch {
      return {}
    }
  })

  useEffect(() => {
    const loadInbox = () => {
      apiFetch('/auth/me').then(setAuthUser).catch(() => {})
      apiFetch('/provider/cases')
        .then((data) => {
          setCases(data)
          setView(data.length ? 'loaded' : 'empty')
        })
        .catch(() => window.location.href = '/provider-login')
    }

    loadInbox()
    const intervalId = window.setInterval(loadInbox, 15000)
    return () => window.clearInterval(intervalId)
  }, [])

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST', body: '{}' })
    } catch {
      // Clear local credentials even if the server logout fails.
    }
    sessionStorage.removeItem('shukta_auth_token')
    sessionStorage.removeItem('shukta_auth_user')
    window.location.href = '/provider-login'
  }

  const mappedCases = cases.map((caseItem) => ({
    code: caseItem.code,
    id: caseItem.id,
    type: caseItem.type,
    region: caseItem.region,
    date: caseItem.date,
    status: caseItem.status,
  }))

  return (
    <div className="min-h-screen w-full flex bg-light-surface text-light-on-surface relative font-sans">
      
      {showExitToast && (
        <div className="fixed top-16 right-6 z-50 px-4 py-2 rounded-full bg-light-inverse-surface text-white font-semibold text-sm shadow-lg">
          Exiting securely...
        </div>
      )}

      {/* Left Sidebar */}
      <aside className="w-60 shrink-0 min-h-screen bg-white border-r border-light-outline-variant flex flex-col justify-between p-4">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2 px-2 py-2">
            <span className="material-symbols-outlined text-light-secondary text-[22px]">menu_book</span>
            <span className="font-semibold text-base text-light-on-surface">Wellness Journal</span>
          </div>

          <nav className="flex flex-col gap-1">
            <a href="#" className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-light-surface-container-low text-light-primary font-semibold text-sm">
              <span className="material-symbols-outlined text-[20px]">inbox</span>
              <span>Inbox</span>
            </a>
            <a href="#" className="flex items-center gap-2 px-3 py-2.5 rounded-md text-light-on-surface-variant hover:bg-gray-100 font-semibold text-sm transition-colors">
              <span className="material-symbols-outlined text-[20px]">settings</span>
              <span>Settings</span>
            </a>
          </nav>
        </div>

        <button onClick={handleLogout} className="flex items-center gap-2 px-3 py-2.5 rounded-md text-light-on-surface-variant hover:bg-gray-100 font-semibold text-sm transition-colors">
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span>Logout</span>
        </button>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white border-b border-light-outline-variant px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-light-secondary">Authorized Provider Workspace</span>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-sm">
                {(authUser.name || 'Provider Staff').split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
              </div>
              <span className="text-sm font-medium text-light-on-surface">{authUser.name || 'Provider Staff'}</span>
            </div>

            <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[40px] px-3 rounded-md border border-light-outline hover:bg-gray-50 transition-colors">
              <span className="material-symbols-outlined text-[18px]">close</span>
              <span className="font-semibold text-sm">Quick Exit</span>
            </button>
          </div>
        </header>

        {/* Main Area */}
        <main className="flex-1 p-6 max-w-6xl w-full mx-auto flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-2xl font-bold text-light-on-surface">Incoming Cases</h1>

            <div className="flex items-center gap-2">
              <div className="relative">
                <span className="material-symbols-outlined text-light-outline text-[18px] absolute left-3 top-1/2 -translate-y-1/2">search</span>
                <input type="search" placeholder="Search case code..." className="pl-9 pr-3 py-2 rounded-md border border-light-outline-variant text-sm focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary" />
              </div>
              <select className="px-3 py-2 rounded-md border border-light-outline-variant text-sm focus:outline-none">
                <option>All Statuses</option>
                <option>Referred</option>
                <option>In Contact</option>
                <option>Closed</option>
              </select>
            </div>
          </div>

          {/* LOADED STATE */}
          {view === 'loaded' && (
            <div className="rounded-lg bg-white border border-light-outline-variant overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-gray-50">
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">Case Code</th>
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">Incident Type</th>
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">Region</th>
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">Date Received</th>
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {mappedCases.map((c) => (
                    <tr key={c.code} onClick={() => { sessionStorage.setItem('shukta_current_case_id', String(c.id)); window.location.href='/case-detail' }} className="hover:bg-gray-50 cursor-pointer transition-colors">
                      <td className="px-4 py-4 font-mono font-bold text-sm text-light-primary">{c.code}</td>
                      <td className="px-4 py-4 text-sm text-light-on-surface">{c.type}</td>
                      <td className="px-4 py-4 text-sm text-gray-500">{c.region}</td>
                      <td className="px-4 py-4 text-sm text-gray-500">{c.date}</td>
                      <td className="px-4 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          c.status === 'Referred' ? 'bg-blue-100 text-blue-800' : 
                          c.status === 'In Contact' ? 'bg-yellow-100 text-yellow-800' : 
                          'bg-gray-200 text-gray-800'
                        }`}>
                          {c.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* EMPTY STATE */}
          {view === 'empty' && (
            <div className="rounded-lg bg-white border border-light-outline-variant p-12 flex flex-col items-center justify-center text-center gap-3">
              <span className="material-symbols-outlined text-gray-400 text-[40px]">shield</span>
              <h2 className="font-bold text-lg text-light-on-surface">No cases assigned to your organization yet.</h2>
              <p className="text-sm text-gray-500">New survivor-consented referrals will appear here automatically.</p>
            </div>
          )}

          {/* LOADING STATE */}
          {view === 'loading' && (
            <div className="rounded-lg bg-white border border-light-outline-variant p-4 flex flex-col gap-4">
              <div className="h-8 rounded bg-gray-100 animate-pulse"></div>
              <div className="h-12 rounded bg-gray-100 animate-pulse"></div>
              <div className="h-12 rounded bg-gray-100 animate-pulse"></div>
              <div className="h-12 rounded bg-gray-100 animate-pulse"></div>
            </div>
          )}

        </main>
      </div>
    </div>
  )
}
