import React, { useState, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import GameBrowser from './components/GameBrowser'
import AnalysisBoard from './components/AnalysisBoard'
import { loadData, saveData, saveGameToFolder } from './utils/storage'

export default function App() {
  const [data, setData] = useState(() => loadData())
  const [activeGame, setActiveGame] = useState(null)
  const [view, setView] = useState('browser') 

  function handleDataChange(newData) {
    setData(newData)
    saveData(newData)
  }

  function handleGameSelect(game) {
    setActiveGame(game)
    setView('analysis')
  }

  function handleSaveGame(folderId, game) {
    handleDataChange(saveGameToFolder(data, folderId, game))
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>
      <Sidebar
        data={data}
        onDataChange={handleDataChange}
        onGameSelect={handleGameSelect}
        activeGameId={activeGame?.id}
      />

     
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', background: 'var(--bg2)' }}>
          {[['browser', '⊞ Game browser'], ['analysis', '♜ Analysis']].map(([v, label]) => (
            <button key={v} onClick={() => setView(v)}
              className="btn"
              style={{
                padding: '10px 18px', borderRadius: 0, fontSize: 12,
                color: view === v ? 'var(--accent)' : 'var(--text3)',
                borderBottom: view === v ? '2px solid var(--accent)' : '2px solid transparent',
                background: 'transparent'
              }}>
              {label}
            </button>
          ))}
        </div>

       
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
          {view === 'browser' ? (
            <GameBrowser
              accounts={data.accounts}
              folders={data.folders}
              onGameSelect={handleGameSelect}
              onSaveGame={handleSaveGame}
            />
          ) : (
            <AnalysisBoard
              game={activeGame}
              folders={data.folders}
              onSaveGame={handleSaveGame}
            />
          )}
        </div>
      </div>
    </div>
  )
}
