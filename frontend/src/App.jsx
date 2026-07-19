import React, { useState } from 'react'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import Diagnosis from './components/Diagnosis'
import Assistant from './components/Assistant'
import History from './components/History'
import Settings from './components/Settings'

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard')
  const [selectedRecordId, setSelectedRecordId] = useState(null)
  const [prefilledPrompt, setPrefilledPrompt] = useState('')

  const renderActiveTab = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <Dashboard 
            setActiveTab={setActiveTab} 
            onSelectRecord={(id) => setSelectedRecordId(id)} 
          />
        )
      case 'diagnosis':
        return (
          <Diagnosis 
            setActiveTab={setActiveTab}
            setPrefilledPrompt={setPrefilledPrompt}
          />
        )
      case 'assistant':
        return (
          <Assistant 
            prefilledPrompt={prefilledPrompt}
            setPrefilledPrompt={setPrefilledPrompt}
          />
        )
      case 'history':
        return (
          <History 
            selectedRecordId={selectedRecordId}
            setSelectedRecordId={setSelectedRecordId}
          />
        )
      case 'settings':
        return <Settings />
      default:
        return (
          <Dashboard 
            setActiveTab={setActiveTab} 
            onSelectRecord={(id) => setSelectedRecordId(id)} 
          />
        )
    }
  }

  return (
    <div className="app-container">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />
      <main className="main-workspace">
        {renderActiveTab()}
      </main>
    </div>
  )
}
