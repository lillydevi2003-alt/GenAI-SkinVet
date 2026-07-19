import React, { useState, useEffect } from 'react'
import { Search, Eye, Trash2, ShieldAlert, ArrowLeft, Printer, RefreshCw } from 'lucide-react'

export default function History({ selectedRecordId, setSelectedRecordId }) {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterAnimal, setFilterAnimal] = useState('All')
  const [inspectRecord, setInspectRecord] = useState(null)

  useEffect(() => {
    fetchRecords()
  }, [])

  // If a record is selected externally (e.g. from Dashboard), load it
  useEffect(() => {
    if (selectedRecordId && records.length > 0) {
      const rec = records.find(r => r.id === selectedRecordId)
      if (rec) {
        setInspectRecord(rec)
      }
    }
  }, [selectedRecordId, records])

  const fetchRecords = async () => {
    try {
      const response = await fetch('/api/records')
      if (response.ok) {
        const data = await response.json()
        setRecords(data)
      }
    } catch (err) {
      print("Failed to fetch history records:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (e, recordId) => {
    e.stopPropagation() // Prevent modal open if row clicked
    if (!window.confirm("Are you sure you want to delete this diagnosis record? This will also remove the image file.")) return

    try {
      const response = await fetch(`/api/records/${recordId}`, {
        method: 'DELETE'
      })
      if (response.ok) {
        setRecords(records.filter(r => r.id !== recordId))
        if (inspectRecord && inspectRecord.id === recordId) {
          setInspectRecord(null)
          setSelectedRecordId(null)
        }
      }
    } catch (err) {
      print("Delete record failed:", err)
    }
  }

  const handleInspect = (record) => {
    setInspectRecord(record)
  }

  const handleBackToList = () => {
    setInspectRecord(null)
    setSelectedRecordId(null)
  }

  // Parse markdown for advice panel
  const formatRecommendation = (text) => {
    if (!text) return ''
    return text.split('\n').map((line, idx) => {
      let trimmed = line.trim()
      if (trimmed.startsWith('###')) {
        return <h3 key={idx}>{trimmed.replace('###', '')}</h3>
      }
      if (trimmed.startsWith('### Danger Level:')) {
        return <h3 key={idx} style={{ color: 'var(--status-high)' }}>{trimmed.replace('###', '')}</h3>
      }
      if (trimmed.startsWith('1.') || trimmed.startsWith('2.') || trimmed.startsWith('3.') || trimmed.startsWith('4.') || trimmed.startsWith('5.') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
        let content = trimmed.replace(/^\d+\.\s+|^-\s+|^\*\s+/, '')
        let match = content.match(/\*\*(.*?)\*\*/)
        if (match) {
          const parts = content.split(/\*\*(.*?)\*\*/)
          return (
            <li key={idx}>
              {parts[0]}<strong>{parts[1]}</strong>{parts[2]}
            </li>
          )
        }
        return <li key={idx}>{content}</li>
      }
      if (trimmed === '') return <div key={idx} style={{ height: '10px' }}></div>
      return <p key={idx}>{trimmed}</p>
    })
  }

  // Filter records
  const filteredRecords = records.filter(rec => {
    const matchesSearch = rec.disease_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          rec.animal_type.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesAnimal = filterAnimal === 'All' || rec.animal_type === filterAnimal
    return matchesSearch && matchesAnimal
  })

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
      </div>
    )
  }

  return (
    <div>
      <div className="dashboard-header">
        <div className="header-title">
          <h1>Diagnosis Records</h1>
          <p>Browse, review, and print past cattle and goat skin diagnostic reports.</p>
        </div>
      </div>

      {!inspectRecord ? (
        /* Record List View */
        <div className="glass-card">
          <div className="history-filter-bar">
            <div style={{ display: 'flex', gap: '12px' }}>
              <input 
                type="text" 
                className="search-input"
                placeholder="Search disease or animal..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
              <select 
                className="search-input" 
                style={{ width: '120px' }}
                value={filterAnimal}
                onChange={(e) => setFilterAnimal(e.target.value)}
              >
                <option value="All">All Animals</option>
                <option value="Cow">🐄 Cows</option>
                <option value="Goat">🐐 Goats</option>
              </select>
            </div>
            <button className="btn btn-secondary" onClick={fetchRecords}>
              <RefreshCw size={16} />
              <span>Refresh</span>
            </button>
          </div>

          {filteredRecords.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
              <ShieldAlert size={40} style={{ marginBottom: '12px' }} />
              <p>No diagnostics matching the filter found.</p>
            </div>
          ) : (
            <div className="history-table-container">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>Photo</th>
                    <th>Animal</th>
                    <th>Diagnosed Condition</th>
                    <th>Confidence</th>
                    <th>Date & Time</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((rec) => (
                    <tr key={rec.id} style={{ cursor: 'pointer' }} onClick={() => handleInspect(rec)}>
                      <td>
                        <img src={rec.image_path} alt="Thumbnail" className="history-thumb" />
                      </td>
                      <td>
                        <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {rec.animal_type === 'Cow' ? '🐄 Cow' : '🐐 Goat'}
                        </span>
                      </td>
                      <td>
                        <span style={{ fontWeight: 600 }}>{rec.disease_name}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div className="gauge-track" style={{ width: '70px', height: '6px' }}>
                            <div className="gauge-fill" style={{ width: `${rec.confidence}%` }}></div>
                          </div>
                          <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>{rec.confidence}%</span>
                        </div>
                      </td>
                      <td>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                          {new Date(rec.created_at).toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={() => handleInspect(rec)}
                          >
                            <Eye size={14} />
                            <span>View</span>
                          </button>
                          <button 
                            className="btn btn-danger" 
                            style={{ padding: '6px 12px', fontSize: '0.8rem' }}
                            onClick={(e) => handleDelete(e, rec.id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* Inspect Record Detail View */
        <div className="glass-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '24px' }}>
            <button className="btn btn-secondary" onClick={handleBackToList}>
              <ArrowLeft size={16} />
              <span>Back to Logs</span>
            </button>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-secondary" onClick={() => window.print()}>
                <Printer size={18} />
                <span>Print Report</span>
              </button>
              <button className="btn btn-danger" onClick={(e) => { handleDelete(e, inspectRecord.id); handleBackToList(); }}>
                <Trash2 size={18} />
                <span>Delete Log</span>
              </button>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <span className="logo-tag" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontSize: '0.75rem' }}>
              HISTORICAL RECORD #{inspectRecord.id}
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', marginTop: '6px' }}>
              {inspectRecord.disease_name}
            </h2>
          </div>

          <div className="report-layout">
            <div>
              <img 
                src={inspectRecord.image_path} 
                alt="Diagnosis image" 
                style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--border-color)', objectFit: 'cover', maxHeight: '300px' }} 
              />
              
              <div className="gauge-container">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-muted)' }}>
                  <span>Confidence Level</span>
                  <strong style={{ color: 'white' }}>{inspectRecord.confidence}%</strong>
                </div>
                <div className="gauge-track">
                  <div className="gauge-fill" style={{ width: `${inspectRecord.confidence}%` }}></div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '16px' }}>
                <div className="glass-card" style={{ padding: '12px', background: 'rgba(255, 255, 255, 0.01)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Animal Type</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 600, marginTop: '4px' }}>
                    {inspectRecord.animal_type === 'Cow' ? '🐄 Cow' : '🐐 Goat'}
                  </div>
                </div>
                <div className="glass-card" style={{ padding: '12px', background: 'rgba(255, 255, 255, 0.01)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Analyzed At</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, marginTop: '8px' }}>
                    {new Date(inspectRecord.created_at).toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Key Features Pill Badges */}
              {inspectRecord.key_features && (
                <div className="glass-card" style={{ padding: '16px', background: 'rgba(255, 255, 255, 0.01)', marginTop: '16px', textAlign: 'left' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Key Features Detected
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {inspectRecord.key_features.split(',').map((feat, idx) => (
                      <span key={idx} className="badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#a78bfa', borderColor: 'rgba(139, 92, 246, 0.25)', border: '1px solid', padding: '6px 12px', borderRadius: '20px', textTransform: 'none' }}>
                        🔍 {feat.trim()}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="advice-panel">
              {formatRecommendation(inspectRecord.recommendation)}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
