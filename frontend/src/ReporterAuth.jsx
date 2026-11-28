import { useState } from 'react'
import { apiFetch } from './api'

export default function ReporterAuth() {
  const [mode, setMode] = useState('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSafeSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const result = await apiFetch(mode === 'signup' ? '/auth/register' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify(mode === 'signup'
          ? { name, email, password, password_confirmation: passwordConfirmation }
          : { email, password }),
      })

      if (result.user.role !== 'reporter') {
        throw new Error('Use the staff login page for provider or admin accounts.')
      }

      sessionStorage.setItem('shukta_auth_token', result.token)
      sessionStorage.setItem('shukta_auth_user', JSON.stringify(result.user))
      window.location.href = '/my-reports'
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-light-surface text-light-on-surface px-4 py-8">
      <header className="flex items-center justify-between mb-8">
        <a href="/" className="flex items-center gap-2 text-light-primary font-semibold">
          <span className="material-symbols-outlined text-[20px]">arrow_back</span>
          Back
        </a>
        <span className="font-semibold">Track reports</span>
      </header>

      <div className="grid grid-cols-2 mb-6 rounded-lg border border-light-outline-variant p-1 bg-light-surface-container-low">
        <button type="button" onClick={() => setMode('login')} className={`min-h-[44px] rounded-md font-semibold ${mode === 'login' ? 'bg-white text-light-primary shadow-sm' : 'text-light-on-surface-variant'}`}>Login</button>
        <button type="button" onClick={() => setMode('signup')} className={`min-h-[44px] rounded-md font-semibold ${mode === 'signup' ? 'bg-white text-light-primary shadow-sm' : 'text-light-on-surface-variant'}`}>Sign Up</button>
      </div>

      {mode === 'signup' && (
        <div className="mb-5 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          Using an email helps you track your case, but anyone with access to your email may see messages from us. We use a neutral sender name. For maximum safety, report anonymously.
        </div>
      )}

      {error && <div className="mb-4 rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{error}</div>}

      <form onSubmit={handleSafeSubmit} className="flex flex-col gap-4">
        {mode === 'signup' && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Name
            <input value={name} onChange={(event) => setName(event.target.value)} required className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
          </label>
        )}

        <label className="flex flex-col gap-1 text-sm font-semibold">
          Email
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} required className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          Password
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
        </label>

        {mode === 'signup' && (
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Confirm Password
            <input type="password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} required minLength={8} className="min-h-[48px] rounded-md border border-light-outline-variant px-3 bg-white" />
          </label>
        )}

        <button type="submit" disabled={loading} className="min-h-[48px] rounded-md bg-light-primary text-white font-semibold disabled:opacity-60">
          {loading ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Login'}
        </button>

        <a href="/form" className="min-h-[48px] rounded-md border border-light-outline-variant text-light-primary font-semibold flex items-center justify-center">
          Continue anonymously
        </a>
      </form>
    </main>
  )
}
