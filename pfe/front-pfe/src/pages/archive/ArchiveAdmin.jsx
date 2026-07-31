import React, { useState } from 'react'
import Navbar from '../../components/Navbar'
import Sidebar from '../../components/Sidebar'
import AgencesArchive from './archives/AgencesArchive'
import FournisseursArchive from './archives/FournisseursArchive'
import Personal from './archives/Personal'

const TABS = [
  { key: 'hotels', label: 'Hôtels', component: <Personal /> },
  { key: 'fournisseurs', label: 'Fournisseurs', component: <FournisseursArchive /> },
]

function ArchiveAdmin() {
  const [activeTab, setActiveTab] = useState('hotels')

  const active = TABS.find(t => t.key === activeTab)

  return (
    <div className="bg-base-200 min-h-screen">
      <Navbar />
      <div className="flex pt-20">
        <Sidebar />
        <div className="flex-1 ml-64 p-10">
          <div className="max-w-5xl mx-auto space-y-8">

            <div className="flex items-end justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest opacity-30 mb-1">
                  Administration
                </p>
                <h1 className="text-4xl font-black uppercase italic tracking-tighter">
                  Archives
                </h1>
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest opacity-20">
                Données archivées
              </span>
            </div>

            <div className="flex gap-2">
              {TABS.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`px-6 py-2.5 rounded-2xl text-[11px] font-black uppercase tracking-widest transition-all ${
                    activeTab === tab.key
                      ? 'bg-primary text-primary-content shadow-md'
                      : 'text-base-content/40 hover:text-base-content/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div key={activeTab}>
              {active?.component}
            </div>

          </div>
        </div>
      </div>
    </div>
  )
}

export default ArchiveAdmin