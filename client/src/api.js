const BASE = import.meta.env.VITE_API_URL || ''

function localDate() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function localDay() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' })
}

async function req(url, opts = {}) {
  const res = await fetch(BASE + url, opts)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `HTTP ${res.status}`)
  }
  return res.json()
}

export const getPeptides = () => req('/api/peptides')

export const addPeptide = (data) => req('/api/peptides', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data)
})

export const deletePeptide = (id) => req(`/api/peptides/${id}`, { method: 'DELETE' })

export const getTodayPeptides = () =>
  req(`/api/today?date=${localDate()}&day=${encodeURIComponent(localDay())}`)

export const logDose = (peptideId) => req(`/api/dose/${peptideId}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ date: localDate() })
})

export const getHistory = () => req('/api/history')
