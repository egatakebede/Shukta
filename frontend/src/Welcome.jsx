import { useState } from 'react'
import { getLanguage, setLanguage, t } from './i18n'
import { applyTheme, getTheme } from './theme'

export default function Welcome() {
  const [lang, setLang] = useState(getLanguage)
  const [theme, setTheme] = useState(getTheme)
  const [showLangMenu, setShowLangMenu] = useState(false)
  const [showToast, setShowToast] = useState(false)

  const handleQuickExit = () => {
    setShowToast(true)
    setTimeout(() => {
      window.location.replace('https://www.google.com')
    }, 1000)
  }

  return (
    <div className="min-h-screen w-full max-w-md mx-auto flex flex-col bg-light-surface text-light-on-surface relative">
      
      {/* Quick Exit Toast */}
      {showToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-light-inverse-surface text-light-inverse-on-surface font-semibold text-sm shadow-lg">
          Exiting securely...
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant px-3 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-light-secondary text-xl">📖</span>
          <span className="font-bold text-base text-light-on-surface whitespace-nowrap">{t(lang, 'brand')}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 relative">
          {/* Language Dropdown */}
          <button 
            onClick={() => setShowLangMenu(!showLangMenu)}
            className="flex items-center gap-1 min-h-[48px] px-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container"
          >
            <span className="text-lg">🌐</span>
            <span className="font-semibold text-sm">{lang}</span>
          </button>

          <button
            type="button"
            onClick={() => setTheme(applyTheme(theme === 'dark' ? 'light' : 'dark'))}
            className="w-12 h-12 flex items-center justify-center rounded-md border border-light-outline hover:bg-light-surface-container"
            aria-label="Toggle light and dark mode"
          >
            <span className="material-symbols-outlined text-[20px]">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
          </button>

          {showLangMenu && (
            <div className="absolute right-0 top-14 w-48 rounded-lg bg-white border border-light-outline-variant py-1 z-30 shadow-lg">
              {['EN', 'AM', 'OM'].map((code) => (
                <button 
                  key={code}
                  onClick={() => { setLang(code); setLanguage(code); setShowLangMenu(false); }}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-light-surface-container-low"
                >
                  {code === 'EN' ? 'English' : code === 'AM' ? 'አማርኛ (Amharic)' : 'Afaan Oromo'}
                </button>
              ))}
            </div>
          )}

          {/* Quick Exit */}
          <button 
            onClick={handleQuickExit}
            className="flex items-center gap-1 min-h-[48px] px-2.5 rounded-md border border-light-outline hover:bg-light-surface-container"
          >
            <span className="text-lg">✖</span>
            <span className="font-semibold text-sm whitespace-nowrap">{t(lang, 'exit')}</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col justify-center px-4 py-8 gap-8">
        
        {/* Placeholder for the base64 image */}
        <div className="w-full h-64 bg-light-surface-container-low rounded-2xl flex items-center justify-center border border-light-outline-variant">
          <span className="text-light-secondary text-lg font-medium">Calming Illustration</span>
        </div>

        <div className="text-center">
          <p className="text-sm font-semibold text-light-primary mb-2">Sidama Region</p>
          <h1 className="text-3xl font-bold mb-4 text-light-on-surface">{t(lang, 'title')}</h1>
          <p className="text-base text-light-outline mb-8 leading-relaxed">
            {t(lang, 'subtitle')}
          </p>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-3 mt-auto mb-8">
          <a href="/form" className="w-full py-3.5 bg-light-primary text-light-on-primary rounded-lg font-semibold text-center hover:opacity-90 transition">
            {t(lang, 'report')}
          </a>
          <a href="/reporter-auth" className="w-full py-3.5 text-light-primary font-semibold text-center hover:underline">
            {t(lang, 'staff')}
          </a>
        </div>
      </main>

      {/* Hotline Footer */}
      <div className="bg-light-surface-container py-3 px-4 text-center border-t border-light-outline-variant rounded-t-xl mb-2 mx-4">
        <p className="text-sm text-light-on-surface">
          {t(lang, 'danger')} <a href="tel:7711" className="font-bold text-light-primary underline">7711</a>
        </p>
      </div>
    </div>
  )
}
