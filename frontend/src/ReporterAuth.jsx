import { useState } from 'react'
import { apiFetch } from './api'
import { getLanguage, t } from './i18n'

export default function ReporterAuth() {
  const [lang] = useState(getLanguage)
  const [mode, setMode] = useState('login')
  const [stage, setStage] = useState('request')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [showFaydaDemo, setShowFaydaDemo] = useState(false)

  const startReporterSession = (result) => {
    sessionStorage.setItem('shukta_auth_token', result.token)
    sessionStorage.setItem('shukta_auth_user', JSON.stringify(result.user))
    window.location.href = '/my-reports'
  }

  const requestCode = async () => {
    const endpoint = mode === 'signup' ? '/auth/register' : '/auth/forgot-password'
    const body = mode === 'signup'
      ? { name, email, password, password_confirmation: passwordConfirmation }
      : { email }
    const result = await apiFetch(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    })

    if (mode === 'signup' && result.token) {
      startReporterSession(result)
      return
    }

    setStage('verify')
    setNotice(result.message || t(lang, 'otpSent'))
  }

  const handleSafeSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError(null)
    setNotice(null)

    try {
      if (mode === 'login') {
        const result = await apiFetch('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })

        if (result.user.role !== 'reporter') {
          throw new Error('Use the staff login page for provider or admin accounts.')
        }

        startReporterSession(result)
        return
      }

      if (stage === 'request') {
        await requestCode()
        return
      }

      const endpoint = mode === 'signup' ? '/auth/register/verify' : '/auth/reset-password'
      const body = mode === 'signup'
        ? { name, email, code, password, password_confirmation: passwordConfirmation }
        : { email, code, password, password_confirmation: passwordConfirmation }
      const result = await apiFetch(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      })

      if (mode === 'signup') {
        startReporterSession(result)
        return
      }

      setMode('login')
      setStage('request')
      setPassword('')
      setPasswordConfirmation('')
      setCode('')
      setNotice(result.message || t(lang, 'passwordResetSuccess'))
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const resendCode = async () => {
    setLoading(true)
    setError(null)
    setNotice(null)
    try {
      await requestCode()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  const changeMode = (nextMode) => {
    setMode(nextMode)
    setStage('request')
    setShowFaydaDemo(false)
    setPassword('')
    setPasswordConfirmation('')
    setCode('')
    setError(null)
    setNotice(null)
  }

  const title = mode === 'forgot'
    ? t(lang, 'resetPassword')
    : t(lang, 'trackReports')

  return (
    <main className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-light-surface text-light-on-surface px-4 py-8">
      <header className="flex items-center justify-between mb-8">
        <a href="/" className="flex items-center gap-2 text-light-primary font-semibold">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          {t(lang, 'back')}
        </a>
        <span className="font-semibold">{title}</span>
      </header>

      {mode !== 'forgot' && (
        <div className="grid grid-cols-2 mb-6 rounded-lg border border-light-outline-variant p-1 bg-light-surface-container-low">
          <button type="button" onClick={() => changeMode('login')} className={`min-h-[44px] rounded-md font-semibold ${mode === 'login' ? 'bg-white text-light-primary shadow-sm' : 'text-light-on-surface-variant'}`}>{t(lang, 'login')}</button>
          <button type="button" onClick={() => changeMode('signup')} className={`min-h-[44px] rounded-md font-semibold ${mode === 'signup' ? 'bg-white text-light-primary shadow-sm' : 'text-light-on-surface-variant'}`}>{t(lang, 'signUp')}</button>
        </div>
      )}

      {mode === 'signup' && (
        <div className="mb-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          {t(lang, 'signupSafety')}
        </div>
      )}

      {mode === 'signup' && stage === 'request' && (
        <section className="mb-5">
          <button
            type="button"
            aria-expanded={showFaydaDemo}
            aria-controls="fayda-demo-panel"
            onClick={() => setShowFaydaDemo((visible) => !visible)}
            className="min-h-[44px] w-full rounded-md border border-light-outline-variant px-4 font-semibold text-light-primary hover:bg-light-surface-container-low"
          >
            {t(lang, 'faydaDemoButton')}
          </button>
          {showFaydaDemo && (
            <div id="fayda-demo-panel" role="status" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
              <h2 className="mb-2 font-bold">{t(lang, 'faydaDemoTitle')}</h2>
              <p>{t(lang, 'faydaDemoDescription')}</p>
              <p className="mt-2 font-semibold">{t(lang, 'faydaDemoNotice')}</p>
            </div>
          )}
        </section>
      )}

      {notice && <div role="status" className="mb-4 rounded-md bg-light-primary-container p-3 text-sm text-light-on-primary-container">{notice}</div>}
      {error && <div role="alert" className="mb-4 rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{error}</div>}

      <form onSubmit={handleSafeSubmit} className="flex flex-col gap-4">
        {mode === 'signup' && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            {t(lang, 'name')}
            <input value={name} onChange={(event) => setName(event.target.value)} required className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
          </label>
        )}

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t(lang, 'email')}
          <input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
        </label>

        {mode !== 'login' && stage === 'verify' && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            {t(lang, 'verificationCode')}
            <input inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={(event) => setCode(event.target.value)} required className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
          </label>
        )}

        {mode === 'login' && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            {t(lang, 'password')}
            <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
          </label>
        )}

        {mode === 'signup' && stage === 'request' && (
          <>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t(lang, 'newPassword')}
              <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t(lang, 'confirmPassword')}
              <input type="password" autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} required minLength={8} className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
            </label>
          </>
        )}

        {mode !== 'login' && stage === 'verify' && (
          <>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t(lang, 'newPassword')}
              <input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold">
              {t(lang, 'confirmPassword')}
              <input type="password" autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} required minLength={8} className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
            </label>
          </>
        )}

        <button type="submit" disabled={loading} className="min-h-[48px] rounded-md bg-light-primary text-white font-semibold disabled:opacity-60">
          {loading
            ? t(lang, 'pleaseWait')
            : mode === 'login'
              ? t(lang, 'login')
              : stage === 'request'
                ? mode === 'signup' ? t(lang, 'createAccount') : t(lang, 'sendCode')
                : mode === 'signup'
                  ? t(lang, 'createAccount')
                  : t(lang, 'resetPassword')}
        </button>

        {mode !== 'login' && stage === 'verify' && (
          <button type="button" disabled={loading} onClick={resendCode} className="min-h-[44px] text-sm font-semibold text-light-primary underline disabled:opacity-60">
            {t(lang, 'resendCode')}
          </button>
        )}
      </form>

      {mode === 'login' && (
        <button type="button" onClick={() => changeMode('forgot')} className="mt-4 text-sm font-semibold text-light-primary underline">
          {t(lang, 'forgotPassword')}
        </button>
      )}
      {mode === 'forgot' && (
        <button type="button" onClick={() => changeMode('login')} className="mt-4 text-sm font-semibold text-light-primary underline">
          {t(lang, 'backToLogin')}
        </button>
      )}

      <a href="/form" className="mt-6 min-h-[48px] rounded-md border border-light-outline-variant text-light-primary font-semibold flex items-center justify-center">
        {t(lang, 'continueAnonymous')}
      </a>
    </main>
  )
}
