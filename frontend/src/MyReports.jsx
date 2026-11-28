import { useEffect, useState } from 'react'
import { apiFetch } from './api'

export default function MyReports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    apiFetch('/my-reports')
      .then((data) => setReports(data))
      .catch((requestError) => {
        setError(requestError.message)
        if (!sessionStorage.getItem('shukta_auth_token')) {
          window.location.href = '/reporter-auth'
        }
      })
      .finally(() => setLoading(false))
  }, [])

  const handleLogout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST', body: '{}' })
    } catch {
      // Local logout still removes access to the dashboard.
    }

    sessionStorage.removeItem('shukta_auth_token')
    sessionStorage.removeItem('shukta_auth_user')
    window.location.href = '/'
  }

  return (
    <main className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-light-surface text-light-on-surface p-6">
      <header className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-light-secondary text-[24px]">menu_book</span>
          <span className="font-semibold text-base">My Dashboard</span>
        </div>
        <button type="button" onClick={handleLogout} className="text-sm text-light-primary font-semibold">Log Out</button>
      </header>

      <section className="flex-1">
        <h1 className="text-2xl font-bold mb-2">Your Reports</h1>
        <p className="text-sm text-light-on-surface-variant mb-6">Reports linked to your account appear here.</p>

        {loading && <div className="py-10 text-center text-light-on-surface-variant">Loading your reports...</div>}
        {error && <div className="mb-4 rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{error}</div>}

        {!loading && reports.length === 0 && (
          <div className="rounded-lg border border-light-outline-variant bg-white p-6 text-center text-sm text-light-on-surface-variant">
            You have no linked reports yet.
          </div>
        )}

        <div className="flex flex-col gap-4">
          {reports.map((report) => (
            <article key={report.id} className="rounded-lg border border-light-outline-variant bg-white p-4 flex flex-col gap-2 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-light-primary">{report.case_code}</span>
                <span className="px-2 py-1 rounded text-xs font-bold bg-light-surface-container text-light-on-surface">{report.status}</span>
              </div>
              <div className="text-sm text-light-on-surface-variant">{report.type} • {report.region || 'Sidama'} • {report.date || 'Date unavailable'}</div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
