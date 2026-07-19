import React, { useState, useEffect } from 'react'
import { LayoutDashboard, Users, HeartPulse, Activity, ShieldAlert, ChevronRight, Stethoscope } from 'lucide-react'

export default function Dashboard({ setActiveTab, onSelectRecord }) {
  const [stats, setStats] = useState({
    total_cases: 0,
    lumpy_cases: 0,
    healthy_cases: 0,
    disease_distribution: {},
    average_confidence: 0,
    recent_cases: []
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats')
      if (response.ok) {
        const data = await response.json()
        setStats(data)
      }
    } catch (error) {
      print("Failed to fetch dashboard stats:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleInspectCase = (caseItem) => {
    // Navigate to diagnosis history, or set active tab to history with a selected item
    onSelectRecord(caseItem.id)
    setActiveTab('history')
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '60vh' }}>
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
      </div>
    )
  }

  // Calculate highest disease frequency
  const maxDiseaseCount = Math.max(...Object.values(stats.disease_distribution), 1)

  return (
    <div>
      <div className="dashboard-header">
        <div className="header-title">
          <h1>Framework Overview</h1>
          <p>Real-time analytics and telemetry for cow skin disease (Lumpy Skin Disease).</p>
        </div>
        <button className="btn btn-primary" onClick={() => setActiveTab('diagnosis')}>
          <Stethoscope size={18} />
          <span>New Diagnosis</span>
        </button>
      </div>

      {/* Stats Counter Grid */}
      <div className="stats-grid">
        <div className="glass-card stat-card">
          <div className="stat-icon blue">
            <Activity size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.total_cases}</span>
            <span className="stat-label">Total Cases</span>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon green">
            <HeartPulse size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">
              {stats.lumpy_cases} / {stats.healthy_cases}
            </span>
            <span className="stat-label">Lumpy / Healthy</span>
          </div>
        </div>

        <div className="glass-card stat-card">
          <div className="stat-icon purple">
            <Users size={24} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.average_confidence}%</span>
            <span className="stat-label">Avg Confidence</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Disease Prevalence Chart (custom SVG Bar Chart) */}
        <div className="glass-card chart-card">
          <h2>Disease Prevalence Breakdown</h2>
          {Object.keys(stats.disease_distribution).length === 0 || stats.total_cases === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 0', color: 'var(--text-muted)' }}>
              <ShieldAlert size={40} style={{ marginBottom: '12px' }} />
              <p>No records found in database. Complete a diagnosis to generate statistics.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              {Object.entries(stats.disease_distribution).map(([disease, count]) => {
                const percentage = (count / stats.total_cases) * 100
                const relativeWidth = (count / maxDiseaseCount) * 100
                
                let barColor = 'var(--color-primary)'
                if (disease === 'Lumpy Skin Disease') barColor = 'var(--status-high)'
                if (disease === 'Healthy Skin') barColor = 'var(--status-low)'
                if (disease === 'Mange / Scabies') barColor = 'var(--color-accent)'
                if (disease === 'Ringworm') barColor = 'var(--status-medium)'

                return (
                  <div key={disease}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px', fontSize: '0.9rem' }}>
                      <span style={{ fontWeight: 500 }}>{disease}</span>
                      <span style={{ color: 'var(--text-muted)' }}>
                        <strong>{count}</strong> cases ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="gauge-track" style={{ height: '14px', borderRadius: '6px' }}>
                      <div 
                        className="gauge-fill" 
                        style={{ 
                          width: `${relativeWidth}%`, 
                          background: barColor, 
                          height: '100%',
                          borderRadius: '6px'
                        }}
                      ></div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Recent Diagnoses List */}
        <div className="glass-card list-card">
          <h2>Recent Diagnostics Logs</h2>
          {stats.recent_cases.length === 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 0', color: 'var(--text-muted)', textAlign: 'center' }}>
              <p>No diagnostics processed recently.</p>
              <button 
                className="btn btn-secondary" 
                style={{ marginTop: '12px', padding: '8px 16px', fontSize: '0.85rem' }}
                onClick={() => setActiveTab('diagnosis')}
              >
                Start Diagnosis
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {stats.recent_cases.map((c) => (
                <div 
                  key={c.id} 
                  className="glass-card" 
                  style={{ 
                    padding: '12px 16px', 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    cursor: 'pointer',
                    background: 'rgba(255, 255, 255, 0.01)'
                  }}
                  onClick={() => handleInspectCase(c)}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span>{c.animal_type === 'Cow' ? '🐄' : '🐐'}</span>
                      <span>{c.disease_name}</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                      Confidence: <strong>{c.confidence}%</strong> • {new Date(c.created_at).toLocaleDateString()}
                    </div>
                  </div>
                  <ChevronRight size={16} style={{ color: 'var(--text-dim)' }} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
