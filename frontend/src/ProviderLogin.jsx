import { useState } from 'react'
import { apiFetch } from './api'

export default function ProviderLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showExitToast, setShowExitToast] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleQuickExit = () => {
    setShowExitToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const result = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })

      if (result.user.role === 'reporter') {
        throw new Error('This login is for authorized staff only.')
      }

      sessionStorage.setItem('shukta_auth_token', result.token)
      sessionStorage.setItem('shukta_auth_user', JSON.stringify(result.user))

      if (result.user.role === 'super_admin' || result.user.role === 'admin') {
        window.location.href = '/admin'
      } else {
        window.location.href = '/provider'
      }
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-light-surface text-light-on-surface relative">
      
      {showExitToast && (
        <div className="fixed top-16 right-6 z-50 px-4 py-2 rounded-full bg-light-inverse-surface text-white font-semibold text-sm shadow-lg">
          Exiting securely...
        </div>
      )}

      {/* Left Column: Calming Illustration (Hidden on Mobile) */}
      <aside className="hidden lg:flex flex-col justify-between p-8 bg-light-surface-container-low border-r border-light-outline-variant">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-light-secondary text-[24px]">menu_book</span>
          <span className="text-xl font-semibold text-light-on-surface">Wellness Journal</span>
        </div>

        <div className="max-w-md mx-auto flex flex-col gap-6 text-center">
          <div className="w-full h-64 bg-light-surface-container flex items-center justify-center rounded-2xl border border-light-outline-variant">
            <span className="text-light-secondary font-medium">Calming Illustration Placeholder</span>
          </div>
          <h2 className="text-2xl font-bold text-light-on-surface">Supporting women safely.</h2>
          <p className="text-sm text-light-on-surface-variant">
            Authorized NGO staff and administrators can access their secure case dashboard here.
          </p>
        </div>

        <div className="text-xs text-light-outline">
          Wellness Journal Provider Portal
        </div>
      </aside>

      {/* Right Column: Login Form */}
      <main className="flex flex-col justify-center px-6 lg:px-16 py-12">
        <div className="w-full max-w-sm mx-auto flex flex-col gap-6">
          
          <div className="flex lg:hidden items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-light-secondary text-[24px]">menu_book</span>
              <span className="text-lg font-semibold">Wellness Journal</span>
            </div>
          </div>

          <div className="flex justify-between items-start">
            <div>
              <h1 className="text-2xl font-bold text-light-on-surface">Provider Login</h1>
              <p className="text-sm text-light-on-surface-variant mt-1">For authorized NGO staff only.</p>
            </div>
            <button onClick={handleQuickExit} className="flex items-center gap-1 min-h-[48px] px-3 rounded-md border border-light-outline hover:bg-gray-50">
              <span className="material-symbols-outlined text-[18px]">close</span>
              <span className="text-sm font-semibold">Quick Exit</span>
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-light-error-container text-light-on-error-container text-sm font-semibold">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            {/* Email */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-light-on-surface">Email Address</label>
              <input 
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full min-h-[48px] px-4 py-3 rounded-md border border-light-outline-variant bg-white focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary"
              />
            </div>

            {/* Password */}
            <div className="flex flex-col gap-1">
              <label className="text-sm font-semibold text-light-on-surface">Password</label>
              <div className="relative">
                <input 
                  type={showPassword ? 'text' : 'password'} 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full min-h-[48px] pl-4 pr-12 py-3 rounded-md border border-light-outline-variant bg-white focus:outline-none focus:border-light-primary focus:ring-2 focus:ring-light-primary"
                />
                <button 
                  type="button" 
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center text-light-outline hover:text-light-on-surface"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
            </div>

            {/* Submit */}
            <button 
              type="submit" 
              disabled={loading}
              className="w-full min-h-[48px] flex items-center justify-center px-6 py-3 mt-2 rounded-md bg-light-primary text-white font-semibold hover:bg-light-primary-container transition-colors disabled:opacity-70"
            >
              {loading ? 'Authenticating...' : 'Log In'}
            </button>
          </form>

          <p className="text-center text-sm mt-4">
            <a href="/" className="text-light-primary hover:underline">← Back to Public Form</a>
          </p>
        </div>
      </main>
    </div>
  )
}
