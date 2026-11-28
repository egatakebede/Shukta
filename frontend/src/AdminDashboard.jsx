import { useEffect, useState } from 'react'
import { apiFetch } from './api'

export default function AdminDashboard() {
  const [showExitToast, setShowExitToast] = useState(false)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [inviteRole, setInviteRole] = useState('provider_staff')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteOrganizationId, setInviteOrganizationId] = useState('')
  const [overview, setOverview] = useState({
    total_reports: 0,
    active_organizations: 0,
    pending_invites: 0,
    organizations: [],
  })
  const [error, setError] = useState(null)

  useEffect(() => {
    apiFetch('/admin/overview')
      .then(setOverview)
      .catch((requestError) => {
        setError(requestError.message)
        if (requestError.message.includes('Unauthenticated')) {
          window.location.href = '/provider-login'
        }
      })
  }, [])

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const handleInviteSubmit = async (e) => {
    e.preventDefault()
    setError(null)

    try {
      await apiFetch('/admin/invitations', {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail,
          role: inviteRole === 'admin' ? 'admin' : 'provider_staff',
          organization_id: inviteRole === 'provider_staff' && inviteOrganizationId
            ? Number(inviteOrganizationId)
            : null,
        }),
      })
      setInviteEmail('')
      setShowInviteModal(false)
      setOverview((current) => ({
        ...current,
        pending_invites: current.pending_invites + 1,
      }))
    } catch (requestError) {
      setError(requestError.message)
    }
  }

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
            <a href="/admin" className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-light-surface-container-low text-light-primary font-semibold text-sm">
              <span className="material-symbols-outlined text-[20px]">dashboard</span>
              <span>Overview</span>
            </a>
            <a href="#" className="flex items-center gap-2 px-3 py-2.5 rounded-md text-light-on-surface-variant hover:bg-gray-100 font-semibold text-sm">
              <span className="material-symbols-outlined text-[20px]">settings</span>
              <span>Settings</span>
            </a>
          </nav>
        </div>
        <button onClick={async () => { try { await apiFetch('/auth/logout', { method: 'POST', body: '{}' }) } finally { sessionStorage.clear(); window.location.href='/provider-login' } }} className="flex items-center gap-2 px-3 py-2.5 rounded-md text-light-on-surface-variant hover:bg-gray-100 font-semibold text-sm">
          <span className="material-symbols-outlined text-[20px]">logout</span>
          <span>Logout</span>
        </button>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white border-b border-light-outline-variant px-6 py-3 flex items-center justify-between">
          <span className="font-semibold text-sm text-light-secondary">Platform Administration</span>
          <div className="flex items-center gap-4">
            <button onClick={() => setShowInviteModal(true)} className="flex items-center gap-1 min-h-[40px] px-4 py-2 rounded-md bg-light-primary text-white font-semibold hover:bg-blue-700 transition-colors">
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span className="text-sm">Invite User</span>
            </button>
            <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[40px] px-3 rounded-md border border-light-outline hover:bg-gray-50 transition-colors">
              <span className="material-symbols-outlined text-[18px]">close</span>
              <span className="text-sm font-semibold">Quick Exit</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto flex flex-col gap-6">
          <h1 className="text-2xl font-bold text-light-on-surface">Admin Overview</h1>

          {/* Metrics Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <article className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-1 shadow-sm">
              <span className="text-sm font-semibold text-gray-500">Total Reports</span>
              <span className="text-4xl font-bold text-light-on-surface">{overview.total_reports}</span>
            </article>
            <article className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-1 shadow-sm">
              <span className="text-sm font-semibold text-gray-500">Active NGOs</span>
              <span className="text-4xl font-bold text-light-secondary">{overview.active_organizations}</span>
            </article>
            <article className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-1 shadow-sm">
              <span className="text-sm font-semibold text-gray-500">Pending Invites</span>
              <span className="text-4xl font-bold text-light-primary">{overview.pending_invites}</span>
            </article>
          </section>

          {/* NGO Management Table */}
          <section className="flex flex-col gap-2">
            <h2 className="text-lg font-bold text-light-on-surface">NGO Partner Management</h2>
            <div className="rounded-lg bg-white border border-light-outline-variant overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-gray-50">
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">NGO Name</th>
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">Region</th>
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">Capacity</th>
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500">Status</th>
                    <th className="px-4 py-3 font-semibold text-sm text-gray-500 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {overview.organizations.map((organization) => (
                    <tr key={organization.id}>
                      <td className="px-4 py-4 font-semibold text-light-on-surface">{organization.name}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">{organization.region || '—'}</td>
                      <td className="px-4 py-4 text-sm text-gray-600">—</td>
                      <td className="px-4 py-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${organization.status === 'approved' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                          {organization.status}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right">—</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </main>
      </div>

      {/* Invite User Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-xl p-6 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-light-on-surface">Invite Admin or Provider</h2>
              <button onClick={() => setShowInviteModal(false)} className="w-9 h-9 rounded-md hover:bg-gray-100 flex items-center justify-center text-gray-500">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-light-on-surface">Email Address</label>
                <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="staff@ewla.org" className="w-full px-3 py-2.5 rounded-md border border-light-outline-variant text-sm focus:outline-none focus:border-light-primary" />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-light-on-surface">Role</label>
                <select 
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-light-outline-variant text-sm focus:outline-none"
                >
                  <option value="provider_staff">Provider Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              {inviteRole === 'provider_staff' && (
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-semibold text-light-on-surface">Organization</label>
                  <select value={inviteOrganizationId} onChange={(e) => setInviteOrganizationId(e.target.value)} className="w-full px-3 py-2.5 rounded-md border border-light-outline-variant text-sm focus:outline-none">
                    <option value="">Select organization</option>
                    {overview.organizations.map((organization) => (
                      <option key={organization.id} value={organization.id}>{organization.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {error && (
                <div className="rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{error}</div>
              )}
              <button type="submit" className="w-full py-2.5 mt-2 rounded-md bg-light-primary text-white font-semibold hover:bg-blue-700 transition-colors">
                Create Invitation
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
