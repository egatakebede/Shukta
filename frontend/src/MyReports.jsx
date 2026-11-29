import { useEffect, useState } from 'react'
import { apiFetch, API_URL } from './api'

export default function MyReports() {
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [uploading, setUploading] = useState(false)

  const loadReports = () => {
    apiFetch('/my-reports')
      .then(setReports)
      .catch((requestError) => {
        setError(requestError.message)
        if (!sessionStorage.getItem('shukta_auth_token')) window.location.href = '/reporter-auth'
      })
      .finally(() => setLoading(false))
  }

  useEffect(loadReports, [])

  const openReport = async (reportId) => {
    setActionError(null)
    try {
      setSelected(await apiFetch(`/my-reports/${reportId}`))
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }

  const withdrawConsent = async (consentId) => {
    try {
      await apiFetch(`/my-reports/${selected.id}/consent/withdraw`, {
        method: 'POST',
        body: JSON.stringify({ consent_id: consentId }),
      })
      await openReport(selected.id)
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }

  const updateContact = async (event) => {
    const method = event.target.elements.contactMethod?.value || selected.contact_method
    const phone = event.target.elements.phone?.value || ''
    const safeTime = event.target.elements.safeTime?.value || 'none'

    try {
      await apiFetch(`/my-reports/${selected.id}/contact`, {
        method: 'PATCH',
        body: JSON.stringify({
          contact_method: method,
          contact_phone: phone,
          safe_time: safeTime,
        }),
      })
      await openReport(selected.id)
    } catch (requestError) {
      setActionError(requestError.message)
    }
  }

  const uploadEvidence = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    setUploading(true)
    setActionError(null)
    const form = new FormData()
    form.append('type', file.type.startsWith('audio/') ? 'voice' : file.type.startsWith('video/') || file.type === 'application/pdf' ? 'screenshot' : 'photo')
    form.append('file', file)

    try {
      const token = sessionStorage.getItem('shukta_auth_token')
      const response = await fetch(`${API_URL}/my-reports/${selected.id}/evidence`, {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}`, Accept: 'application/json' } : { Accept: 'application/json' },
        body: form,
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) throw new Error(payload?.message || 'Evidence could not be uploaded.')
      await openReport(selected.id)
    } catch (requestError) {
      setActionError(requestError.message)
    } finally {
      setUploading(false)
      event.target.value = ''
    }
  }

  const handleLogout = async () => {
    try { await apiFetch('/auth/logout', { method: 'POST', body: '{}' }) } catch {}
    sessionStorage.clear()
    window.location.href = '/'
  }

  return (
    <main className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-light-surface text-light-on-surface p-4">
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <img src="/logo.png" alt="" className="h-9 w-9 rounded-full object-cover" />
          <span className="font-semibold">My Dashboard</span>
        </div>
        <button type="button" onClick={handleLogout} className="text-sm text-light-primary font-semibold">Log Out</button>
      </header>

      <a href="/form" className="mb-5 min-h-[48px] rounded-md bg-light-primary text-white font-semibold flex items-center justify-center">+ New Report</a>

      <section className="flex-1">
        <h1 className="text-2xl font-bold mb-2">Your Reports</h1>
        <p className="text-sm text-light-on-surface-variant mb-6">View status, add evidence, update contact preferences, or revoke organization access.</p>

        {loading && <div className="py-10 text-center text-light-on-surface-variant">Loading your reports...</div>}
        {error && <div className="mb-4 rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{error}</div>}

        {!loading && reports.length === 0 && (
          <div className="rounded-lg border border-light-outline-variant bg-white p-6 text-center text-sm text-light-on-surface-variant">
            You have no linked reports yet.
          </div>
        )}

        <div className="flex flex-col gap-3">
          {reports.map((report) => (
            <button key={report.id} type="button" onClick={() => openReport(report.id)} className="text-left rounded-lg border border-light-outline-variant bg-white p-4 flex flex-col gap-2 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-bold text-light-primary">{report.case_code}</span>
                <span className="px-2 py-1 rounded text-xs font-bold bg-light-surface-container text-light-on-surface">{report.status}</span>
              </div>
              <div className="text-sm text-light-on-surface-variant">{report.type} • {report.region || 'Location not provided'} • {report.date || 'Date unavailable'}</div>
              <span className="text-sm font-semibold text-light-primary">View and manage →</span>
            </button>
          ))}
        </div>
      </section>

      {selected && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-end justify-center">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-t-2xl bg-white p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="font-mono font-bold text-light-primary">{selected.case_code}</h2>
              <button type="button" onClick={() => setSelected(null)} className="w-10 h-10 rounded-md border border-light-outline-variant">✕</button>
            </div>

            {actionError && <div role="alert" className="rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{actionError}</div>}

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><span className="text-light-on-surface-variant">Status</span><p className="font-semibold">{selected.status}</p></div>
              <div><span className="text-light-on-surface-variant">Type</span><p className="font-semibold">{selected.type}</p></div>
              <div className="col-span-2"><span className="text-light-on-surface-variant">Location</span><p className="font-semibold">{[selected.region, selected.zone, selected.woreda].filter(Boolean).join(' • ') || 'Not provided'}</p></div>
              {selected.description && <div className="col-span-2"><span className="text-light-on-surface-variant">Description</span><p className="whitespace-pre-wrap">{selected.description}</p></div>}
            </div>

            <section className="flex flex-col gap-2 border-t pt-4">
              <h3 className="font-semibold">Contact preferences</h3>
              <form onSubmit={(event) => { event.preventDefault(); updateContact(event) }} className="flex flex-col gap-2">
                <select name="contactMethod" defaultValue={selected.contact_method || 'platform'} className="min-h-[48px] rounded-md border border-light-outline-variant px-3">
                  <option value="platform">App only</option>
                  <option value="call">Phone call</option>
                  <option value="sms">SMS</option>
                  <option value="none">Do not contact me</option>
                </select>
                <select name="safeTime" defaultValue={selected.safe_time || 'none'} className="min-h-[48px] rounded-md border border-light-outline-variant px-3">
                  <option value="none">No contact</option>
                  <option value="morning">Morning</option>
                  <option value="afternoon">Afternoon</option>
                  <option value="evening">Evening</option>
                  <option value="any">Any time</option>
                </select>
                <input name="phone" defaultValue={selected.contact_phone || ''} type="tel" placeholder="Phone number" className="min-h-[48px] rounded-md border border-light-outline-variant px-3" />
                <button type="submit" className="min-h-[48px] rounded-md border border-light-primary text-light-primary font-semibold">Save preferences</button>
              </form>
            </section>

            <section className="flex flex-col gap-2 border-t pt-4">
              <h3 className="font-semibold">Evidence</h3>
              {selected.evidence?.length ? (
                <ul className="text-sm list-disc pl-5">{selected.evidence.map((file) => <li key={file.id}>{file.filename || file.type}</li>)}</ul>
              ) : <p className="text-sm text-light-on-surface-variant">No evidence uploaded.</p>}
              <label className="min-h-[48px] rounded-md border border-light-outline-variant flex items-center justify-center font-semibold cursor-pointer">
                {uploading ? 'Uploading...' : '+ Add Evidence'}
                <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,application/pdf,audio/*" className="sr-only" onChange={uploadEvidence} disabled={uploading} />
              </label>
            </section>

            {selected.consents?.some((consent) => !consent.withdrawn_at) && (
              <section className="flex flex-col gap-2 border-t pt-4">
                <h3 className="font-semibold">Shared with organizations</h3>
                {selected.consents.filter((consent) => !consent.withdrawn_at).map((consent) => (
                  <div key={consent.id} className="flex items-center justify-between gap-2 rounded-md bg-light-surface-container-low p-3">
                    <span className="text-sm font-semibold">{consent.organization || 'Organization'}</span>
                    <button type="button" onClick={() => withdrawConsent(consent.id)} className="text-sm text-red-700 font-semibold">Withdraw consent</button>
                  </div>
                ))}
              </section>
            )}
          </div>
        </div>
      )}
    </main>
  )
}
