import { useState, useEffect, useMemo } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:5000'

const STATUS_OPTIONS = ['pending', 'in progress', 'ready to test', 'done', 'archive']

function App() {
  const [records, setRecords] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [form, setForm] = useState({ name: '', category: '', status: '', description: '' })
  const [loading, setLoading] = useState(true)
  const [saveStatus, setSaveStatus] = useState(null)

  // Load records from API on startup
  useEffect(() => {
    fetch(`${API_BASE}/api/records`)
      .then((res) => res.ok ? res.json() : Promise.reject(res))
      .then((data) => {
        setRecords(Array.isArray(data) ? data : [])
      })
      .catch(() => setRecords([]))
      .finally(() => setLoading(false))
  }, [])

  // Sync form to selected record (controlled inputs source)
  const selectedRecord = useMemo(
    () => records.find((r) => r.id === selectedId),
    [records, selectedId]
  )
  useEffect(() => {
    if (selectedRecord) {
      setForm({
        name: selectedRecord.name ?? '',
        category: selectedRecord.category ?? '',
        status: selectedRecord.status ?? '',
        description: selectedRecord.description ?? '',
      })
    }
  }, [selectedId, records])

  // Derived: total records
  const totalRecords = records.length
  // Derived: number of selected records (0 or 1)
  const selectedCount = selectedId != null ? 1 : 0
  // Derived: records by status (grouped summary)
  const recordsByStatus = useMemo(() => {
    const map = {}
    records.forEach((r) => {
      const s = r.status ?? 'Unknown'
      map[s] = (map[s] ?? 0) + 1
    })
    return map
  }, [records])

  const handleSelectRow = (id) => setSelectedId(id)
  const handleFormChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleSave = () => {
    if (selectedId == null) return
    setSaveStatus(null)
    const body = {
      id: selectedId,
      name: form.name,
      category: form.category,
      status: form.status,
      description: form.description,
    }
    fetch(`${API_BASE}/api/records/${selectedId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((updated) => {
        const id = Number(updated?.id ?? selectedId)
        const normalized = {
          id,
          name: String(updated?.name ?? ''),
          category: String(updated?.category ?? ''),
          status: String(updated?.status ?? ''),
          description: String(updated?.description ?? ''),
        }
        setRecords((prev) =>
          prev.map((r) => (Number(r.id) === id ? normalized : r))
        )
        setSaveStatus('Saved')
      })
      .catch(() => setSaveStatus('Error saving'))
  }

  if (loading) {
    return (
      <div className="app">
        <h1>Record Manager</h1>
        <p>Loading records…</p>
      </div>
    )
  }

  return (
    <div className="app">
      <h1>Record Manager</h1>

      <section className="stats">
        <span>Total records: <strong>{totalRecords}</strong></span>
        <span>Selected: <strong>{selectedCount}</strong></span>
        <span className="by-status">
          By status:{' '}
          {Object.entries(recordsByStatus).map(([status, count], i) => (
            <span key={status}>{i > 0 ? ', ' : ''}<strong>{status}</strong>: {count}</span>
          ))}
        </span>
      </section>

      <div className="main">
        <section className="list-section">
          <div className="list-wrap">
            <table className="record-table">
              <thead>
                <tr>
                  <th>Id</th>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr
                    key={r.id}
                    className={selectedId === r.id ? 'selected' : ''}
                    onClick={() => handleSelectRow(r.id)}
                  >
                    <td>{r.id}</td>
                    <td>{r.name}</td>
                    <td>{r.category}</td>
                    <td>{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="detail-section">
          {selectedRecord ? (
            <>
              <h2>Detail</h2>
              <div className="detail-form">
                <label>
                  Name
                  <input
                    value={form.name}
                    onChange={(e) => handleFormChange('name', e.target.value)}
                  />
                </label>
                <label>
                  Category
                  <input
                    value={form.category}
                    onChange={(e) => handleFormChange('category', e.target.value)}
                  />
                </label>
                <label>
                  Status
                  <select
                    value={form.status}
                    onChange={(e) => handleFormChange('status', e.target.value)}
                  >
                    {form.status && !STATUS_OPTIONS.includes(form.status) && (
                      <option value={form.status}>{form.status}</option>
                    )}
                    {STATUS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Description
                  <textarea
                    value={form.description}
                    onChange={(e) => handleFormChange('description', e.target.value)}
                    rows={4}
                  />
                </label>
                <button type="button" className="save-btn" onClick={handleSave}>
                  Save
                </button>
                {saveStatus && <span className="save-status">{saveStatus}</span>}
              </div>
            </>
          ) : (
            <p className="hint">Select a row to view and edit details.</p>
          )}
        </section>
      </div>
    </div>
  )
}

export default App
