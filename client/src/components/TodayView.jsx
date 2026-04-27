import { useState, useEffect } from 'react'
import { getTodayPeptides, logDose } from '../api'

export default function TodayView() {
  const [peptides, setPeptides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [dosing, setDosing] = useState(null)

  const now = new Date()
  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric'
  })

  async function load() {
    try {
      setError(null)
      const data = await getTodayPeptides()
      setPeptides(data)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  async function handleDose(id) {
    setDosing(id)
    try {
      await logDose(id)
      await load()
    } catch (e) {
      alert(e.message)
    } finally {
      setDosing(null)
    }
  }

  if (loading) return <div className="loading">Loading…</div>
  if (error)   return <div className="empty">⚠️ {error}</div>

  return (
    <div>
      <div className="section-title">{dateLabel}</div>

      {peptides.length === 0 ? (
        <div className="empty">
          No peptides scheduled for today.<br />
          Add some from the Add tab.
        </div>
      ) : (
        peptides.map(p => {
          const outOfStock = p.remaining_mg < p.dose_mg
          return (
            <div key={p.id} className="card">
              <div className="row" style={{ marginBottom: 8 }}>
                <div>
                  <div className="card-title">{p.name}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 2 }}>
                    {p.dose_mg} mg dose · {p.remaining_mg.toFixed(2)} mg left
                  </div>
                </div>
                {p.dosed_today
                  ? <span className="badge badge-done">Done</span>
                  : outOfStock
                    ? <span className="badge badge-empty">Out</span>
                    : <span className="badge badge-pending">Due</span>
                }
              </div>
              <button
                className="btn btn-primary btn-full"
                disabled={p.dosed_today || outOfStock || dosing === p.id}
                onClick={() => handleDose(p.id)}
              >
                {dosing === p.id
                  ? 'Logging…'
                  : p.dosed_today
                    ? '✓ Dosed Today'
                    : outOfStock
                      ? 'Out of Stock'
                      : 'Log Dose'}
              </button>
            </div>
          )
        })
      )}
    </div>
  )
}
