const configuredApiUrl = window.__SHUKTA_CONFIG__?.API_URL
  || import.meta.env.VITE_API_URL

const isProductionBrowser = window.location.protocol === 'https:'
const apiUrlFromConfig = configuredApiUrl?.trim()
const usableApiUrl = apiUrlFromConfig
  && !(isProductionBrowser && /^https?:\/\/localhost(?::\d+)?/i.test(apiUrlFromConfig))
  ? apiUrlFromConfig
  : (isProductionBrowser ? 'https://shukta-api.onrender.com/api' : 'http://localhost:8000/api')

const normalizedApiUrl = usableApiUrl.replace(/\/+$/, '')
export const API_URL = /\/api$/i.test(normalizedApiUrl)
  ? normalizedApiUrl
  : `${normalizedApiUrl}/api`

export async function apiFetch(path, options = {}) {
  const token = sessionStorage.getItem('shukta_auth_token')
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const validationMessages = Object.values(data?.errors || {}).flat()
    const message = validationMessages.length
      ? `${data?.message || 'Please review the form.'} ${validationMessages.join(' ')}`
      : data?.message || 'The request could not be completed.'
    throw new Error(message)
  }

  return data
}
