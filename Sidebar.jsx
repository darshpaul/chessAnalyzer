import React, { useState } from 'react'
import { createFolder, deleteFolder, renameFolder, removeGameFromFolder, moveGameToFolder } from '../utils/storage'

export default function Sidebar({ data, onDataChange, onGameSelect, activeGameId }) {
  const folders = Array.isArray(data.folders) ? data.folders : []
  const accounts = data.accounts || {}
  const [expandedFolder, setExpandedFolder] = useState(folders[0]?.id)
  const [newFolderName, setNewFolderName] = useState('')
  const [addingFolder, setAddingFolder] = useState(false)
  const [renamingId, setRenamingId] = useState(null)
  const [renameVal, setRenameVal] = useState('')
  const [editingAccounts, setEditingAccounts] = useState(false)
  const [accountDraft, setAccountDraft] = useState({ ...accounts })
  const [dragGame, setDragGame] = useState(null) // { gameId, fromFolderId }

  function handleAddFolder() {
    if (!newFolderName.trim()) return
    onDataChange(createFolder(data, newFolderName.trim()))
    setNewFolderName('')
    setAddingFolder(false)
  }

  function handleRename(folderId) {
    if (!renameVal.trim()) return
    onDataChange(renameFolder(data, folderId, renameVal.trim()))
    setRenamingId(null)
  }

  function handleRemoveGame(folderId, gameId, e) {
    e.stopPropagation()
    onDataChange(removeGameFromFolder(data, folderId, gameId))
  }

  function handleSaveAccounts() {
    onDataChange({ ...data, accounts: accountDraft })
    setEditingAccounts(false)
  }

  function handleDragStart(gameId, folderId) {
    setDragGame({ gameId, folderId })
  }

  function handleDrop(toFolderId) {
    if (!dragGame || dragGame.folderId === toFolderId) return
    onDataChange(moveGameToFolder(data, dragGame.folderId, toFolderId, dragGame.gameId))
    setDragGame(null)
  }

  const resultLabel = (r, myColor) => {
    if (r === '½-½') return 'Draw'
    const iWin = (r === '1-0' && myColor === 'white') || (r === '0-1' && myColor === 'black')
    return iWin ? 'Win' : 'Loss'
  }

  const resultColor = (r, myColor) => {
    const label = resultLabel(r, myColor)
    if (label === 'Win') return 'tag-win'
    if (label === 'Loss') return 'tag-loss'
    return 'tag-draw'
  }

  return (
    <aside style={{
      width: 240, minWidth: 240,
      background: 'var(--bg2)',
      borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column',
      height: '100vh', overflow: 'hidden'
    }}>
      {/* Header */}
      <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 600, color: 'var(--accent)', letterSpacing: '-0.02em' }}>
          Knight Vision
        </div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>chess analysis</div>
      </div>

      {/* Accounts */}
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Accounts</span>
          <button className="btn btn-ghost" style={{ padding: '2px 8px', fontSize: 11 }}
            onClick={() => { setEditingAccounts(!editingAccounts); setAccountDraft({ ...accounts }) }}>
            {editingAccounts ? 'cancel' : 'edit'}
          </button>
        </div>

        {editingAccounts ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 3 }}>Lichess</div>
              <input value={accountDraft.lichess} placeholder="username"
                onChange={e => setAccountDraft(a => ({ ...a, lichess: e.target.value }))}
                style={{ width: '100%' }} />
            </div>
            <div>
              <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 3 }}>Chess.com</div>
              <input value={accountDraft.chesscom} placeholder="username"
                onChange={e => setAccountDraft(a => ({ ...a, chesscom: e.target.value }))}
                style={{ width: '100%' }} />
            </div>
            <button className="btn btn-primary" style={{ marginTop: 2 }} onClick={handleSaveAccounts}>save</button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <AccountRow icon="♞" label="Lichess" value={accounts.lichess} />
            <AccountRow icon="♟" label="Chess.com" value={accounts.chesscom} />
          </div>
        )}
      </div>

      {/* Folders */}
      <div style={{ flex: 1, overflow: 'auto', padding: '12px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px 8px' }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase' }}>Folders</span>
          <button className="btn btn-ghost" style={{ padding: '2px 8px', fontSize: 11 }} onClick={() => setAddingFolder(true)}>+ new</button>
        </div>

        {addingFolder && (
          <div style={{ padding: '4px 16px 8px', display: 'flex', gap: 6 }}>
            <input autoFocus value={newFolderName} placeholder="Folder name"
              onChange={e => setNewFolderName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAddFolder(); if (e.key === 'Escape') setAddingFolder(false) }}
              style={{ flex: 1 }} />
            <button className="btn btn-primary" onClick={handleAddFolder}>+</button>
          </div>
        )}

        {folders.map(folder => (
          <div key={folder.id}
            onDragOver={e => e.preventDefault()}
            onDrop={() => handleDrop(folder.id)}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 16px', cursor: 'pointer',
              background: expandedFolder === folder.id ? 'var(--bg3)' : 'transparent',
              transition: 'background 0.1s'
            }}
              onClick={() => setExpandedFolder(expandedFolder === folder.id ? null : folder.id)}>
              <span style={{ fontSize: 10, color: 'var(--text3)' }}>{expandedFolder === folder.id ? '▼' : '▶'}</span>
              {renamingId === folder.id ? (
                <input autoFocus value={renameVal}
                  style={{ flex: 1, padding: '2px 6px' }}
                  onChange={e => setRenameVal(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleRename(folder.id); if (e.key === 'Escape') setRenamingId(null) }}
                  onClick={e => e.stopPropagation()} />
              ) : (
                <span style={{ flex: 1, fontSize: 13, color: 'var(--text)' }}>{folder.name}</span>
              )}
              <span style={{ fontSize: 10, color: 'var(--text3)' }}>{folder.games?.length || 0}</span>
              <button style={{ fontSize: 11, color: 'var(--text3)', padding: '0 2px' }}
                onClick={e => { e.stopPropagation(); setRenamingId(folder.id); setRenameVal(folder.name) }}>✎</button>
              {folder.id !== 'folder_default' && (
                <button style={{ fontSize: 11, color: 'var(--text3)', padding: '0 2px' }}
                  onClick={e => { e.stopPropagation(); onDataChange(deleteFolder(data, folder.id)) }}>✕</button>
              )}
            </div>

            {expandedFolder === folder.id && (
              <div>
                {(!folder.games || folder.games.length === 0) && (
                  <div style={{ padding: '6px 28px', fontSize: 11, color: 'var(--text3)', fontStyle: 'italic' }}>
                    no saved games
                  </div>
                )}
                {(folder.games || []).map(game => (
                  <div key={game.id}
                    draggable
                    onDragStart={() => handleDragStart(game.id, folder.id)}
                    onClick={() => onGameSelect(game)}
                    style={{
                      padding: '8px 16px 8px 28px', cursor: 'pointer',
                      background: activeGameId === game.id ? 'var(--bg4)' : 'transparent',
                      borderLeft: activeGameId === game.id ? '2px solid var(--accent)' : '2px solid transparent',
                      transition: 'all 0.1s'
                    }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                      <span style={{ fontSize: 12, color: 'var(--text)', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: 130 }}>
                        vs {game.opponent}
                      </span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                        <span className={`tag ${resultColor(game.result, game.myColor)}`} style={{ fontSize: 10 }}>
                          {resultLabel(game.result, game.myColor)}
                        </span>
                        <button onClick={e => handleRemoveGame(folder.id, game.id, e)}
                          style={{ fontSize: 10, color: 'var(--text3)', padding: '0 2px', lineHeight: 1 }}>✕</button>
                      </div>
                    </div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', display: 'flex', gap: 6 }}>
                      <span>{game.source === 'lichess' ? '♞' : '♟'}</span>
                      <span>{game.date}</span>
                      {game.analysis && <span style={{ color: 'var(--accent)' }}>✓ analyzed</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </aside>
  )
}

function AccountRow({ icon, label, value }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <span style={{ fontSize: 14 }}>{icon}</span>
      <div>
        <div style={{ fontSize: 10, color: 'var(--text3)' }}>{label}</div>
        <div style={{ fontSize: 12, color: value ? 'var(--text)' : 'var(--text3)', fontStyle: value ? 'normal' : 'italic' }}>
          {value || 'not set'}
        </div>
      </div>
    </div>
  )
}
