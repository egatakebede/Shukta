import { useEffect, useState } from 'react'
import { apiFetch } from './api'

export default function ConsentScreen() {
  const [showExitToast, setShowExitToast] = useState(false)
  const [selectedNgo, setSelectedNgo] = useState(null)
  const [evidenceWarning] = useState(() => sessionStorage.getItem('shukta_evidence_warning') || '')
  
  const [shareOptions, setShareOptions] = useState({
    description: true,
    phone: true,
    evidence: true,
    name: false
  })

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const [ngos, setNgos] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    apiFetch('/providers')
      .then((providers) => setNgos(providers.map((provider) => ({
        ...provider,
        name: provider.organization?.name || provider.name,
        type: provider.organization?.type || provider.service_type,
        region: provider.region || provider.organization?.region,
      }))))
      .catch((requestError) => setError(requestError.message))
  }, [])

  const handleShare = async () => {
    const reportId = sessionStorage.getItem('shukta_report_id')
    if (!reportId || !selectedNgo) {
      setError('Your report could not be linked to this organization.')
      return
    }

    setLoading(true)
    setError(null)

    try {
      await apiFetch(`/reports/${reportId}/consent`, {
        method: 'POST',
        body: JSON.stringify({
          provider_id: selectedNgo.id,
          items_shown: Object.keys(shareOptions),
          items_agreed: Object.keys(shareOptions).filter((key) => shareOptions[key]),
        }),
      })
      window.location.href = '/confirmation'
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-between bg-light-surface text-light-on-surface relative">
      {showExitToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-light-inverse-surface text-white font-semibold text-sm shadow-lg">
          Exiting securely...
        </div>
      )}

      <header className="sticky top-0 z-20 bg-white border-b border-light-outline-variant px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <a href="/form" className="w-12 h-12 flex items-center justify-center rounded-md hover:bg-gray-100">
            <span className="material-symbols-outlined text-[22px]">arrow_back</span>
          </a>
          <span className="font-semibold text-base">Wellness Journal</span>
        </div>
        <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[48px] px-3 rounded-md border border-light-outline hover:bg-gray-50">
          <span className="material-symbols-outlined text-[18px]">close</span>
          <span className="text-sm font-semibold">Quick Exit</span>
        </button>
      </header>

      <main className="flex-1 px-4 py-6 flex flex-col gap-4 overflow-y-auto">
        <div className="rounded-md border border-green-300 bg-green-50 p-3 text-sm text-green-900">
          Your report has been submitted and saved. Choosing an organization to share it with is optional.
        </div>
        {evidenceWarning && (
          <div role="alert" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
            {evidenceWarning}
          </div>
        )}
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold text-light-on-surface">Who should see this report?</h1>
          <p className="text-base text-light-on-surface-variant">We only show organizations that currently have space to help you.</p>
        </div>

        <div className="flex flex-col gap-2">
          {ngos.map((ngo) => (
            <button 
              key={ngo.id}
              onClick={() => setSelectedNgo(ngo)}
              className="w-full text-left p-4 rounded-lg bg-white border border-light-outline-variant hover:border-light-primary flex flex-col gap-2 transition-colors"
            >
              <div className="flex items-start justify-between gap-2 w-full">
                <div>
                  <h2 className="font-semibold text-base text-light-on-surface">{ngo.name}</h2>
                  <p className="text-sm text-light-on-surface-variant">{ngo.type} • {ngo.region}</p>
                </div>
                <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${ngo.capacity === 'available' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                  {ngo.capacity === 'available' ? 'Capacity: Available' : 'Limited Space'}
                </span>
              </div>
            </button>
          ))}
        </div>
        <a href="/confirmation" className="min-h-[48px] flex items-center justify-center rounded-md border border-light-outline-variant bg-white px-4 py-3 text-center font-semibold text-light-primary">
          Continue without sharing
        </a>
      </main>

      {/* Modal */}
      {selectedNgo && (
        <div className="fixed inset-0 z-40 bg-black/50 flex items-end justify-center">
          <div className="w-full max-w-md bg-white rounded-t-2xl p-6 flex flex-col gap-4 animate-slide-up">
            <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto mb-2"></div>

            <h2 className="text-xl font-bold text-light-on-surface">
              Share with {selectedNgo.name}?
            </h2>
            <p className="text-sm text-light-on-surface-variant">
              Review and choose what will be shared with this organization:
            </p>

            <div className="flex flex-col gap-3 mt-2">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={shareOptions.description} onChange={() => setShareOptions({...shareOptions, description: !shareOptions.description})} className="w-5 h-5 rounded text-light-primary" />
                <span className="text-base text-light-on-surface">Description of the incident</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={shareOptions.phone} onChange={() => setShareOptions({...shareOptions, phone: !shareOptions.phone})} className="w-5 h-5 rounded text-light-primary" />
                <span className="text-base text-light-on-surface">Your phone number (If provided)</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={shareOptions.evidence} onChange={() => setShareOptions({...shareOptions, evidence: !shareOptions.evidence})} className="w-5 h-5 rounded text-light-primary" />
                <span className="text-base text-light-on-surface">Evidence/Screenshots</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={shareOptions.name} onChange={() => setShareOptions({...shareOptions, name: !shareOptions.name})} className="w-5 h-5 rounded text-light-primary" />
                <span className="text-base text-light-on-surface">Your Name (If provided)</span>
              </label>
            </div>

            <div className="flex flex-col gap-2 mt-4">
              {error && (
                <div className="rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">
                  {error}
                </div>
              )}
              <button onClick={handleShare} disabled={loading} className="w-full min-h-[48px] flex items-center justify-center px-6 py-3 rounded-md bg-light-primary text-white font-semibold hover:bg-blue-700 disabled:opacity-70">
                {loading ? 'Sharing...' : 'Agree & Share'}
              </button>
              <button onClick={() => setSelectedNgo(null)} className="w-full min-h-[48px] flex items-center justify-center px-6 py-3 rounded-md text-light-primary font-semibold hover:bg-gray-100">
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
