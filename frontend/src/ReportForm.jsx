import { useRef, useState } from 'react'
import { API_URL } from './api'
import { apiFetch } from './api'
import { getLanguage, t } from './i18n'

export default function ReportForm() {
  const [step, setStep] = useState(1)
  const [lang] = useState(getLanguage)
  const [showExitToast, setShowExitToast] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [evidenceFiles, setEvidenceFiles] = useState([])
  const [recording, setRecording] = useState(false)
  const [recordingError, setRecordingError] = useState(null)
  const recorderRef = useRef(null)
  const recordingChunksRef = useRef([])

  // Form State
  const [formData, setFormData] = useState({
    incident: 'online',
    region: 'sidama',
    zone: 'bole',
    woreda: '03',
    description: '',
    contactMethod: 'phone',
    phone: '',
    safeTime: 'Morning (9:00 AM – 12:00 PM)'
  })

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecordingError('Voice recording is not supported by this browser.')
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      recordingChunksRef.current = []

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) recordingChunksRef.current.push(event.data)
      }

      recorder.onstop = () => {
        const blob = new Blob(recordingChunksRef.current, { type: recorder.mimeType || 'audio/webm' })
        const extension = blob.type.includes('mp4') ? 'm4a' : 'webm'
        const file = new File([blob], `voice-note.${extension}`, { type: blob.type })
        setEvidenceFiles((current) => [...current, file])
        stream.getTracks().forEach((track) => track.stop())
      }

      recorderRef.current = recorder
      recorder.start()
      setRecording(true)
      setRecordingError(null)
    } catch {
      setRecordingError('Microphone access was denied or unavailable.')
    }
  }

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    setRecording(false)
  }

  const updateForm = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }))
  }

  const handleNext = async () => {
    if (step < 4) {
      setStep(step + 1)
      return
    }

    setLoading(true)
    setError(null)

    const safeTime = formData.safeTime.startsWith('Morning')
      ? 'morning'
      : formData.safeTime.startsWith('Afternoon')
        ? 'afternoon'
        : 'any'

    const contactMethod = formData.contactMethod === 'app'
      ? 'platform'
      : formData.contactMethod

    try {
      const result = await apiFetch('/reports', {
        method: 'POST',
        body: JSON.stringify({
          language: lang === 'AM' ? 'am' : lang === 'OM' ? 'om' : 'en',
          abuse_type: formData.incident,
          age_band: 'unknown',
          region: formData.region,
          zone: formData.zone,
          woreda: formData.woreda,
          description: formData.description || null,
          reporter_name: null,
          reporter_is_victim: true,
          contact_method: contactMethod,
          contact_phone: contactMethod === 'call' ? formData.phone : null,
          safe_time: safeTime,
          consent: true,
        }),
      })

      for (const file of evidenceFiles) {
        const evidenceForm = new FormData()
        evidenceForm.append('case_secret', result.case_secret)
        evidenceForm.append('type', file.type.startsWith('image/') ? 'photo' : file.type.startsWith('video/') ? 'screenshot' : 'voice')
        evidenceForm.append('file', file)

        await fetch(`${API_URL}/reports/${result.report_id}/evidence`, {
          method: 'POST',
          body: evidenceForm,
        }).then(async (response) => {
          if (!response.ok) {
            const payload = await response.json().catch(() => null)
            throw new Error(payload?.message || 'Evidence upload failed.')
          }
        })
      }

      sessionStorage.setItem('shukta_report_id', String(result.report_id))
      sessionStorage.setItem('shukta_case_code', result.case_code)
      sessionStorage.setItem('shukta_case_secret', result.case_secret)
      window.location.href = '/consent'
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const renderStepContent = () => {
    if (step === 1) {
      return (
        <section className="flex flex-col gap-4 animate-fade-in">
          <h1 className="text-2xl font-bold text-light-on-surface">{t(lang, 'whatHappened')}</h1>
          <div className="flex flex-col gap-2">
            {[
              { id: 'online', title: 'Online Abuse', desc: 'Cyberbullying, threats, leaked images', icon: 'language' },
              { id: 'physical', title: 'Physical Violence', desc: '', icon: 'shield' },
              { id: 'harassment', title: 'Harassment', desc: 'Street, workplace', icon: 'record_voice_over' },
              { id: 'property', title: 'Property / Inheritance', desc: '', icon: 'home' }
            ].map((item) => (
              <label 
                key={item.id}
                onClick={() => updateForm('incident', item.id)}
                className={`min-h-[48px] p-4 rounded-lg bg-white flex items-start gap-2 cursor-pointer transition-all ${formData.incident === item.id ? 'border-2 border-light-primary' : 'border border-light-outline-variant hover:border-light-primary'}`}
              >
                <span className={`material-symbols-outlined text-[22px] mt-0.5 ${formData.incident === item.id ? 'text-light-primary' : 'text-light-secondary'}`}>{item.icon}</span>
                <div className="flex-1">
                  <div className="font-semibold text-light-on-surface">{item.title}</div>
                  {item.desc && <div className="text-sm text-light-on-surface-variant">{item.desc}</div>}
                </div>
                <span className={`material-symbols-outlined text-[20px] ${formData.incident === item.id ? 'text-light-primary' : 'text-light-outline'}`}>
                  {formData.incident === item.id ? 'radio_button_checked' : 'radio_button_unchecked'}
                </span>
              </label>
            ))}
          </div>
        </section>
      )
    }

    if (step === 2) {
      return (
        <section className="flex flex-col gap-4 animate-fade-in">
          <h1 className="text-2xl font-bold text-light-on-surface">Where did this happen?</h1>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold">Region</label>
              <input value="Sidama" readOnly className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-gray-100" />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold">Zone / Sub-city</label>
              <select value={formData.zone} onChange={(e) => updateForm('zone', e.target.value)} className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-white">
                <option value="hawassa">Hawassa</option>
                <option value="aleta_wondo">Aleta Wondo</option>
                <option value="boricha">Boricha</option>
                <option value="dara">Dara</option>
                <option value="wondo_genet">Wondo Genet</option>
                <option value="yirgalem">Yirgalem</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold">Woreda</label>
              <select value={formData.woreda} onChange={(e) => updateForm('woreda', e.target.value)} className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-white">
                <option value="03">Hawassa Woreda 03</option>
                <option value="05">Hawassa Woreda 05</option>
                <option value="08">Hawassa Woreda 08</option>
              </select>
            </div>
          </div>
        </section>
      )
    }

    if (step === 3) {
      return (
        <section className="flex flex-col gap-4 animate-fade-in">
          <h1 className="text-2xl font-bold text-light-on-surface">{t(lang, 'evidenceTitle')}</h1>
          <textarea 
            rows="5" 
            value={formData.description}
            onChange={(e) => updateForm('description', e.target.value)}
            placeholder="Share as much or as little as you feel comfortable..." 
            className="w-full p-4 rounded-md border border-light-outline-variant bg-white resize-none"
          ></textarea>
          <div className="p-6 rounded-lg border-2 border-dashed border-light-outline-variant bg-white flex flex-col items-center text-center gap-2">
            <span className="material-symbols-outlined text-light-secondary text-[28px]">cloud_upload</span>
            <p className="text-sm text-light-on-surface-variant">Upload screenshots, photos, or a voice note. (Optional)</p>
            <label className="min-h-[48px] px-4 py-2 rounded-md bg-light-surface-container-low text-light-primary font-semibold text-sm cursor-pointer flex items-center">
              Choose File
              <input
                type="file"
                multiple
                accept="image/*,video/*,audio/*,.pdf"
                className="sr-only"
                onChange={(event) => setEvidenceFiles(Array.from(event.target.files || []))}
              />
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                className={`min-h-[48px] px-4 py-2 rounded-md border font-semibold text-sm ${recording ? 'border-red-300 bg-red-50 text-red-700' : 'border-light-outline-variant bg-white text-light-primary'}`}
              >
                <span className="material-symbols-outlined align-middle mr-1 text-[18px]">{recording ? 'stop_circle' : 'mic'}</span>
                {recording ? 'Stop recording' : 'Record voice note'}
              </button>
            </div>
            {recordingError && (
              <p className="text-xs text-red-700">{recordingError}</p>
            )}
            {evidenceFiles.length > 0 && (
              <p className="text-xs text-light-on-surface-variant">
                {evidenceFiles.length} file{evidenceFiles.length === 1 ? '' : 's'} selected
              </p>
            )}
          </div>
        </section>
      )
    }

    if (step === 4) {
      return (
        <section className="flex flex-col gap-4 animate-fade-in">
          <h1 className="text-2xl font-bold text-light-on-surface">How should we contact you?</h1>
          <div className="flex flex-col gap-2">
            {[
              { id: 'app', title: 'Through this app only (Anonymous)', icon: 'lock' },
              { id: 'phone', title: 'Phone Call', icon: 'call' },
              { id: 'sms', title: 'SMS', icon: 'sms' }
            ].map((item) => (
              <div key={item.id}>
                <label 
                  onClick={() => updateForm('contactMethod', item.id)}
                  className={`min-h-[48px] p-4 rounded-lg bg-white flex items-center gap-2 cursor-pointer transition-all ${formData.contactMethod === item.id ? 'border-2 border-light-primary' : 'border border-light-outline-variant'}`}
                >
                  <input type="radio" checked={formData.contactMethod === item.id} readOnly className="w-4 h-4 text-light-primary" />
                  <span className={`material-symbols-outlined text-[20px] ${formData.contactMethod === item.id ? 'text-light-primary' : 'text-light-secondary'}`}>{item.icon}</span>
                  <span className="font-semibold text-light-on-surface">{item.title}</span>
                </label>

                {item.id === 'phone' && formData.contactMethod === 'phone' && (
                  <div className="mt-2 p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-semibold">Phone Number</label>
                      <input 
                        type="tel" 
                        value={formData.phone}
                        onChange={(e) => updateForm('phone', e.target.value)}
                        placeholder="+251 911 000 000" 
                        className="w-full min-h-[48px] px-4 py-2 rounded-md border border-light-outline-variant bg-white"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-sm font-semibold">Safe time to call</label>
                      <select 
                        value={formData.safeTime} 
                        onChange={(e) => updateForm('safeTime', e.target.value)}
                        className="w-full min-h-[48px] px-4 py-2 rounded-md border border-light-outline-variant bg-white"
                      >
                        <option>Morning (9:00 AM – 12:00 PM)</option>
                        <option>Afternoon (2:00 PM – 5:00 PM)</option>
                        <option>Anytime</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )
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
          <button onClick={() => step > 1 ? setStep(step - 1) : window.location.href = '/consent'} className="w-12 h-12 flex items-center justify-center rounded-md hover:bg-gray-100">
            <span className="material-symbols-outlined text-[22px]">arrow_back</span>
          </button>
          <span className="font-semibold text-base">Wellness Journal</span>
        </div>
        <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[48px] px-3 rounded-md border border-light-outline hover:bg-gray-50">
          <span className="material-symbols-outlined text-[18px]">close</span>
          <span className="text-sm font-semibold">Quick Exit</span>
        </button>
      </header>

      <div className="px-4 pt-4 pb-2 bg-white border-b border-light-outline-variant flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-light-primary">Step {step} of 4</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`h-1.5 rounded-full ${i <= step ? 'bg-light-primary' : 'bg-gray-200'}`} />
          ))}
        </div>
      </div>

      <main className="flex-1 px-4 py-6 overflow-y-auto">
        {renderStepContent()}
      </main>

      <footer className="px-4 pb-6 pt-2 bg-light-surface">
        {error && (
          <div className="mb-3 rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">
            {error}
          </div>
        )}
        <button 
          onClick={handleNext}
          disabled={loading}
          className="w-full min-h-[48px] flex items-center justify-center px-6 py-3 rounded-md bg-light-primary text-white font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-70"
        >
          {loading ? 'Submitting...' : (step === 4 ? t(lang, 'submit') : t(lang, 'continue'))}
        </button>
      </footer>
    </div>
  )
}
