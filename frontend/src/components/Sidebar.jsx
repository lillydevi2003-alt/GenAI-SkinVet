import React from 'react'
import { LayoutDashboard, Stethoscope, MessageSquare, Database, Settings, Activity } from 'lucide-react'

export default function Sidebar({ activeTab, setActiveTab }) {
  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'diagnosis', name: 'Skin Diagnosis', icon: Stethoscope },
    { id: 'assistant', name: 'AI Assistant', icon: MessageSquare },
    { id: 'history', name: 'Diagnosis History', icon: Database },
    { id: 'settings', name: 'Settings', icon: Settings },
  ]

  return (
    <aside className="sidebar">
      <div className="logo-section">
        <div className="logo-icon">
          <Activity size={22} />
        </div>
        <div>
          <div className="logo-text">GenAI-SkinVet</div>
          <span className="logo-tag">VETERINARY AI</span>
        </div>
      </div>

      <nav style={{ flexGrow: 1 }}>
        <ul className="nav-links">
          {menuItems.map((item) => {
            const Icon = item.icon
            return (
              <li key={item.id}>
                <button
                  onClick={() => setActiveTab(item.id)}
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  style={{
                    width: '100%',
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    fontFamily: 'inherit'
                  }}
                >
                  <Icon />
                  <span>{item.name}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="sidebar-footer">
        <div className="user-avatar">VT</div>
        <div className="user-info">
          <span className="user-name">Vet Field Assistant</span>
          <span className="user-role">Livestock Officer</span>
        </div>
      </div>
    </aside>
  )
}
