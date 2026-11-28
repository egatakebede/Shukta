export const API_URL = window.__SHUKTA_CONFIG__?.API_URL
  || import.meta.env.VITE_API_URL
  || 'http://localhost:8000/api'

export async function apiFetch(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const message = data?.message || 'The request could not be completed.'
    throw new Error(message)
  }

  return data
}
