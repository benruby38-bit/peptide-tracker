import { useState } from 'react'
import { addPeptide } from '../api'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const empty = { name: '', total_mg: '', dose_mg: '', scheduled_days: [] }

export default function AddPeptideView({ onAdded }) {
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)

  function set(key, val) { setForm(f => ({ ...f, [key]: val })) }

  function toggleDay(day) {
    setForm(f => ({
      ...f,
      scheduled_days: f.scheduled_days.includes(day)
        ? f.scheduled_days.filter(d => d !== day)
        : [...f.scheduled_days, day]
    }))
  }

  function selectAll() {
    setForm(f => ({ ...f, scheduled_days: f.scheduled_days.length === 7 ? [] : [...DAYS] }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.name.trim()) return alert('Enter a peptide name')
    if (!form.total_mg || parseFloat(form.total_mg) <= 0) return alert('Enter total mg')
    if (!form.dose_mg  || parseFloat(form.dose_mg)  <= 0) return alert('Enter dose mg')
    if (parseFloat(form.dose_mg) > parseFloat(form.total_mg)) return alert('Dose cannot exceed total')
    if (!form.scheduled_days.length) return alert('Select at least one day')

    setSaving(true)
    try {
      await addPeptide({
        name: form.name.trim(),
        total_mg: parseFloat(form.total_mg),
        dose_mg: parseFloat(form.dose_mg),
        scheduled_days: form.scheduled_days
      })
      setForm(empty)
      onAdded()
    } catch (e) {
      alert(e.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="section-title">New Peptide</div>
      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Name</label>
            <input
              className="form-input"
              placeholder="e.g. BPC-157"
              value={form.name}
              onChange={e => set('name', e.target.value)}
              autoCapitalize="words"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Total amount (mg)</label>
            <input
              className="form-input"
              type="number"
              inputMode="decimal"
              step="0.001"
              min="0.001"
              placeholder="e.g. 5"
              value={form.total_mg}
              onChange={e => set('total_mg', e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Dose per injection (mg)</label>
            <input
              className="form-input"
              type="number"
              inputMode="decimal"
              step="0.001"
              min="0.001"
              placeholder="e.g. 0.25"
              value={form.dose_mg}
              onChange={e => set('dose_mg', e.target.value)}
            />
            {form.total_mg && form.dose_mg && parseFloat(form.dose_mg) > 0 && (
              <div style={{ fontSize: '0.78rem', color: 'var(--muted)', marginTop: 6 }}>
                ≈ {Math.floor(parseFloat(form.total_mg) / parseFloat(form.dose_mg))} doses total
              </div>
            )}
          </div>

          <div className="form-group">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7 }}>
              <label className="form-label" style={{ margin: 0 }}>Scheduled days</label>
              <button
                type="button"
                onClick={selectAll}
                style={{ background: 'none', border: 'none', color: 'var(--accent)', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
              >
                {form.scheduled_days.length === 7 ? 'Clear all' : 'Select all'}
              </button>
            </div>
            <div className="day-grid">
              {DAYS.map(day => (
                <div
                  key={day}
                  className={`day-chip${form.scheduled_days.includes(day) ? ' selected' : ''}`}
                  onClick={() => toggleDay(day)}
                >
                  {day.slice(0, 3)}
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-full"
            disabled={saving}
          >
            {saving ? 'Adding…' : 'Add Peptide'}
          </button>
        </form>
      </div>
    </div>
  )
}
