import { useState } from 'react'

export default function AuditLogs() {
  const [showExitToast, setShowExitToast] = useState(false)

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const logs = [
    { time: '2026-11-28 14:32:00', actor: 'hanna.bekele@ewla-sidama.org', action: 'REVEALED_PHONE', target: 'SHK-4821-93', type: 'warn' },
    { time: '2026-11-28 11:15:42', actor: 'superadmin@shukta.org', action: 'APPROVED_NGO', target: 'EWLA Sidama', type: 'success' },
    { time: '2026-11-27 17:04:19', actor: 'superadmin@shukta.org', action: 'INVITED_PROVIDER', target: 'dawit@addislegalaid.org', type: 'info' },
  ]

  return (
    <div className="min-h-screen w-full flex bg-light-surface text-light-on-surface relative font-sans">
      
      {showExitToast && (
        <div className="fixed top-16 right-6 z-50 px-4 py-2 rounded-full bg-light-inverse-surface text-white font-semibold text-sm shadow-lg">
          Exiting securely...
        </div>
      )}

      {/* Admin Sidebar */}
      <aside className="w-60 shrink-0 min-h-screen bg-white border-r border-light-outline-variant flex flex-col justify-between p-4 hidden lg:flex">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2 px-2 py-2">
            <span className="material-symbols-outlined text-light-secondary text-[22px]">menu_book</span>
            <span className="font-semibold text-base text-light-on-surface">Wellness Journal</span>
          </div>
          <nav className="flex flex-col gap-1">
            <a href="/admin" className="flex items-center gap-2 px-3 py-2.5 rounded-md text-light-on-surface-variant hover:bg-gray-100 font-semibold text-sm">
              <span className="material-symbols-outlined text-[20px]">dashboard</span>
              <span>Overview</span>
            </a>
            <a href="/audit" className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-light-surface-container-low text-light-primary font-semibold text-sm">
              <span className="material-symbols-outlined text-[20px]">history</span>
              <span>Audit Logs</span>
            </a>
            <a href="#" className="flex items-center gap-2 px-3 py-2.5 rounded-md text-light-on-surface-variant hover:bg-gray-100 font-semibold text-sm">
              <span className="material-symbols-outlined text-[20px]">settings</span>
              <span>Settings</span>
            </a>
          </nav>
        </div>
        <button onClick={() => window.location.href='/provider-login'} className="flex items-center gap-2 px-3 py-2.5 rounded-md text-light-on-surface-variant hover:bg-gray-100 font-semibold text-sm">
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span>Logout</span>
        </button>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-light-outline-variant px-6 py-3 flex items-center justify-between">
          <span className="font-semibold text-sm text-light-secondary">Super Admin Security Audit</span>
          <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[40px] px-3 rounded-md border border-light-outline hover:bg-gray-50 transition-colors">
            <span className="material-symbols-outlined text-[18px]">close</span>
            <span className="text-sm font-semibold">Quick Exit</span>
          </button>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold text-light-on-surface">Super Admin Audit Logs</h1>
            <p className="text-sm text-light-on-surface-variant">Immutable record of sensitive survivor data access and organization approvals.</p>
          </div>

          <div className="rounded-lg bg-white border border-light-outline-variant overflow-hidden shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant bg-gray-50">
                  <th className="px-4 py-3 font-semibold text-sm text-gray-500">Timestamp</th>
                  <th className="px-4 py-3 font-semibold text-sm text-gray-500">Actor</th>
                  <th className="px-4 py-3 font-semibold text-sm text-gray-500">Action</th>
                  <th className="px-4 py-3 font-semibold text-sm text-gray-500">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {logs.map((log, idx) => (
                  <tr key={idx}>
                    <td className="px-4 py-3 font-mono text-xs text-gray-500">{log.time}</td>
                    <td className="px-4 py-3 text-sm text-light-on-surface">{log.actor}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded font-mono text-xs font-semibold ${
                        log.type === 'warn' ? 'bg-yellow-100 text-yellow-800' : 
                        log.type === 'success' ? 'bg-green-100 text-green-800' : 
                        'bg-blue-100 text-blue-800'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-light-primary">{log.target}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </main>
      </div>
    </div>
  )
}
