import React, { useState, useEffect } from 'react'
import { Save, ShieldCheck, Eye, EyeOff, Server, HardDrive, KeyRound, CheckCircle } from 'lucide-react'

export default function Settings() {
  const [apiKey, setApiKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [saveStatus, setSaveStatus] = useState('')
  const [systemInfo, setSystemInfo] = useState({
    backend: 'Checking...',
    model: 'Active (PyTorch CNN)',
    database: '0 records',
    genAI: 'Disabled'
  })

  useEffect(() => {
    loadSettings()
    fetchSystemStatus()
  }, [])

  const loadSettings = async () => {
    try {
      const response = await fetch('/api/settings')
      if (response.ok) {
        const data = await response.json()
        setApiKey(data.gemini_api_key || '')
        if (data.gemini_api_key) {
          setSystemInfo(prev => ({ ...prev, genAI: 'Active (Gemini 2.5 Flash)' }))
        }
      }
    } catch (err) {
      print("Failed to load settings:", err)
    }
  }

  const fetchSystemStatus = async () => {
    try {
      const response = await fetch('/api/stats')
      if (response.ok) {
        const data = await response.json()
        setSystemInfo(prev => ({
          ...prev,
          backend: 'Online',
          database: `${data.total_cases} records`
        }))
      } else {
        setSystemInfo(prev => ({ ...prev, backend: 'Degraded' }))
      }
    } catch (err) {
      setSystemInfo(prev => ({ ...prev, backend: 'Offline' }))
    }
  }

  const handleSaveSettings = async (e) => {
    e.preventDefault()
    setSaveStatus('Saving...')

    try {
      const response = await fetch(`/api/settings?key=gemini_api_key&value=${encodeURIComponent(apiKey)}`, {
        method: 'POST'
      })

      if (response.ok) {
        setSaveStatus('Settings saved successfully!')
        setSystemInfo(prev => ({
          ...prev,
          genAI: apiKey.trim() ? 'Active (Gemini 2.5 Flash)' : 'Disabled'
        }))
        setTimeout(() => setSaveStatus(''), 3000)
      } else {
        setSaveStatus('Failed to save settings.')
      }
    } catch (err) {
      setSaveStatus('Network error occurred.')
    }
  }

  return (
    <div>
      <div className="dashboard-header">
        <div className="header-title">
          <h1>System Settings</h1>
          <p>Configure GenAI-SkinVet framework components, API credentials, and monitor telemetry status.</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '24px' }}>
        {/* Credentials Form */}
        <div className="glass-card">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <KeyRound size={20} style={{ color: 'var(--color-primary)' }} />
            <span>Generative AI Credentials</span>
          </h2>

          <form onSubmit={handleSaveSettings} className="settings-form">
            <div className="form-group">
              <label htmlFor="gemini-key">Google Gemini API Key</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <input 
                  id="gemini-key"
                  type={showKey ? 'text' : 'password'}
                  className="form-control"
                  style={{ width: '100%', paddingRight: '44px' }}
                  placeholder="Enter AIzaSy..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <button 
                  type="button"
                  style={{ position: 'absolute', right: '12px', background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
                  onClick={() => setShowKey(!showKey)}
                >
                  {showKey ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
              <p style={{ fontSize: '0.8rem', color: 'var(--text-dim)', marginTop: '4px' }}>
                This key is used for veterinary chat synthesis and multimodal skin disease verification. If left empty, local PyTorch models and offline chatbot logic will act as fallbacks.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <button type="submit" className="btn btn-primary">
                <Save size={16} />
                <span>Save Configuration</span>
              </button>
              {saveStatus && (
                <span style={{ fontSize: '0.9rem', color: saveStatus.includes('success') ? 'var(--status-low)' : 'var(--status-medium)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <CheckCircle size={16} />
                  <span>{saveStatus}</span>
                </span>
              )}
            </div>
          </form>
        </div>

        {/* Telemetry Status Widget */}
        <div className="glass-card">
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ShieldCheck size={20} style={{ color: 'var(--color-secondary)' }} />
            <span>Framework Telemetry</span>
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.03)', paddingBottom: '10px' }}>
              <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Server size={16} style={{ color: 'var(--color-primary)' }} />
                <span>Backend Gateway</span>
              </span>
              <strong style={{ color: systemInfo.backend === 'Online' ? 'var(--status-low)' : 'var(--status-high)' }}>
                {systemInfo.backend}
              </strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.03)', paddingBottom: '10px' }}>
              <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <ShieldCheck size={16} style={{ color: 'var(--color-secondary)' }} />
                <span>Local DL Classifier</span>
              </span>
              <strong style={{ color: 'white' }}>{systemInfo.model}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.03)', paddingBottom: '10px' }}>
              <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HardDrive size={16} style={{ color: 'var(--color-accent)' }} />
                <span>SQLite DB Logs</span>
              </span>
              <strong style={{ color: 'white' }}>{systemInfo.database}</strong>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '10px' }}>
              <span style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <KeyRound size={16} style={{ color: 'var(--status-medium)' }} />
                <span>GenAI Synthesis</span>
              </span>
              <strong style={{ color: systemInfo.genAI === 'Disabled' ? 'var(--text-dim)' : 'var(--status-low)' }}>
                {systemInfo.genAI}
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
