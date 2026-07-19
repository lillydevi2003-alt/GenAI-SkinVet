import React, { useState } from 'react'
import { UploadCloud, X, Award, ShieldAlert, Sparkles, Printer, RefreshCw } from 'lucide-react'

export default function Diagnosis({ setActiveTab, setPrefilledPrompt }) {
  const [animalType, setAnimalType] = useState('Cow')
  const [selectedFile, setSelectedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [report, setReport] = useState(null)
  const [error, setError] = useState('')

  const handleFileChange = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select an image file (PNG, JPG, JPEG).')
        return
      }
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
      setError('')
      setReport(null)
    }
  }

  const handleDragOver = (e) => {
    e.preventDefault()
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) {
      if (!file.type.startsWith('image/')) {
        setError('Please select an image file.')
        return
      }
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
      setError('')
      setReport(null)
    }
  }

  const handleRemoveImage = () => {
    setSelectedFile(null)
    setPreviewUrl('')
    setReport(null)
    setError('')
  }

  const runDiagnosis = async () => {
    if (!selectedFile) return

    setLoading(true)
    setProgress(15)
    setError('')

    // Simulate scanning progress steps
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) {
          clearInterval(interval)
          return 90
        }
        return prev + 15
      })
    }, 300)

    try {
      const formData = new FormData()
      formData.append('animal_type', animalType)
      formData.append('file', selectedFile)

      const response = await fetch('/api/predict', {
        method: 'POST',
        body: formData
      })

      clearInterval(interval)
      setProgress(100)

      if (response.ok) {
        const data = await response.json()
        // Wait a small moment for visual satisfying completion
        setTimeout(() => {
          setReport(data)
          setLoading(false)
        }, 400)
      } else {
        const errData = await response.json()
        setError(errData.detail || 'Diagnosis failed. Please check backend connection.')
        setLoading(false)
      }
    } catch (err) {
      clearInterval(interval)
      setError('Network error. Is the FastAPI server running?')
      setLoading(false)
    }
  }

  const handleReset = () => {
    handleRemoveImage()
  }

  // Parse markdown bold and list formatting for simple presentation
  const formatRecommendation = (text) => {
    if (!text) return ''
    return text.split('\n').map((line, idx) => {
      let trimmed = line.trim()
      
      // Headers
      if (trimmed.startsWith('###')) {
        return <h3 key={idx}>{trimmed.replace('###', '')}</h3>
      }
      // Danger label highlight
      if (trimmed.startsWith('### Danger Level:')) {
        return <h3 key={idx} style={{ color: 'var(--status-high)' }}>{trimmed.replace('###', '')}</h3>
      }
      // Bullet list items
      if (trimmed.startsWith('1.') || trimmed.startsWith('2.') || trimmed.startsWith('3.') || trimmed.startsWith('4.') || trimmed.startsWith('5.') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
        let content = trimmed.replace(/^\d+\.\s+|^-\s+|^\*\s+/, '')
        // Highlight bold in line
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
      
      // Normal paragraph
      if (trimmed === '') return <div key={idx} style={{ height: '10px' }}></div>
      return <p key={idx}>{trimmed}</p>
    })
  }

  return (
    <div>
      <div className="dashboard-header">
        <div className="header-title">
          <h1>Intelligent Skin Diagnosis</h1>
          <p>Scan cow skin lesions using offline PyTorch CNN or online Generative AI synthesis.</p>
        </div>
      </div>

      <div className="glass-card" style={{ maxWidth: '900px', margin: '0 auto' }}>
        {!report ? (
          <div>
            {/* Animal Selection Locked to Cow */}
            <div className="animal-selector" style={{ justifyContent: 'center' }}>
              <div className="animal-option" style={{ cursor: 'default', maxWidth: '300px' }}>
                <div className="animal-box" style={{ borderColor: 'var(--color-primary)', background: 'rgba(59, 130, 246, 0.12)' }}>
                  <span className="animal-icon">🐄</span>
                  <span className="animal-name" style={{ color: 'white' }}>Bovine / Cow Only</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Dedicated Cow Diagnostics</span>
                </div>
              </div>
            </div>

            {/* Dropzone area */}
            {!selectedFile ? (
              <div 
                className="dropzone"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => document.getElementById('file-upload').click()}
              >
                <UploadCloud className="dropzone-icon" />
                <div>
                  <h3 style={{ fontFamily: 'var(--font-display)', marginBottom: '8px' }}>
                    Drag & Drop Animal Skin Photo
                  </h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Supports PNG, JPG, JPEG up to 10MB
                  </p>
                </div>
                <button type="button" className="btn btn-secondary" style={{ pointerEvents: 'none' }}>
                  Browse Files
                </button>
                <input 
                  id="file-upload"
                  type="file"
                  style={{ display: 'none' }}
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div className={`image-preview-container ${loading ? 'radar-scan' : ''}`}>
                  <img src={previewUrl} className="image-preview" alt="Preview of skin lesion" />
                  {!loading && (
                    <button className="remove-btn" onClick={handleRemoveImage}>
                      <X size={18} />
                    </button>
                  )}
                </div>

                {loading && (
                  <div style={{ margin: '12px 0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-muted)' }}>
                      <span>Scanning image features...</span>
                      <span>{progress}%</span>
                    </div>
                    <div className="gauge-track" style={{ marginBottom: '20px' }}>
                      <div className="gauge-fill" style={{ width: `${progress}%` }}></div>
                    </div>
                    
                    {/* Visual Preprocessing & ML Model Pipeline Checklist */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', background: 'rgba(15, 23, 42, 0.45)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border-color)', textAlign: 'left' }}>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 600, color: 'white', marginBottom: '6px', borderBottom: '1px solid rgba(255, 255, 255, 0.05)', paddingBottom: '6px', fontFamily: 'var(--font-display)' }}>
                        Image Preprocessing & Model Execution Pipeline
                      </h4>
                      {[
                        { label: 'Resize Image', desc: 'Resizing image to 128x128 pixels for CNN network compatibility', minProgress: 0, maxProgress: 14 },
                        { label: 'Normalization', desc: 'Normalizing pixel intensities (mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])', minProgress: 15, maxProgress: 29 },
                        { label: 'Data Augmentation Check', desc: 'Running test augmentations (rotations & scaling vectors)', minProgress: 30, maxProgress: 44 },
                        { label: 'Noise Removal Filter', desc: 'Applying Gaussian blur & smoothing high-frequency noise', minProgress: 45, maxProgress: 59 },
                        { label: 'CNN Feature Map', desc: 'Extracting features using Conv2d + ReLU + MaxPool2d layers', minProgress: 60, maxProgress: 74 },
                        { label: 'Fully Connected Layers', desc: 'Evaluating final layer logit scores for classification probabilities', minProgress: 75, maxProgress: 89 },
                        { label: 'Generative AI Synthesis', desc: 'Blending CNN class logits with Gemini prompt context', minProgress: 90, maxProgress: 100 },
                      ].map((step, idx) => {
                        const isDone = progress > step.maxProgress
                        const isActive = progress >= step.minProgress && progress <= step.maxProgress
                        let statusColor = 'var(--text-dim)'
                        let statusIcon = '○'
                        if (isDone) {
                          statusColor = '#34d399'
                          statusIcon = '✓'
                        } else if (isActive) {
                          statusColor = 'var(--color-primary)'
                          statusIcon = '●'
                        }
                        
                        return (
                          <div key={idx} style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', fontSize: '0.85rem', color: statusColor, transition: 'color 0.3s ease' }}>
                            <span style={{ fontWeight: 'bold', fontSize: '1rem', lineHeight: '1' }}>{statusIcon}</span>
                            <div>
                              <strong style={{ color: isActive ? 'white' : 'inherit' }}>{step.label}</strong>
                              {isActive && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>{step.desc}</div>}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {error && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.1)', color: '#fca5a5', padding: '12px', borderRadius: '8px', border: '1px solid rgba(239, 68, 68, 0.2)', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <ShieldAlert size={18} />
                    <span>{error}</span>
                  </div>
                )}

                <button 
                  className="btn btn-primary" 
                  onClick={runDiagnosis} 
                  disabled={loading}
                  style={{ alignSelf: 'flex-end' }}
                >
                  {loading ? (
                    <>
                      <div className="spinner"></div>
                      <span>Analyzing...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      <span>Diagnose Skin Disease</span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Report display */
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '24px' }}>
              <div>
                <span className="logo-tag" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#34d399', fontSize: '0.75rem' }}>
                  DIAGNOSIS COMPLETE
                </span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', marginTop: '6px' }}>
                  {report.disease_name}
                </h2>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button className="btn btn-secondary" onClick={() => window.print()}>
                  <Printer size={18} />
                  <span>Print Report</span>
                </button>
                <button className="btn btn-primary" onClick={handleReset}>
                  <RefreshCw size={18} />
                  <span>Diagnose Another</span>
                </button>
              </div>
            </div>

            <div className="report-layout">
              <div>
                <img 
                  src={report.image_path} 
                  alt="Lesion" 
                  style={{ width: '100%', borderRadius: '12px', border: '1px solid var(--border-color)', objectFit: 'cover', maxHeight: '280px' }} 
                />
                
                <div className="gauge-container">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '6px', color: 'var(--text-muted)' }}>
                    <span>Confidence Score</span>
                    <strong style={{ color: 'white' }}>{report.confidence}%</strong>
                  </div>
                  <div className="gauge-track">
                    <div className="gauge-fill" style={{ width: `${report.confidence}%` }}></div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '16px' }}>
                  <div className="glass-card" style={{ padding: '12px', background: 'rgba(255, 255, 255, 0.01)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Animal Class</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 600, marginTop: '4px' }}>
                      {report.animal_type === 'Cow' ? '🐄 Cow' : '🐐 Goat'}
                    </div>
                  </div>
                  <div className="glass-card" style={{ padding: '12px', background: 'rgba(255, 255, 255, 0.01)', textAlign: 'center' }}>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Timestamp</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, marginTop: '8px' }}>
                      {new Date(report.created_at).toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Key Features Pill Badges */}
                {report.key_features && (
                  <div className="glass-card" style={{ padding: '16px', background: 'rgba(255, 255, 255, 0.01)', marginTop: '16px', textAlign: 'left' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Key Features Detected
                    </div>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      {report.key_features.split(',').map((feat, idx) => (
                        <span key={idx} className="badge" style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#a78bfa', borderColor: 'rgba(139, 92, 246, 0.25)', border: '1px solid', padding: '6px 12px', borderRadius: '20px', textTransform: 'none' }}>
                          🔍 {feat.trim()}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ask AI Veterinary Assistant Quick Triggers */}
                <div className="glass-card" style={{ padding: '16px', background: 'rgba(255, 255, 255, 0.01)', marginTop: '16px', textAlign: 'left' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '12px', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Ask AI Veterinary Assistant
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <button 
                      className="btn btn-secondary" 
                      style={{ justifyContent: 'flex-start', fontSize: '0.85rem', padding: '10px 14px', width: '100%', textAlign: 'left' }}
                      onClick={() => {
                        setPrefilledPrompt(`Is ${report.disease_name} contagious? How does it spread?`);
                        setActiveTab('assistant');
                      }}
                    >
                      💬 Is this disease contagious?
                    </button>
                    <button 
                      className="btn btn-secondary" 
                      style={{ justifyContent: 'flex-start', fontSize: '0.85rem', padding: '10px 14px', width: '100%', textAlign: 'left' }}
                      onClick={() => {
                        setPrefilledPrompt(`What are the best vector control methods to prevent ${report.disease_name}?`);
                        setActiveTab('assistant');
                      }}
                    >
                      🦟 How to manage insects/vectors?
                    </button>
                    <button 
                      className="btn btn-secondary" 
                      style={{ justifyContent: 'flex-start', fontSize: '0.85rem', padding: '10px 14px', width: '100%', textAlign: 'left' }}
                      onClick={() => {
                        setPrefilledPrompt(`What are the recovery steps and medication dosage guidelines for ${report.disease_name}?`);
                        setActiveTab('assistant');
                      }}
                    >
                      💊 What are the dosage guidelines?
                    </button>
                  </div>
                </div>
              </div>

              <div className="advice-panel">
                {formatRecommendation(report.recommendation)}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
