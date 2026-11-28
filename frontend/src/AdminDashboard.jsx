import { useState } from 'react'

export default function AdminDashboard() {
  const [showExitToast, setShowExitToast] = useState(false)
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [inviteRole, setInviteRole] = useState('provider')

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const handleInviteSubmit = (e) => {
    e.preventDefault()
    alert('Invite sent securely via Supabase and Resend!')
    setShowInviteModal(false)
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
              <span className="text-4xl font-bold text-light-on-surface">124</span>
            </article>
            <article className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-1 shadow-sm">
              <span className="text-sm font-semibold text-gray-500">Active NGOs</span>
              <span className="text-4xl font-bold text-light-secondary">12</span>
            </article>
            <article className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-1 shadow-sm">
              <span className="text-sm font-semibold text-gray-500">Pending Invites</span>
              <span className="text-4xl font-bold text-light-primary">3</span>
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
                  <tr>
                    <td className="px-4 py-4 font-semibold text-light-on-surface">EWLA Sidama</td>
                    <td className="px-4 py-4 text-sm text-gray-600">Sidama</td>
                    <td className="px-4 py-4 text-sm text-gray-600">Available (8 slots)</td>
                    <td className="px-4 py-4">
                      <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 text-xs font-semibold">Approved</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button className="px-3 py-1.5 rounded-md border border-red-200 text-red-600 hover:bg-red-50 text-xs font-semibold transition-colors">
                        Suspend
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-4 font-semibold text-light-on-surface">Oromia Women's Legal Aid</td>
                    <td className="px-4 py-4 text-sm text-gray-600">Oromia</td>
                    <td className="px-4 py-4 text-sm text-gray-600">Available (5 slots)</td>
                    <td className="px-4 py-4">
                      <span className="px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-800 text-xs font-semibold">Pending</span>
                    </td>
                    <td className="px-4 py-4 text-right">
                      <button className="px-3 py-1.5 rounded-md bg-teal-600 text-white hover:bg-teal-700 text-xs font-semibold transition-colors">
                        Approve
                      </button>
                    </td>
                  </tr>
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
                <input type="email" required placeholder="staff@ewla.org" className="w-full px-3 py-2.5 rounded-md border border-light-outline-variant text-sm focus:outline-none focus:border-light-primary" />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-sm font-semibold text-light-on-surface">Role</label>
                <select 
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-md border border-light-outline-variant text-sm focus:outline-none"
                >
                  <option value="provider">Provider Staff</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              {inviteRole === 'provider' && (
                <div className="flex flex-col gap-1">
                  <label className="text-sm font-semibold text-light-on-surface">Organization</label>
                  <select className="w-full px-3 py-2.5 rounded-md border border-light-outline-variant text-sm focus:outline-none">
                    <option>EWLA Sidama</option>
                    <option>Addis Legal Aid</option>
                    <option>AWSAD Safe House</option>
                  </select>
                </div>
              )}

              <button type="submit" className="w-full py-2.5 mt-2 rounded-md bg-light-primary text-white font-semibold hover:bg-blue-700 transition-colors">
                Send Secure Invite via Email
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
