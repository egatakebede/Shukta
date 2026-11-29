import { useState } from 'react'
import { apiFetch } from './api'
import { getLanguage, t } from './i18n'

export default function AcceptInvitation() {
  const [lang] = useState(getLanguage)
  const token = new URLSearchParams(window.location.search).get('token') || ''
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const result = await apiFetch('/auth/accept-invitation', {
        method: 'POST',
        body: JSON.stringify({
          token,
          name,
          password,
          password_confirmation: passwordConfirmation,
        }),
      })

      sessionStorage.setItem('shukta_auth_token', result.token)
      sessionStorage.setItem('shukta_auth_user', JSON.stringify(result.user))
      window.location.href = result.user.role === 'admin' || result.user.role === 'super_admin' ? '/admin' : '/provider'
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-light-surface px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm rounded-lg border border-light-outline-variant bg-white p-6 flex flex-col gap-4">
        <div>
          <h1 className="text-2xl font-bold text-light-on-surface">{t(lang, 'acceptInvitation')}</h1>
          <p className="text-sm text-light-on-surface-variant mt-1">{t(lang, 'acceptInvitationSubtitle')}</p>
        </div>

        {!token && (
          <div className="rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{t(lang, 'invitationMissing')}</div>
        )}

        {error && <div className="rounded-md bg-light-error-container p-3 text-sm text-light-on-error-container">{error}</div>}

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t(lang, 'fullName')}
          <input value={name} onChange={(event) => setName(event.target.value)} required className="min-h-[48px] rounded-md border border-light-outline-variant px-3" />
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t(lang, 'password')}
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} required minLength={8} className="min-h-[48px] rounded-md border border-light-outline-variant px-3" />
        </label>

        <label className="flex flex-col gap-1 text-sm font-semibold">
          {t(lang, 'confirmPassword')}
          <input type="password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} required minLength={8} className="min-h-[48px] rounded-md border border-light-outline-variant px-3" />
        </label>

        <button type="submit" disabled={!token || loading} className="min-h-[48px] rounded-md bg-light-primary text-white font-semibold disabled:opacity-60">
          {loading ? t(lang, 'creatingAccount') : t(lang, 'createAccount')}
        </button>
      </form>
    </main>
  )
}
