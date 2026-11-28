export function getTheme() {
  const saved = localStorage.getItem('shukta_theme')
  return saved === 'dark' ? 'dark' : 'light'
}

export function applyTheme(theme) {
  const nextTheme = theme === 'dark' ? 'dark' : 'light'
  document.documentElement.classList.toggle('dark', nextTheme === 'dark')
  localStorage.setItem('shukta_theme', nextTheme)
  return nextTheme
}

export function initializeTheme() {
  return applyTheme(getTheme())
}
