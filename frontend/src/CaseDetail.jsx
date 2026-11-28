import { useEffect, useState } from 'react'
import { API_URL, apiFetch } from './api'

export default function CaseDetail() {
  const [showExitToast, setShowExitToast] = useState(false)
  const [showRevealModal, setShowRevealModal] = useState(false)
  const [isPhoneRevealed, setIsPhoneRevealed] = useState(false)
  const [caseData, setCaseData] = useState(null)
  const [status, setStatus] = useState('submitted')
  const [error, setError] = useState(null)
  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('shukta_auth_user') || '{}')
    } catch {
      return {}
    }
  })

  useEffect(() => {
    const reportId = sessionStorage.getItem('shukta_current_case_id')
    if (!reportId) {
      window.location.href = '/provider'
      return
    }

    apiFetch('/auth/me').then(setAuthUser).catch(() => {})
    apiFetch(`/provider/cases/${reportId}`)
      .then((data) => {
        setCaseData(data)
        setStatus(data.status)
      })
      .catch((requestError) => setError(requestError.message))
  }, [])

  const handleEvidenceDownload = async (evidence) => {
    const reportId = sessionStorage.getItem('shukta_current_case_id')
    const token = sessionStorage.getItem('shukta_auth_token')

    const response = await fetch(`${API_URL}/provider/cases/${reportId}/evidence/${evidence.id}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })

    if (!response.ok) {
      setError('Evidence could not be downloaded.')
      return
    }

    const blob = await response.blob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = evidence.filename || `evidence-${evidence.id}`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const handleRevealConfirm = async () => {
    const reportId = sessionStorage.getItem('shukta_current_case_id')

    try {
      const result = await apiFetch(`/provider/cases/${reportId}/reveal-contact`, {
        method: 'POST',
        body: '{}',
      })
      setCaseData((current) => ({ ...current, phone: result.phone }))
      setIsPhoneRevealed(true)
      setShowRevealModal(false)
    } catch (requestError) {
      setError(requestError.message)
      setShowRevealModal(false)
    }
  }

  const handleSaveStatus = async () => {
    const reportId = sessionStorage.getItem('shukta_current_case_id')

    try {
      await apiFetch(`/provider/cases/${reportId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      setCaseData((current) => ({ ...current, status }))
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

      {/* Left Sidebar (Simplified for detail view) */}
      <aside className="w-60 shrink-0 min-h-screen bg-white border-r border-light-outline-variant flex flex-col justify-between p-4 hidden lg:flex">
        <div className="flex flex-col gap-6">
          <div className="flex items-center gap-2 px-2 py-2">
            <span className="material-symbols-outlined text-light-secondary text-[22px]">menu_book</span>
            <span className="font-semibold text-base text-light-on-surface">Wellness Journal</span>
          </div>
          <nav className="flex flex-col gap-1">
            <a href="/provider" className="flex items-center gap-2 px-3 py-2.5 rounded-md bg-light-surface-container-low text-light-primary font-semibold text-sm">
              <span className="material-symbols-outlined text-[20px]">inbox</span>
              <span>Inbox</span>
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
          <a href="/provider" className="flex items-center gap-1 text-light-primary font-semibold text-sm hover:underline">
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            <span>Back to Inbox</span>
          </a>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center font-bold text-sm">HB</div>
              <span className="text-sm font-medium">{authUser.name || 'Provider Staff'}</span>
            </div>
            <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[40px] px-3 rounded-md border border-light-outline hover:bg-gray-50">
              <span className="material-symbols-outlined text-[18px]">close</span>
              <span className="text-sm font-semibold">Quick Exit</span>
            </button>
          </div>
        </header>

        {/* Two Column Layout */}
        <main className="flex-1 p-6 max-w-6xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column (Data) */}
          <div className="lg:col-span-8 flex flex-col gap-6">
            <section className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-4 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h1 className="font-mono text-2xl font-bold text-light-primary">{caseData?.code || 'Loading...'}</h1>
                  <span className="px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-semibold">{caseData?.status || 'Loading'}</span>
                </div>
                <span className="text-sm text-gray-500">Nov 28, 2026</span>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-light-outline-variant">
                <div>
                  <div className="text-xs font-semibold text-gray-500">Incident Type</div>
                  <div className="font-semibold text-light-on-surface">{caseData?.type || 'Loading...'}</div>
                </div>
                <div>
                  <div className="text-xs font-semibold text-gray-500">Region</div>
                  <div className="font-semibold text-light-on-surface">{caseData?.region || caseData?.zone || 'Not provided'}</div>
                </div>
              </div>
            </section>

            <section className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-2 shadow-sm">
              <h2 className="text-base font-bold">Description</h2>
              <p className="text-sm text-gray-700 leading-relaxed">
                {caseData?.description || 'No description was shared.'}
              </p>
            </section>

            <section className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-4 shadow-sm">
              <h2 className="text-base font-bold">Evidence Panel</h2>
              {caseData?.evidence?.length ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  {caseData.evidence.map((file) => (
                    <button type="button" key={file.id} onClick={() => handleEvidenceDownload(file)} className="p-4 rounded-md bg-gray-50 border border-light-outline-variant flex flex-col items-center justify-center gap-2 hover:border-light-primary">
                      <span className="material-symbols-outlined text-teal-600 text-[28px]">attachment</span>
                      <span className="text-xs text-gray-600 text-center break-all">{file.filename || file.type}</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">No evidence was shared.</p>
              )}
            </section>
          </div>

          {/* Right Column (Actions) */}
          <aside className="lg:col-span-4 flex flex-col gap-4">
            
            <section className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-4 shadow-sm">
              <h2 className="text-base font-bold">Contact Info</h2>
              <div className="p-4 rounded-md bg-gray-50 flex flex-col gap-1">
                <span className="text-xs font-semibold text-gray-500">Phone Number</span>
                <span className="font-mono text-sm font-bold">
                  {isPhoneRevealed ? (caseData?.phone || 'Not provided') : '•••• ••• •••'}
                </span>
                <span className="text-xs text-gray-500 mt-1">Safe time: Morning (9 AM – 12 PM)</span>
              </div>
              
              {!isPhoneRevealed && (
                <button 
                  onClick={() => setShowRevealModal(true)} 
                  className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-md border border-light-primary text-light-primary font-semibold hover:bg-blue-50 transition-colors"
                >
                  <span className="material-symbols-outlined text-[18px]">visibility</span>
                  <span>Reveal Contact Info</span>
                </button>
              )}
            </section>

            <section className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-4 shadow-sm">
              <h2 className="text-base font-bold">Case Status</h2>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3 py-2.5 rounded-md border border-light-outline-variant text-sm focus:outline-none">
                <option value="submitted">Submitted</option>
                <option value="referred">Referred</option>
                <option value="in_contact">In Contact</option>
                <option value="closed">Closed</option>
              </select>
              {error && <div className="text-sm text-red-700">{error}</div>}
              <button onClick={handleSaveStatus} className="w-full min-h-[44px] flex items-center justify-center px-4 py-2 rounded-md bg-light-primary text-white font-semibold hover:bg-blue-700 transition-colors">
                Save Status
              </button>
            </section>

            <section className="p-6 rounded-lg bg-white border border-light-outline-variant flex flex-col gap-2 shadow-sm">
              <h2 className="text-base font-bold">Case Notes</h2>
              <textarea 
                rows="4" 
                placeholder="Internal NGO worker notes (never shared externally)..." 
                className="w-full p-3 rounded-md border border-light-outline-variant text-sm focus:outline-none focus:border-light-primary"
              ></textarea>
            </section>
          </aside>
        </main>
      </div>

      {/* AUDIT TRAIL MODAL */}
      {showRevealModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-xl p-6 flex flex-col gap-4 shadow-xl">
            <div className="flex items-center gap-2 text-red-600">
              <span className="material-symbols-outlined text-[24px]">warning</span>
              <h2 className="text-xl font-bold text-light-on-surface">Audit Trail Warning</h2>
            </div>
            <p className="text-sm text-gray-700 leading-relaxed">
              Warning: Revealing contact information is permanently logged in the audit trail for survivor safety. Do you wish to proceed?
            </p>
            <div className="flex items-center justify-end gap-2 mt-2">
              <button 
                onClick={() => setShowRevealModal(false)} 
                className="px-4 py-2 rounded-md text-gray-600 font-semibold hover:bg-gray-100"
              >
                Cancel
              </button>
              <button 
                onClick={handleRevealConfirm} 
                className="px-4 py-2 rounded-md bg-light-primary text-white font-semibold hover:bg-blue-700"
              >
                Yes, Reveal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
