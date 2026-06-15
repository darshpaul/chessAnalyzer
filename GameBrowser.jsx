import React, { useState } from 'react'
import { fetchLichessGames, fetchChesscomGames } from '../utils/api'

export default function GameBrowser({ accounts, folders, onGameSelect, onSaveGame }) {
  const safeAccounts = accounts || {}
  const safeFolders = Array.isArray(folders) ? folders : []
  const [source, setSource] = useState('lichess')
  const [games, setGames] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState(null)
  const [saveTarget, setSaveTarget] = useState(safeFolders[0]?.id || '')

  async function fetchGames() {
    const username = source === 'lichess' ? safeAccounts.lichess : safeAccounts.chesscom
    if (!username) { setError(`No ${source} username set — add it in the sidebar`); return }
    setLoading(true); setError(''); setGames([])
    try {
      const result = source === 'lichess'
        ? await fetchLichessGames(username, 20)
        : await fetchChesscomGames(username, 20)
      setGames(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function handleSave(game, e) {
    e.stopPropagation()
    if (!saveTarget) return
    setSavingId(game.id)
    onSaveGame(saveTarget, game)
    setTimeout(() => setSavingId(null), 1000)
  }

  const resultLabel = (r, myColor) => {
    if (r === '½-½') return { label: 'Draw', cls: 'tag-draw' }
    const win = (r === '1-0' && myColor === 'white') || (r === '0-1' && myColor === 'black')
    return win ? { label: 'Win', cls: 'tag-win' } : { label: 'Loss', cls: 'tag-loss' }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Controls */}
      <div style={{ padding: '16px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', background: 'var(--bg3)', borderRadius: 4, border: '1px solid var(--border)', overflow: 'hidden' }}>
          {['lichess', 'chesscom'].map(s => (
            <button key={s} className="btn" onClick={() => setSource(s)}
              style={{ padding: '6px 14px', borderRadius: 0, background: source === s ? 'var(--bg4)' : 'transparent', color: source === s ? 'var(--accent)' : 'var(--text2)', fontSize: 12 }}>
              {s === 'lichess' ? '♞ Lichess' : '♟ Chess.com'}
            </button>
          ))}
        </div>

        <button className="btn btn-primary" onClick={fetchGames} disabled={loading} style={{ minWidth: 100 }}>
          {loading ? 'fetching...' : 'fetch games'}
        </button>

        {games.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 'auto' }}>
            <span style={{ fontSize: 11, color: 'var(--text3)' }}>save to:</span>
            <select value={saveTarget} onChange={e => setSaveTarget(e.target.value)}
              style={{ background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 4, padding: '4px 8px', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
              {safeFolders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Error */}
      {error && (
        <div style={{ margin: 12, padding: '10px 14px', background: '#2a1010', border: '1px solid #4a2020', borderRadius: 6, color: 'var(--red)', fontSize: 12 }}>
          {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>
          <div style={{ fontSize: 24, marginBottom: 8 }}>♟</div>
          fetching games...
        </div>
      )}

      {/* Game list */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {games.map(game => {
          const { label, cls } = resultLabel(game.result, game.myColor)
          const saved = savingId === game.id
          return (
            <div key={game.id} onClick={() => onGameSelect(game)}
              style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.1s' }}
              onMouseEnter={e => e.currentTarget.style.background = 'var(--bg3)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                <div>
                  <span style={{ fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>vs {game.opponent}</span>
                  <span style={{ fontSize: 11, color: 'var(--text3)', marginLeft: 8 }}>({game.myColor})</span>
                </div>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span className={`tag ${cls}`}>{label}</span>
                  <button className={`btn ${saved ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ padding: '3px 10px', fontSize: 11 }}
                    onClick={e => handleSave(game, e)}>
                    {saved ? '✓ saved' : '+ save'}
                  </button>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, fontSize: 11, color: 'var(--text3)' }}>
                <span>{game.date}</span>
                <span>•</span>
                <span>{game.opening}</span>
                {game.timeControl && <><span>•</span><span>{game.timeControl}</span></>}
              </div>
            </div>
          )
        })}

        {!loading && games.length === 0 && !error && (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text3)' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>♚</div>
            <div>Fetch games to browse your history</div>
          </div>
        )}
      </div>
    </div>
  )
}
