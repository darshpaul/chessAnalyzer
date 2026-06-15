import React from 'react'
import { Chess } from 'chess.js'

export default function EngineLines({ lines, fen, isAnalyzing, depth, depthTarget, onDepthChange }) {
  function sanifyLine(moves, startFen) {
    try {
      const chess = new Chess(startFen)
      const sans = []
      for (const uci of moves.slice(0, 5)) {
        const from = uci.slice(0, 2)
        const to = uci.slice(2, 4)
        const promotion = uci.length > 4 ? uci[4] : undefined
        const result = chess.move({ from, to, promotion })
        if (!result) break
        sans.push(result.san)
      }
      return sans.join(' ')
    } catch {
      return moves.slice(0, 5).join(' ')
    }
  }

  const evalColor = (num) => {
    if (num > 1.5) return 'var(--accent)'
    if (num > 0.3) return 'var(--text)'
    if (num > -0.3) return 'var(--text2)'
    if (num > -1.5) return 'var(--orange)'
    return 'var(--red)'
  }

  return (
    <div style={{ background: 'var(--bg2)', borderTop: '1px solid var(--border)' }}>
      {/* Header */}
      <div style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Engine</span>
          {isAnalyzing && (
            <span style={{ fontSize: 10, color: 'var(--accent)', animation: 'pulse 1s ease infinite' }}>
              analyzing… d{depth}
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 10, color: 'var(--text3)' }}>depth</span>
          <input type="range" min={8} max={28} step={2} value={depthTarget}
            onChange={e => onDepthChange(Number(e.target.value))}
            style={{ width: 70, accentColor: 'var(--accent)', cursor: 'pointer' }} />
          <span style={{ fontSize: 11, color: 'var(--text2)', minWidth: 20 }}>{depthTarget}</span>
        </div>
      </div>

      {/* Lines */}
      <div>
        {lines.length === 0 && !isAnalyzing && (
          <div style={{ padding: '10px 12px', color: 'var(--text3)', fontSize: 11 }}>
            no analysis yet
          </div>
        )}
        {lines.map((line, i) => (
          <div key={i} style={{
            display: 'flex', alignItems: 'baseline', gap: 10,
            padding: '7px 12px',
            borderBottom: i < lines.length - 1 ? '1px solid var(--border)' : 'none',
            opacity: i === 0 ? 1 : 0.7
          }}>
            <span style={{ fontSize: 11, color: 'var(--text3)', minWidth: 14 }}>{i + 1}.</span>
            <span style={{
              fontSize: 13, fontWeight: 500, minWidth: 56,
              color: evalColor(line.evalNum),
              fontFamily: 'var(--font-mono)'
            }}>
              {line.evalScore}
            </span>
            <span style={{ fontSize: 12, color: 'var(--text2)', fontFamily: 'var(--font-mono)', letterSpacing: '0.01em' }}>
              {fen ? sanifyLine(line.moves, fen) : line.moves.slice(0, 5).join(' ')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
