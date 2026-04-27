const express = require('express')
const path = require('path')
const fs = require('fs')
const { createClient } = require('@libsql/client')

const app = express()
app.use(express.json())

const isProd = process.env.NODE_ENV === 'production'

// Database setup — Turso in production, local SQLite in dev
let dbConfig
if (process.env.TURSO_URL) {
  dbConfig = { url: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN }
} else {
  const dataDir = path.join(__dirname, 'data')
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })
  const dbPath = process.env.DB_PATH || path.join(dataDir, 'peptides.db')
  dbConfig = { url: `file:${dbPath}` }
}

const db = createClient(dbConfig)

async function initDb() {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS peptides (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      total_mg REAL NOT NULL,
      remaining_mg REAL NOT NULL,
      dose_mg REAL NOT NULL,
      scheduled_days TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)
  await db.execute(`
    CREATE TABLE IF NOT EXISTS dose_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      peptide_id INTEGER NOT NULL,
      peptide_name TEXT NOT NULL,
      dose_mg REAL NOT NULL,
      log_date TEXT NOT NULL,
      dosed_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)
}

// ── API routes ────────────────────────────────────────────────────────────────

app.get('/api/peptides', async (req, res) => {
  try {
    const result = await db.execute('SELECT * FROM peptides ORDER BY name')
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/peptides', async (req, res) => {
  const { name, total_mg, dose_mg, scheduled_days } = req.body
  if (!name || !total_mg || !dose_mg || !scheduled_days?.length) {
    return res.status(400).json({ error: 'Missing required fields' })
  }
  try {
    const result = await db.execute({
      sql: `INSERT INTO peptides (name, total_mg, remaining_mg, dose_mg, scheduled_days)
            VALUES (?, ?, ?, ?, ?)`,
      args: [name.trim(), total_mg, total_mg, dose_mg, JSON.stringify(scheduled_days)]
    })
    const row = await db.execute({
      sql: 'SELECT * FROM peptides WHERE id = ?',
      args: [result.lastInsertRowid]
    })
    res.status(201).json(row.rows[0])
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.delete('/api/peptides/:id', async (req, res) => {
  try {
    await db.execute({ sql: 'DELETE FROM dose_logs WHERE peptide_id = ?', args: [req.params.id] })
    await db.execute({ sql: 'DELETE FROM peptides WHERE id = ?', args: [req.params.id] })
    res.json({ success: true })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// Returns peptides scheduled for a given local date + day name, with dosed_today flag
app.get('/api/today', async (req, res) => {
  const { date, day } = req.query
  if (!date || !day) return res.status(400).json({ error: 'Missing date or day' })
  try {
    const all = await db.execute('SELECT * FROM peptides')
    const due = all.rows.filter(p => {
      try { return JSON.parse(p.scheduled_days).includes(day) } catch { return false }
    })
    const result = await Promise.all(due.map(async p => {
      const check = await db.execute({
        sql: 'SELECT id FROM dose_logs WHERE peptide_id = ? AND log_date = ?',
        args: [p.id, date]
      })
      return { ...p, dosed_today: check.rows.length > 0 }
    }))
    res.json(result)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/dose/:peptideId', async (req, res) => {
  const { peptideId } = req.params
  const { date } = req.body
  if (!date) return res.status(400).json({ error: 'Missing date' })
  try {
    const pResult = await db.execute({ sql: 'SELECT * FROM peptides WHERE id = ?', args: [peptideId] })
    if (!pResult.rows.length) return res.status(404).json({ error: 'Peptide not found' })
    const p = pResult.rows[0]

    const existing = await db.execute({
      sql: 'SELECT id FROM dose_logs WHERE peptide_id = ? AND log_date = ?',
      args: [peptideId, date]
    })
    if (existing.rows.length) return res.status(409).json({ error: 'Already dosed today' })

    if (p.remaining_mg < p.dose_mg) return res.status(400).json({ error: 'Insufficient remaining mg' })

    const newRemaining = Math.round((p.remaining_mg - p.dose_mg) * 1000) / 1000

    await db.execute({ sql: 'UPDATE peptides SET remaining_mg = ? WHERE id = ?', args: [newRemaining, peptideId] })
    await db.execute({
      sql: 'INSERT INTO dose_logs (peptide_id, peptide_name, dose_mg, log_date) VALUES (?, ?, ?, ?)',
      args: [peptideId, p.name, p.dose_mg, date]
    })
    res.json({ success: true, remaining_mg: newRemaining })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

app.get('/api/history', async (req, res) => {
  try {
    const result = await db.execute(`
      SELECT dl.id, dl.peptide_id, dl.peptide_name, dl.dose_mg, dl.log_date, dl.dosed_at
      FROM dose_logs dl
      ORDER BY dl.dosed_at DESC
      LIMIT 200
    `)
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── Serve frontend in production ─────────────────────────────────────────────
if (isProd) {
  app.use(express.static(path.join(__dirname, 'client', 'dist')))
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'client', 'dist', 'index.html'))
  })
}

const PORT = process.env.PORT || 3001
initDb()
  .then(() => app.listen(PORT, () => console.log(`Server on http://localhost:${PORT}`)))
  .catch(err => { console.error('DB init failed:', err); process.exit(1) })
