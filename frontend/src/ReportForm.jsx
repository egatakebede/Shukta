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
  const [evidenceError, setEvidenceError] = useState(null)
  const [recording, setRecording] = useState(false)
  const [recordingError, setRecordingError] = useState(null)
  const phoneInputRef = useRef(null)
  const recorderRef = useRef(null)
  const recordingChunksRef = useRef([])

  // Form State
  const [formData, setFormData] = useState({
    incident: '',
    region: '',
    zone: '',
    woreda: '',
    description: '',
    contactMethod: 'app',
    phone: '',
    safeTime: 'morning',
    consent: false,
    reporterIsVictim: null,
  })

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      setRecordingError(t(lang, 'recordingUnsupported'))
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
        const mimeType = (recorder.mimeType || 'audio/webm').split(';')[0]
        const blob = new Blob(recordingChunksRef.current, { type: mimeType })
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
      setRecordingError(t(lang, 'microphoneDenied'))
    }
  }

  const stopRecording = () => {
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop()
    setRecording(false)
  }

  const updateForm = (key, value) => {
    setFormData(prev => ({ ...prev, [key]: value }))
    setError(null)
  }

  const handleNext = async () => {
    if (step < 4) {
      if (step === 1 && !formData.incident) {
        setError(t(lang, 'chooseHarm'))
        return
      }
      setError(null)
      setStep(step + 1)
      return
    }

    const needsPhone = ['phone', 'sms'].includes(formData.contactMethod)
    if (needsPhone && !formData.phone.trim()) {
      setError(t(lang, 'enterPhone'))
      phoneInputRef.current?.focus()
      return
    }

    if (!formData.consent) {
      setError(t(lang, 'consentRequired'))
      return
    }

    if (formData.reporterIsVictim === null) {
      setError(t(lang, 'reporterRequired'))
      return
    }

    setLoading(true)
    setError(null)

    const contactMethod = {
      app: 'platform',
      phone: 'call',
    }[formData.contactMethod] || formData.contactMethod

    try {
      const result = await apiFetch('/reports', {
        method: 'POST',
        body: JSON.stringify({
          language: lang === 'AM' ? 'am' : lang === 'OM' ? 'om' : 'en',
          abuse_type: formData.incident,
          age_band: 'unknown',
          region: formData.region || null,
          zone: formData.zone || null,
          woreda: formData.woreda || null,
          description: formData.description || null,
          reporter_name: null,
          reporter_is_victim: formData.reporterIsVictim,
          contact_method: contactMethod,
          contact_phone: needsPhone ? formData.phone.trim() : null,
          safe_time: needsPhone ? formData.safeTime : 'none',
          consent: formData.consent,
        }),
      })

      sessionStorage.setItem('shukta_report_id', String(result.report_id))
      sessionStorage.setItem('shukta_case_code', result.case_code)
      sessionStorage.setItem('shukta_case_secret', result.case_secret)

      const failedUploads = []
      for (const file of evidenceFiles) {
        const evidenceForm = new FormData()
        evidenceForm.append('case_secret', result.case_secret)
        const mimeType = file.type.split(';')[0]
        evidenceForm.append('type', mimeType.startsWith('audio/') ? 'voice' : mimeType.startsWith('video/') || mimeType === 'application/pdf' ? 'screenshot' : 'photo')
        evidenceForm.append('file', file)

        try {
          const response = await fetch(`${API_URL}/reports/${result.report_id}/evidence`, {
            method: 'POST',
            body: evidenceForm,
            headers: { Accept: 'application/json' },
          })
          if (!response.ok) {
            const payload = await response.json().catch(() => null)
            throw new Error(payload?.message || 'Evidence upload failed.')
          }
        } catch {
          failedUploads.push(file.name)
        }
      }

      if (failedUploads.length > 0) {
        sessionStorage.setItem(
          'shukta_evidence_warning',
          t(lang, 'evidenceUploadWarning'),
        )
      } else {
        sessionStorage.removeItem('shukta_evidence_warning')
      }

      window.location.href = '/consent'
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : t(lang, 'submissionFailed'))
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
              { id: 'online', title: t(lang, 'incidentOnline'), desc: lang === 'EN' ? 'Cyberbullying, threats, leaked images' : lang === 'AM' ? 'የመስመር ላይ ማስፈራሪያ፣ ማስፈራሪያዎች ወይም ምስሎች' : 'Miidhaa, sodaan, fi suuraa dabarfame', icon: 'language' },
              { id: 'physical', title: t(lang, 'incidentPhysical'), desc: '', icon: 'shield' },
              { id: 'harassment', title: t(lang, 'incidentHarassment'), desc: lang === 'EN' ? 'Street, workplace' : lang === 'AM' ? 'መንገድ፣ የሥራ ቦታ' : 'Daandii, bakka hojii', icon: 'record_voice_over' },
              { id: 'property', title: t(lang, 'incidentProperty'), desc: '', icon: 'home' },
              { id: 'other', title: t(lang, 'incidentOther'), desc: '', icon: 'more_horiz' },
            ].map((item) => (
              <label 
                key={item.id}
                className={`min-h-[48px] p-4 rounded-lg bg-white flex items-start gap-2 cursor-pointer transition-all ${formData.incident === item.id ? 'border-2 border-light-primary' : 'border border-light-outline-variant hover:border-light-primary'}`}
              >
                <input
                  type="radio"
                  name="incident"
                  value={item.id}
                  required
                  checked={formData.incident === item.id}
                  onChange={() => updateForm('incident', item.id)}
                  className="mt-1"
                />
                <span aria-hidden="true" className={`material-symbols-outlined text-[22px] mt-0.5 ${formData.incident === item.id ? 'text-light-primary' : 'text-light-secondary'}`}>{item.icon}</span>
                <div className="flex-1">
                  <div className="font-semibold text-light-on-surface">{item.title}</div>
                  {item.desc && <div className="text-sm text-light-on-surface-variant">{item.desc}</div>}
                </div>
                <span aria-hidden="true" className={`material-symbols-outlined text-[20px] ${formData.incident === item.id ? 'text-light-primary' : 'text-light-outline'}`}>
                  {formData.incident === item.id ? 'radio_button_checked' : 'radio_button_unchecked'}
                </span>
              </label>
            ))}
            <p className="text-xs text-light-on-surface-variant">{t(lang, 'required')}. Choose the type that best fits your experience.</p>
          </div>
        </section>
      )
    }

    if (step === 2) {
      return (
        <section className="flex flex-col gap-4 animate-fade-in">
          <h1 className="text-2xl font-bold text-light-on-surface">{t(lang, 'whereHappened')}</h1>
          <p className="text-sm text-light-on-surface-variant">{t(lang, 'locationOptional')}</p>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label htmlFor="region" className="text-sm font-semibold">{t(lang, 'region')} <span className="font-normal text-light-on-surface-variant">({t(lang, 'optional')})</span></label>
              <select id="region" value={formData.region} onChange={(e) => updateForm('region', e.target.value)} className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-white">
                <option value="">{t(lang, 'preferNotSay')}</option>
                <option value="sidama">Sidama</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="zone" className="text-sm font-semibold">{t(lang, 'zone')} <span className="font-normal text-light-on-surface-variant">({t(lang, 'optional')})</span></label>
              <select id="zone" value={formData.zone} onChange={(e) => {
                updateForm('zone', e.target.value)
                if (e.target.value !== 'hawassa') updateForm('woreda', '')
              }} className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-white">
                <option value="">{t(lang, 'preferNotSay')}</option>
                <option value="hawassa">Hawassa</option>
                <option value="aleta_wondo">Aleta Wondo</option>
                <option value="boricha">Boricha</option>
                <option value="dara">Dara</option>
                <option value="wondo_genet">Wondo Genet</option>
                <option value="yirgalem">Yirgalem</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label htmlFor="woreda" className="text-sm font-semibold">{t(lang, 'woreda')} <span className="font-normal text-light-on-surface-variant">({t(lang, 'optional')})</span></label>
              <select id="woreda" value={formData.woreda} onChange={(e) => updateForm('woreda', e.target.value)} disabled={formData.zone !== 'hawassa'} className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-white disabled:bg-gray-100">
                <option value="">{t(lang, 'preferNotSay')}</option>
                <option value="03">Hawassa Woreda 03</option>
                <option value="05">Hawassa Woreda 05</option>
                <option value="08">Hawassa Woreda 08</option>
              </select>
              {formData.zone !== 'hawassa' && <p className="text-xs text-light-on-surface-variant">{t(lang, 'chooseHawassa')}</p>}
            </div>
          </div>
        </section>
      )
    }

    if (step === 3) {
      return (
        <section className="flex flex-col gap-4 animate-fade-in">
          <h1 className="text-2xl font-bold text-light-on-surface">{t(lang, 'evidenceTitle')}</h1>
          <label htmlFor="description" className="text-sm font-semibold">{t(lang, 'description')} <span className="font-normal text-light-on-surface-variant">({t(lang, 'optional')})</span></label>
          <textarea 
            id="description"
            rows="5" 
            maxLength={5000}
            value={formData.description}
            onChange={(e) => updateForm('description', e.target.value)}
            placeholder={t(lang, 'sharePlaceholder')}
            className="w-full p-4 rounded-md border border-light-outline-variant bg-white resize-none"
          ></textarea>
          <p className="text-right text-xs text-light-on-surface-variant">{formData.description.length}/5000 characters</p>
          <div className="p-6 rounded-lg border-2 border-dashed border-light-outline-variant bg-white flex flex-col items-center text-center gap-2">
            <span className="material-symbols-outlined text-light-secondary text-[28px]">cloud_upload</span>
            <p className="text-sm text-light-on-surface-variant">{t(lang, 'evidenceOptional')}</p>
            <label className="min-h-[48px] px-4 py-2 rounded-md bg-light-surface-container-low text-light-primary font-semibold text-sm cursor-pointer flex items-center">
              {t(lang, 'chooseFile')}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,video/mp4,audio/webm,audio/ogg,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav,application/pdf"
                className="sr-only"
                onChange={(event) => {
                  const files = Array.from(event.target.files || [])
                  const unsupportedFile = files.find((file) => ![
                    'image/jpeg', 'image/png', 'image/webp', 'video/mp4',
                    'audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4',
                    'audio/x-m4a', 'audio/wav', 'application/pdf',
                  ].includes(file.type.split(';')[0]))
                  const oversizedFile = files.find((file) => file.size > 10 * 1024 * 1024)
                  if (unsupportedFile) {
                    setEvidenceError(`${unsupportedFile.name} is not a supported file type.`)
                    return
                  }
                  if (oversizedFile) {
                    setEvidenceError(`${oversizedFile.name} is larger than the 10 MB limit.`)
                    return
                  }
                  setEvidenceFiles(files)
                  setEvidenceError(null)
                }}
              />
            </label>
            <p className="text-xs text-light-on-surface-variant">{t(lang, 'supportedFiles')}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={recording ? stopRecording : startRecording}
                className={`min-h-[48px] px-4 py-2 rounded-md border font-semibold text-sm ${recording ? 'border-red-300 bg-red-50 text-red-700' : 'border-light-outline-variant bg-white text-light-primary'}`}
              >
                <span className="material-symbols-outlined align-middle mr-1 text-[18px]">{recording ? 'stop_circle' : 'mic'}</span>
                {recording ? t(lang, 'stopRecording') : t(lang, 'recordVoice')}
              </button>
            </div>
            {recordingError && (
              <p className="text-xs text-red-700">{recordingError}</p>
            )}
            {evidenceError && (
              <p role="alert" className="text-xs text-red-700">{evidenceError}</p>
            )}
            {evidenceFiles.length > 0 && (
              <ul className="w-full text-left text-xs text-light-on-surface-variant">
                {evidenceFiles.map((file, index) => (
                  <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-2 py-1">
                    <span className="truncate">{file.name}</span>
                    <button type="button" onClick={() => setEvidenceFiles((current) => current.filter((_, fileIndex) => fileIndex !== index))} className="shrink-0 underline">{t(lang, 'remove')}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )
    }

    if (step === 4) {
      return (
        <section className="flex flex-col gap-4 animate-fade-in">
          <h1 className="text-2xl font-bold text-light-on-surface">{t(lang, 'whereContact')} <span className="text-base text-red-700">({t(lang, 'required')})</span></h1>
          <div className="flex flex-col gap-2">
            {[
              { id: 'app', title: t(lang, 'appOnly'), icon: 'lock' },
              { id: 'phone', title: t(lang, 'phoneCall'), icon: 'call' },
              { id: 'sms', title: t(lang, 'sms'), icon: 'sms' }
            ].map((item) => (
              <div key={item.id}>
                <label
                  className={`min-h-[48px] p-4 rounded-lg bg-white flex items-center gap-2 cursor-pointer transition-all ${formData.contactMethod === item.id ? 'border-2 border-light-primary' : 'border border-light-outline-variant'}`}
                >
                  <input type="radio" name="contactMethod" value={item.id} required checked={formData.contactMethod === item.id} onChange={() => updateForm('contactMethod', item.id)} className="w-4 h-4 text-light-primary" />
                  <span className={`material-symbols-outlined text-[20px] ${formData.contactMethod === item.id ? 'text-light-primary' : 'text-light-secondary'}`}>{item.icon}</span>
                  <span className="font-semibold text-light-on-surface">{item.title}</span>
                </label>

                {item.id === 'phone' && ['phone', 'sms'].includes(formData.contactMethod) && (
                  <div className="mt-2 p-4 rounded-lg bg-light-surface-container-low border border-light-outline-variant flex flex-col gap-2">
                    <div className="flex flex-col gap-1">
                      <label htmlFor="contact-phone" className="text-sm font-semibold">{t(lang, 'phoneNumber')} <span className="text-red-700">({t(lang, 'required')})</span></label>
                      <input 
                        ref={phoneInputRef}
                        id="contact-phone"
                        type="tel" 
                        value={formData.phone}
                        onChange={(e) => updateForm('phone', e.target.value)}
                        required
                        maxLength={30}
                        autoComplete="tel"
                        placeholder="+251 911 000 000" 
                        className="w-full min-h-[48px] px-4 py-2 rounded-md border border-light-outline-variant bg-white"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label htmlFor="safe-time" className="text-sm font-semibold">{t(lang, 'safeTime')} <span className="text-red-700">({t(lang, 'required')})</span></label>
                      <select 
                        id="safe-time"
                        value={formData.safeTime}
                        onChange={(e) => updateForm('safeTime', e.target.value)}
                        required
                        className="w-full min-h-[48px] px-4 py-2 rounded-md border border-light-outline-variant bg-white"
                      >
                        <option value="morning">{t(lang, 'morning')}</option>
                        <option value="afternoon">{t(lang, 'afternoon')}</option>
                        <option value="evening">{t(lang, 'evening')}</option>
                        <option value="any">{t(lang, 'anytime')}</option>
                      </select>
                    </div>
                  </div>
                )}
              </div>
            ))}
            <p className="text-xs text-light-on-surface-variant">{t(lang, 'contactRequired')}</p>
            <label className="flex items-start gap-3 p-3 rounded-md border border-light-outline-variant bg-white">
              <input
                type="checkbox"
                checked={formData.consent}
                onChange={(event) => updateForm('consent', event.target.checked)}
                required
                className="mt-1"
              />
              <span className="text-sm text-light-on-surface">
                {t(lang, 'consentReport')} <span className="font-semibold text-red-700">({t(lang, 'required')})</span>
              </span>
            </label>
            <fieldset className="rounded-md border border-light-outline-variant bg-white p-3">
              <legend className="px-1 text-sm font-semibold">{t(lang, 'ownExperience')} <span className="text-red-700">({t(lang, 'required')})</span></legend>
              <div className="flex flex-col gap-3">
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="reporterIsVictim"
                    required
                    checked={formData.reporterIsVictim === true}
                    onChange={() => updateForm('reporterIsVictim', true)}
                  />
                  <span className="text-sm">{t(lang, 'ownExperienceYes')}</span>
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="reporterIsVictim"
                    required
                    checked={formData.reporterIsVictim === false}
                    onChange={() => updateForm('reporterIsVictim', false)}
                  />
                  <span className="text-sm">{t(lang, 'ownExperienceNo')}</span>
                </label>
              </div>
            </fieldset>
          </div>
        </section>
      )
    }
  }

  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-between bg-light-surface text-light-on-surface relative">
      {showExitToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-light-inverse-surface text-white font-semibold text-sm shadow-lg">
          {t(lang, 'quickExit')}
        </div>
      )}

      <header className="sticky top-0 z-20 bg-white border-b border-light-outline-variant px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => step > 1 ? setStep(step - 1) : window.location.href = '/'} aria-label="Go back" className="w-12 h-12 flex items-center justify-center rounded-md hover:bg-gray-100">
            <span className="material-symbols-outlined text-[22px]">arrow_back</span>
          </button>
          <span className="font-semibold text-base">Wellness Journal</span>
        </div>
        <button type="button" onClick={handleQuickExit} className="flex items-center gap-1 min-h-[48px] px-3 rounded-md border border-light-outline hover:bg-gray-50">
          <span className="material-symbols-outlined text-[18px]">close</span>
          <span className="text-sm font-semibold">{t(lang, 'quickExit')}</span>
        </button>
      </header>

      <div className="px-4 pt-4 pb-2 bg-white border-b border-light-outline-variant flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-semibold text-light-primary">{t(lang, 'step')} {step} / 4</span>
        </div>
        <div className="grid grid-cols-4 gap-1">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`h-1.5 rounded-full ${i <= step ? 'bg-light-primary' : 'bg-gray-200'}`} />
          ))}
        </div>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          handleNext()
        }}
        noValidate
        className="flex flex-1 flex-col"
      >
        <main className="flex-1 px-4 py-6 overflow-y-auto">
          <p className="mb-4 text-xs text-light-on-surface-variant">{t(lang, 'fieldsGuide')}</p>
          {renderStepContent()}
        </main>

        <footer className="px-4 pb-6 pt-2 bg-light-surface">
          {error && (
            <div role="alert" aria-live="polite" className="mb-3 rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="w-full min-h-[48px] flex items-center justify-center px-6 py-3 rounded-md bg-light-primary text-white font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-70"
          >
            {loading ? t(lang, 'submitting') : (step === 4 ? t(lang, 'submit') : t(lang, 'continue'))}
          </button>
        </footer>
      </form>
    </div>
  )
}
