import { useState, useEffect } from 'react'
import { getPeptides, deletePeptide } from '../api'

const DAY_SHORT = { Monday:'Mon', Tuesday:'Tue', Wednesday:'Wed', Thursday:'Thu', Friday:'Fri', Saturday:'Sat', Sunday:'Sun' }

export default function InventoryView() {
  const [peptides, setPeptides] = useState([])
  const [loading, setLoading] = useState(true)

  async function load() {
    try {
      setPeptides(await getPeptides())
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function handleDelete(id, name) {
    if (!window.confirm(`Delete ${name}?\nThis will also remove all dose history for it.`)) return
    await deletePeptide(id)
    await load()
  }

  if (loading) return <div className="loading">Loading…</div>

  return (
    <div>
      <div className="section-title">
        {peptides.length} Peptide{peptides.length !== 1 ? 's' : ''}
      </div>

      {peptides.length === 0 ? (
        <div className="empty">No peptides yet.<br />Tap Add to get started.</div>
      ) : (
        peptides.map(p => {
          const pct = Math.max(0, Math.min(100, (p.remaining_mg / p.total_mg) * 100))
          const dosesLeft = Math.floor(p.remaining_mg / p.dose_mg)
          const days = (() => { try { return JSON.parse(p.scheduled_days) } catch { return [] } })()
          const colorClass = pct < 20 ? 'low' : pct < 40 ? 'mid' : ''

          return (
            <div key={p.id} className="card">
              <div className="row" style={{ marginBottom: 2 }}>
                <div className="card-title">{p.name}</div>
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={() => handleDelete(p.id, p.name)}
                >
                  Delete
                </button>
              </div>

              <div className="progress-wrap">
                <div className={`progress-fill ${colorClass}`} style={{ width: `${pct}%` }} />
              </div>

              <div className="stats-row">
                <div className="stat">
                  <span className="stat-val">{p.remaining_mg.toFixed(2)}</span>
                  <span className="stat-label">mg left</span>
                </div>
                <div className="stat">
                  <span className="stat-val">{dosesLeft}</span>
                  <span className="stat-label">doses left</span>
                </div>
                <div className="stat">
                  <span className="stat-val">{p.dose_mg}</span>
                  <span className="stat-label">mg/dose</span>
                </div>
                <div className="stat">
                  <span className="stat-val">{Math.round(pct)}%</span>
                  <span className="stat-label">remaining</span>
                </div>
              </div>

              <div className="schedule-chips">
                {days.map(d => (
                  <span key={d} className="sched-chip">{DAY_SHORT[d] || d}</span>
                ))}
              </div>
            </div>
          )
        })
      )}
    </div>
  )
}
