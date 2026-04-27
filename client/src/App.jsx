import { useState } from 'react'
import TodayView from './components/TodayView'
import InventoryView from './components/InventoryView'
import HistoryView from './components/HistoryView'
import AddPeptideView from './components/AddPeptideView'

const TABS = [
  { id: 'today',     label: 'Today',     icon: '💉' },
  { id: 'inventory', label: 'Stock',     icon: '🧪' },
  { id: 'history',   label: 'History',   icon: '📋' },
  { id: 'add',       label: 'Add',       icon: '＋' },
]

export default function App() {
  const [tab, setTab] = useState('today')

  return (
    <div className="app">
      <header className="header">
        <span className="header-icon">💊</span>
        <h1>Peptide Tracker</h1>
      </header>

      <main className="main">
        {tab === 'today'     && <TodayView />}
        {tab === 'inventory' && <InventoryView />}
        {tab === 'history'   && <HistoryView />}
        {tab === 'add'       && <AddPeptideView onAdded={() => setTab('inventory')} />}
      </main>

      <nav className="tab-bar">
        {TABS.map(t => (
          <button
            key={t.id}
            className={`tab-btn${tab === t.id ? ' active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span className="tab-icon">{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  )
}
