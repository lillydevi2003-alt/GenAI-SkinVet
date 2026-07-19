import React, { useState, useEffect, useRef } from 'react'
import { Send, Trash2, Bot, User, HelpCircle } from 'lucide-react'

export default function Assistant({ prefilledPrompt, setPrefilledPrompt }) {
  const [messages, setMessages] = useState([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  useEffect(() => {
    if (prefilledPrompt) {
      handleSend(prefilledPrompt)
      setPrefilledPrompt('')
    }
  }, [prefilledPrompt])

  const templates = [
    "General symptoms of Lumpy Skin Disease",
    "What is the Ivermectin dosage for a 100kg cow?",
    "Topical treatments for Ringworm on goats",
    "How to manage a Scabies outbreak in the herd?"
  ]

  useEffect(() => {
    fetchHistory()
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, loading])

  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/chat/history')
      if (response.ok) {
        const data = await response.json()
        setMessages(data)
      }
    } catch (err) {
      print("Failed to fetch chat history:", err)
    }
  }

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleSend = async (textToSend) => {
    const messageText = textToSend || inputValue
    if (!messageText.trim()) return

    if (!textToSend) setInputValue('')
    setLoading(true)

    // Optimistically update UI with user's message
    const tempUserMsg = { id: Date.now(), sender: 'user', message: messageText, created_at: new Date() }
    setMessages((prev) => [...prev, tempUserMsg])

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: messageText })
      })

      if (response.ok) {
        const data = await response.json()
        // Replace temp list or fetch updated list
        fetchHistory()
      } else {
        const errorData = await response.json()
        setMessages((prev) => [
          ...prev,
          {
            id: Date.now() + 1,
            sender: 'assistant',
            message: `⚠️ **Error:** ${errorData.detail || 'Could not communicate with AI Assistant.'}`,
            created_at: new Date()
          }
        ])
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          sender: 'assistant',
          message: '⚠️ **Network Error:** Failed to connect to backend server. Make sure the FastAPI application is running.',
          created_at: new Date()
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleClearHistory = async () => {
    if (!window.confirm("Are you sure you want to clear the veterinary chat history?")) return
    try {
      const response = await fetch('/api/chat/history', { method: 'DELETE' })
      if (response.ok) {
        setMessages([
          {
            id: Date.now(),
            sender: 'assistant',
            message: '### Welcome to GenAI-SkinVet Assistant!\nI can help answer questions about bovine and caprine skin health. How can I assist you today?'
          }
        ])
      }
    } catch (err) {
      print("Clear history failed:", err)
    }
  }

  // Parse simple markdown headers, lists, and bold text inside chat bubbles
  const formatMarkdown = (text) => {
    if (!text) return ''
    return text.split('\n').map((line, idx) => {
      let trimmed = line.trim()
      
      // Headers
      if (trimmed.startsWith('###')) {
        return <h4 key={idx} style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 600, marginTop: '12px', marginBottom: '6px', color: '#fff' }}>{trimmed.replace('###', '')}</h4>
      }
      
      // Bullet items
      if (trimmed.startsWith('1.') || trimmed.startsWith('2.') || trimmed.startsWith('3.') || trimmed.startsWith('4.') || trimmed.startsWith('5.') || trimmed.startsWith('-') || trimmed.startsWith('*')) {
        let content = trimmed.replace(/^\d+\.\s+|^-\s+|^\*\s+/, '')
        // Check for inline bold text
        let match = content.match(/\*\*(.*?)\*\*/)
        if (match) {
          const parts = content.split(/\*\*(.*?)\*\*/)
          return (
            <li key={idx} style={{ marginLeft: '16px', marginBottom: '4px' }}>
              {parts[0]}<strong>{parts[1]}</strong>{parts[2]}
            </li>
          )
        }
        return <li key={idx} style={{ marginLeft: '16px', marginBottom: '4px' }}>{content}</li>
      }

      // Strong bold text in normal line
      let boldMatch = trimmed.match(/\*\*(.*?)\*\*/)
      if (boldMatch) {
        const parts = trimmed.split(/\*\*(.*?)\*\*/)
        return (
          <p key={idx} style={{ marginBottom: '8px' }}>
            {parts[0]}<strong>{parts[1]}</strong>{parts[2]}
          </p>
        )
      }

      // Empty line
      if (trimmed === '') return <div key={idx} style={{ height: '6px' }}></div>
      
      return <p key={idx} style={{ marginBottom: '8px' }}>{trimmed}</p>
    })
  }

  return (
    <div>
      <div className="dashboard-header">
        <div className="header-title">
          <h1>AI Veterinary Assistant</h1>
          <p>Get instant professional support on cattle and goat skin symptoms, treatments, and dosage regulations.</p>
        </div>
        <button className="btn btn-danger" onClick={handleClearHistory}>
          <Trash2 size={16} />
          <span>Clear Chat</span>
        </button>
      </div>

      <div className="glass-card chat-container">
        {/* Messages list */}
        <div className="chat-messages-area">
          {messages.map((msg) => (
            <div key={msg.id} className={`chat-bubble ${msg.sender}`}>
              <div className="chat-avatar">
                {msg.sender === 'user' ? <User size={18} /> : <Bot size={18} />}
              </div>
              <div className="chat-content-box">
                {formatMarkdown(msg.message)}
              </div>
            </div>
          ))}
          {loading && (
            <div className="chat-bubble assistant">
              <div className="chat-avatar">
                <Bot size={18} />
              </div>
              <div className="chat-content-box" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Typing advice</span>
                <div className="spinner" style={{ width: '12px', height: '12px', borderWidth: '2px' }}></div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Templates prompt shortcuts */}
        <div style={{ padding: '0 12px' }}>
          <div className="template-prompts">
            {templates.map((tpl, i) => (
              <button 
                key={i} 
                className="template-card"
                onClick={() => handleSend(tpl)}
                disabled={loading}
              >
                {tpl}
              </button>
            ))}
          </div>
        </div>

        {/* Input Bar */}
        <div className="chat-input-bar">
          <HelpCircle size={20} style={{ color: 'var(--text-dim)' }} />
          <input 
            type="text" 
            placeholder="Ask a question about livestock skin condition (e.g. 'What is Orf disease?')" 
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            disabled={loading}
          />
          <button 
            className="btn btn-primary" 
            style={{ padding: '8px 16px' }}
            onClick={() => handleSend()}
            disabled={loading || !inputValue.trim()}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </div>
  )
}
