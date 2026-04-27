import { useState, useEffect } from 'react'
import { getHistory } from '../api'

function fmt(iso) {
  const d = new Date(iso)
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit'
  })
}

export default function HistoryView() {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getHistory().then(setLogs).finally(() => setLoading(false))
  }, [])

  if (loading) return <div className="loading">Loading…</div>

  // Group by log_date for display
  const grouped = logs.reduce((acc, l) => {
    const key = l.log_date
    if (!acc[key]) acc[key] = []
    acc[key].push(l)
    return acc
  }, {})

  const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a))

  return (
    <div>
      <div className="section-title">{logs.length} doses logged</div>

      {logs.length === 0 ? (
        <div className="empty">No doses logged yet.</div>
      ) : (
        dates.map(date => {
          const label = new Date(date + 'T12:00:00').toLocaleDateString('en-US', {
            weekday: 'long', month: 'short', day: 'numeric'
          })
          return (
            <div key={date}>
              <div className="section-title" style={{ marginTop: 8 }}>{label}</div>
              <div className="card">
                {grouped[date].map(l => (
                  <div key={l.id} className="history-item">
                    <div>
                      <div className="history-name">{l.peptide_name}</div>
                      <div className="history-meta">{fmt(l.dosed_at)}</div>
                    </div>
                    <div className="history-dose">{l.dose_mg} mg</div>
                  </div>
                ))}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
