import { useCallback, useEffect, useState } from 'react'
import { apiFetch } from './api'

const emptyOverview = {
  total_reports: 0,
  active_organizations: 0,
  pending_invites: 0,
  organizations: [],
}

const sections = [
  ['overview', 'Overview'],
  ['organizations', 'NGO partners'],
  ['staff', 'Provider staff'],
  ['referrals', 'Anonymized referrals'],
]

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—'
}

export default function AdminDashboard() {
  const [user, setUser] = useState(null)
  const [section, setSection] = useState('overview')
  const [overview, setOverview] = useState(emptyOverview)
  const [staff, setStaff] = useState([])
  const [referrals, setReferrals] = useState([])
  const [auditLogs, setAuditLogs] = useState([])
  const [retentionDays, setRetentionDays] = useState(90)
  const [emailSettings, setEmailSettings] = useState({
    mail_transport: 'resend',
    mail_from_email: '',
    resend_configured: false,
    smtp_configured: false,
    smtp_host: '',
    smtp_port: 587,
    smtp_scheme: '',
  })
  const [resendApiKey, setResendApiKey] = useState('')
  const [smtpUsername, setSmtpUsername] = useState('')
  const [smtpPassword, setSmtpPassword] = useState('')
  const [translationsText, setTranslationsText] = useState('{}')
  const [inviteRole, setInviteRole] = useState('provider_staff')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteOrganizationId, setInviteOrganizationId] = useState('')
  const [showInviteModal, setShowInviteModal] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const refresh = useCallback(async () => {
    const [nextOverview, nextStaff, nextReferrals] = await Promise.all([
      apiFetch('/admin/overview'),
      apiFetch('/admin/staff'),
      apiFetch('/admin/referrals'),
    ])
    setOverview(nextOverview)
    setStaff(nextStaff)
    setReferrals(nextReferrals)
  }, [])

  useEffect(() => {
    let active = true

    const load = async () => {
      try {
        const [currentUser] = await Promise.all([
          apiFetch('/auth/me'),
          refresh(),
        ])
        if (!active) return
        setUser(currentUser)

        if (currentUser.role === 'super_admin') {
          const [logs, settings] = await Promise.all([
            apiFetch('/admin/audit-logs'),
            apiFetch('/admin/settings'),
          ])
          if (!active) return
          setAuditLogs(logs)
          setRetentionDays(settings.retention_days)
          setEmailSettings(settings)
          setTranslationsText(JSON.stringify(settings.translations, null, 2))
        }
      } catch (requestError) {
        if (active) {
          setError(requestError.message)
          window.location.href = '/provider-login'
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    load()
    return () => { active = false }
  }, [refresh])

  const isSuperAdmin = user?.role === 'super_admin'
  const navigation = isSuperAdmin
    ? [...sections, ['audit', 'Security audit'], ['settings', 'Platform settings']]
    : sections

  const handleQuickExit = () => {
    window.location.replace('https://www.google.com')
  }

  const handleInviteSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setSaving(true)

    try {
      const result = await apiFetch('/admin/invitations', {
        method: 'POST',
        body: JSON.stringify({
          email: inviteEmail,
          role: inviteRole,
          organization_id: inviteRole === 'provider_staff' ? Number(inviteOrganizationId) : null,
        }),
      })
      setInviteEmail('')
      setInviteOrganizationId('')
      setShowInviteModal(false)
      setNotice(result.message)
      await refresh()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSaving(false)
    }
  }

  const updateOrganization = async (organization, status) => {
    setError('')
    setNotice('')
    try {
      await apiFetch(`/admin/organizations/${organization.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setNotice(`${organization.name} ${status}.`)
      await refresh()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const revokeUser = async (member) => {
    if (!window.confirm(`Revoke access for ${member.email}?`)) return

    setError('')
    setNotice('')
    try {
      await apiFetch(`/admin/users/${member.id}/revoke`, { method: 'POST', body: '{}' })
      setNotice(`Access revoked for ${member.email}.`)
      await refresh()
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const saveRetention = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      const result = await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ retention_days: Number(retentionDays) }),
      })
      setRetentionDays(result.retention_days)
      setNotice('Closed-case retention policy saved.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const saveEmailSettings = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    const payload = {
      mail_transport: emailSettings.mail_transport,
      mail_from_email: emailSettings.mail_from_email,
    }

    if (resendApiKey.trim()) payload.resend_api_key = resendApiKey.trim()
    if (emailSettings.smtp_host.trim()) payload.smtp_host = emailSettings.smtp_host.trim()
    if (emailSettings.smtp_port) payload.smtp_port = Number(emailSettings.smtp_port)
    if (emailSettings.smtp_scheme) payload.smtp_scheme = emailSettings.smtp_scheme
    if (smtpUsername.trim()) payload.smtp_username = smtpUsername.trim()
    if (smtpPassword) payload.smtp_password = smtpPassword

    try {
      const saved = await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(payload),
      })
      setEmailSettings(saved)
      setResendApiKey('')
      setSmtpUsername('')
      setSmtpPassword('')
      setNotice('Email delivery settings saved. Credentials are write-only.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const saveTranslations = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    let translations
    try {
      translations = JSON.parse(translationsText)
    } catch {
      setError('Language dictionaries must be valid JSON.')
      return
    }

    try {
      const saved = await apiFetch('/admin/settings', {
        method: 'PUT',
        body: JSON.stringify({ translations }),
      })
      setTranslationsText(JSON.stringify(saved.translations, null, 2))
      setNotice('Global language dictionaries saved. Changes load on the next page visit.')
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const forceLogout = async () => {
    if (!window.confirm('Immediately revoke every active user session?')) return

    setError('')
    try {
      await apiFetch('/admin/force-logout', { method: 'POST', body: '{}' })
      sessionStorage.clear()
      window.location.href = '/provider-login'
    } catch (requestError) {
      setError(requestError.message)
    }
  }

  const logout = async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST', body: '{}' })
    } catch (requestError) {
      setError(requestError.message)
      return
    }
    sessionStorage.clear()
    window.location.href = '/provider-login'
  }

  const title = navigation.find(([key]) => key === section)?.[1] || 'Overview'

  if (loading) {
    return <main className="min-h-screen flex items-center justify-center bg-light-surface">Loading administration…</main>
  }

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface lg:flex">
      <aside className="w-full border-b border-light-outline-variant bg-white p-4 lg:min-h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div className="mb-6 px-2 py-2">
          <div className="font-bold">Shukta</div>
          <div className="text-sm text-light-on-surface-variant">
            {isSuperAdmin ? 'Super Admin' : 'Admin'} · {user?.email}
          </div>
        </div>
        <nav className="flex flex-wrap gap-2 lg:flex-col" aria-label="Administration">
          {navigation.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSection(key)}
              className={`rounded-md px-3 py-2 text-left text-sm font-semibold ${section === key ? 'bg-light-primary text-white' : 'hover:bg-gray-100'}`}
            >
              {label}
            </button>
          ))}
          <button type="button" onClick={logout} className="rounded-md px-3 py-2 text-left text-sm font-semibold hover:bg-gray-100">
            Log out
          </button>
        </nav>
      </aside>

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-5 md:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-light-secondary">Platform Administration</p>
            <h1 className="text-2xl font-bold">{title}</h1>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setShowInviteModal(true)} className="min-h-10 rounded-md bg-light-primary px-4 py-2 text-sm font-semibold text-white">
              Invite user
            </button>
            <button type="button" onClick={handleQuickExit} className="min-h-10 rounded-md border border-light-outline px-4 py-2 text-sm font-semibold">
              Quick exit
            </button>
          </div>
        </header>

        {error && <div role="alert" className="rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{error}</div>}
        {notice && <div role="status" className="rounded-md bg-green-100 p-3 text-sm text-green-900">{notice}</div>}

        {section === 'overview' && (
          <>
            <section className="grid gap-4 sm:grid-cols-3">
              {[
                ['Total reports submitted', overview.total_reports],
                ['Active NGOs', overview.active_organizations],
                ['Pending invitations', overview.pending_invites],
              ].map(([label, value]) => (
                <article key={label} className="rounded-lg border border-light-outline-variant bg-white p-5 shadow-sm">
                  <p className="text-sm font-semibold text-gray-500">{label}</p>
                  <p className="mt-1 text-4xl font-bold">{value}</p>
                </article>
              ))}
            </section>
            <section className="rounded-lg border border-light-outline-variant bg-white p-5">
              <h2 className="mb-2 text-lg font-bold">Privacy boundary</h2>
              <p className="text-sm text-light-on-surface-variant">
                Admin views contain operational counts and referral status only. Survivor descriptions, contact details, identities, and evidence are not available in this dashboard.
              </p>
            </section>
          </>
        )}

        {section === 'organizations' && (
          <section className="overflow-x-auto rounded-lg border border-light-outline-variant bg-white">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">NGO partner</th>
                  <th className="p-3">Region</th>
                  <th className="p-3">Capacity (Available / Limited / Full)</th>
                  <th className="p-3">Referred cases</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {overview.organizations.map((organization) => (
                  <tr key={organization.id}>
                    <td className="p-3 font-semibold">{organization.name}</td>
                    <td className="p-3">{organization.region || '—'}</td>
                    <td className="p-3">
                      {organization.capacity.available} / {organization.capacity.limited} / {organization.capacity.full}
                    </td>
                    <td className="p-3">{organization.referred_cases}</td>
                    <td className="p-3 capitalize">{organization.status}</td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        {organization.status !== 'approved' && (
                          <button type="button" onClick={() => updateOrganization(organization, 'approved')} className="font-semibold text-green-700">
                            Approve
                          </button>
                        )}
                        {organization.status === 'pending' && (
                          <button type="button" onClick={() => updateOrganization(organization, 'rejected')} className="font-semibold text-gray-700">
                            Reject
                          </button>
                        )}
                        {organization.status !== 'suspended' && (
                          <button type="button" onClick={() => updateOrganization(organization, 'suspended')} className="font-semibold text-red-700">
                            Suspend
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {section === 'staff' && (
          <section className="overflow-x-auto rounded-lg border border-light-outline-variant bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Role</th>
                  <th className="p-3">Organization</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Last login</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {staff.map((member) => (
                  <tr key={member.id}>
                    <td className="p-3 font-semibold">{member.name}</td>
                    <td className="p-3">{member.email}</td>
                    <td className="p-3">{member.role.replace('_', ' ')}</td>
                    <td className="p-3">{member.organization || '—'}</td>
                    <td className="p-3">{member.is_active ? 'Active' : 'Revoked'}</td>
                    <td className="p-3">{formatDate(member.last_login_at)}</td>
                    <td className="p-3">
                      {member.is_active && member.role !== 'super_admin' && (
                        <button type="button" onClick={() => revokeUser(member)} className="font-semibold text-red-700">
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {section === 'referrals' && (
          <section>
            <p className="mb-3 text-sm text-light-on-surface-variant">
              These records intentionally omit case codes, descriptions, identities, contact information, and evidence.
            </p>
            <div className="overflow-x-auto rounded-lg border border-light-outline-variant bg-white">
              <table className="w-full min-w-[560px] text-left text-sm">
                <thead className="bg-gray-50 text-gray-600">
                  <tr>
                    <th className="p-3">Anonymous reference</th>
                    <th className="p-3">Referred NGO</th>
                    <th className="p-3">Time</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {referrals.map((referral) => (
                    <tr key={referral.reference}>
                      <td className="p-3 font-semibold">{referral.reference}</td>
                      <td className="p-3">{referral.organization || '—'}</td>
                      <td className="p-3">{formatDate(referral.referred_at)}</td>
                      <td className="p-3 capitalize">{referral.status || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {section === 'audit' && isSuperAdmin && (
          <section className="overflow-x-auto rounded-lg border border-light-outline-variant bg-white">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="p-3">Time</th>
                  <th className="p-3">Actor email</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Case code</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {auditLogs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="p-3">{formatDate(entry.created_at)}</td>
                    <td className="p-3">{entry.actor_email || 'System'}</td>
                    <td className="p-3">{entry.action.replaceAll('_', ' ')}</td>
                    <td className="p-3">{entry.case_code || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}

        {section === 'settings' && isSuperAdmin && (
          <div className="flex max-w-3xl flex-col gap-5">
            <section className="rounded-lg border border-light-outline-variant bg-white p-5">
              <h2 className="text-lg font-bold">Closed-case retention</h2>
              <p className="mb-4 mt-1 text-sm text-light-on-surface-variant">
                Closed reports and stored evidence are permanently deleted after this period. The daily cleanup job performs the deletion.
              </p>
              <form onSubmit={saveRetention} className="flex flex-wrap items-end gap-3">
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  Retain closed cases for (days)
                  <input type="number" min="1" max="3650" required value={retentionDays} onChange={(event) => setRetentionDays(event.target.value)} className="min-h-10 rounded-md border border-light-outline-variant px-3" />
                </label>
                <button type="submit" className="min-h-10 rounded-md bg-light-primary px-4 py-2 font-semibold text-white">Save policy</button>
              </form>
            </section>

            <section className="rounded-lg border border-light-outline-variant bg-white p-5">
              <h2 className="text-lg font-bold">Email delivery</h2>
              <p className="mb-4 mt-1 text-sm text-light-on-surface-variant">
                API keys and passwords are encrypted at rest and never returned to the dashboard. Leave credential fields blank to keep the current values.
              </p>
              <p className="mb-4 text-sm">
                Resend: {emailSettings.resend_configured ? 'configured' : 'not configured'} · SMTP: {emailSettings.smtp_configured ? 'configured' : 'not configured'}
              </p>
              <form onSubmit={saveEmailSettings} className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  Delivery transport
                  <select value={emailSettings.mail_transport} onChange={(event) => setEmailSettings((current) => ({ ...current, mail_transport: event.target.value }))} className="min-h-10 rounded-md border border-light-outline-variant px-3">
                    <option value="resend">Resend</option>
                    <option value="smtp">SMTP</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  Sender email
                  <input type="email" required value={emailSettings.mail_from_email || ''} onChange={(event) => setEmailSettings((current) => ({ ...current, mail_from_email: event.target.value }))} className="min-h-10 rounded-md border border-light-outline-variant px-3" />
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
                  New Resend API key (optional)
                  <input type="password" autoComplete="new-password" value={resendApiKey} onChange={(event) => setResendApiKey(event.target.value)} className="min-h-10 rounded-md border border-light-outline-variant px-3" />
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  SMTP host
                  <input value={emailSettings.smtp_host || ''} onChange={(event) => setEmailSettings((current) => ({ ...current, smtp_host: event.target.value }))} className="min-h-10 rounded-md border border-light-outline-variant px-3" />
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  SMTP port
                  <input type="number" min="1" max="65535" value={emailSettings.smtp_port || ''} onChange={(event) => setEmailSettings((current) => ({ ...current, smtp_port: event.target.value }))} className="min-h-10 rounded-md border border-light-outline-variant px-3" />
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  SMTP security
                  <select value={emailSettings.smtp_scheme || ''} onChange={(event) => setEmailSettings((current) => ({ ...current, smtp_scheme: event.target.value }))} className="min-h-10 rounded-md border border-light-outline-variant px-3">
                    <option value="">Default</option>
                    <option value="smtp">STARTTLS / SMTP</option>
                    <option value="smtps">SMTPS</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold">
                  SMTP username (optional)
                  <input autoComplete="off" value={smtpUsername} onChange={(event) => setSmtpUsername(event.target.value)} className="min-h-10 rounded-md border border-light-outline-variant px-3" />
                </label>
                <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
                  New SMTP password (optional)
                  <input type="password" autoComplete="new-password" value={smtpPassword} onChange={(event) => setSmtpPassword(event.target.value)} className="min-h-10 rounded-md border border-light-outline-variant px-3" />
                </label>
                <button type="submit" className="min-h-10 justify-self-start rounded-md bg-light-primary px-4 py-2 font-semibold text-white sm:col-span-2">Save email settings</button>
              </form>
            </section>

            <section className="rounded-lg border border-light-outline-variant bg-white p-5">
              <h2 className="text-lg font-bold">Global language dictionaries</h2>
              <p className="mb-3 mt-1 text-sm text-light-on-surface-variant">
                Enter translation overrides as JSON, grouped under EN, AM, and OM. Only keys already used by the app are applied.
              </p>
              <form onSubmit={saveTranslations} className="flex flex-col gap-3">
                <textarea value={translationsText} onChange={(event) => setTranslationsText(event.target.value)} rows="12" spellCheck="false" className="w-full rounded-md border border-light-outline-variant p-3 font-mono text-sm" />
                <button type="submit" className="min-h-10 self-start rounded-md bg-light-primary px-4 py-2 font-semibold text-white">Save dictionaries</button>
              </form>
            </section>

            <section className="rounded-lg border border-red-200 bg-white p-5">
              <h2 className="font-bold text-red-800">Emergency action</h2>
              <p className="my-2 text-sm text-light-on-surface-variant">Revoke all active platform access tokens and web sessions.</p>
              <button type="button" onClick={forceLogout} className="rounded-md bg-red-700 px-4 py-2 font-semibold text-white">
                Force logout all users
              </button>
            </section>
          </div>
        )}
      </main>

      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleInviteSubmit} className="flex w-full max-w-md flex-col gap-4 rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Invite platform user</h2>
              <button type="button" onClick={() => setShowInviteModal(false)} aria-label="Close invite dialog" className="rounded px-2 py-1 hover:bg-gray-100">×</button>
            </div>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Email address
              <input type="email" required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} className="min-h-10 rounded-md border border-light-outline-variant px-3" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              Role
              <select value={inviteRole} onChange={(event) => setInviteRole(event.target.value)} className="min-h-10 rounded-md border border-light-outline-variant px-3">
                <option value="provider_staff">NGO provider staff</option>
                {isSuperAdmin && <option value="admin">Admin</option>}
              </select>
            </label>
            {inviteRole === 'provider_staff' && (
              <label className="flex flex-col gap-1 text-sm font-semibold">
                Approved organization
                <select required value={inviteOrganizationId} onChange={(event) => setInviteOrganizationId(event.target.value)} className="min-h-10 rounded-md border border-light-outline-variant px-3">
                  <option value="">Select organization</option>
                  {overview.organizations.filter((organization) => organization.status === 'approved').map((organization) => (
                    <option key={organization.id} value={organization.id}>{organization.name}</option>
                  ))}
                </select>
              </label>
            )}
            {error && <div role="alert" className="rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{error}</div>}
            <button type="submit" disabled={saving} className="min-h-10 rounded-md bg-light-primary px-4 py-2 font-semibold text-white disabled:opacity-60">
              {saving ? 'Sending invitation…' : 'Send invitation email'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
