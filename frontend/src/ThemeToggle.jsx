import { useState } from 'react'
import { applyTheme, getTheme } from './theme'

export default function ThemeToggle() {
  const [theme, setTheme] = useState(getTheme)

  const toggleTheme = () => {
    setTheme(applyTheme(theme === 'dark' ? 'light' : 'dark'))
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="fixed bottom-4 right-4 z-[60] w-12 h-12 flex items-center justify-center rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface shadow-lg"
      aria-label="Toggle light and dark mode"
    >
      <span className="material-symbols-outlined text-[20px]">{theme === 'dark' ? 'light_mode' : 'dark_mode'}</span>
    </button>
  )
}
