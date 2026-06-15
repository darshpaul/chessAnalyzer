import React, { useEffect, useRef } from 'react'

const ICONS = {
  blunder: { icon: '??', color: 'var(--red)' },
  mistake: { icon: '?', color: 'var(--orange)' },
  inaccuracy: { icon: '?!', color: 'var(--yellow)' },
  best: { icon: '!!', color: 'var(--blue)' },
  good: { icon: '', color: 'var(--text2)' },
}

export default function MoveList({ moves, currentIndex, onMoveClick }) {
  const activeRef = useRef(null)

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [currentIndex])

  // Group into pairs
  const pairs = []
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ num: Math.floor(i / 2) + 1, white: moves[i], black: moves[i + 1] })
  }

  return (
    <div style={{ flex: 1, overflow: 'auto', fontFamily: 'var(--font-mono)' }}>
      {pairs.length === 0 && (
        <div style={{ padding: 16, color: 'var(--text3)', fontSize: 12 }}>no moves</div>
      )}
      {pairs.map(({ num, white, black }) => (
        <div key={num} style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid var(--border)' }}>
          <span style={{ width: 32, padding: '0 8px', fontSize: 11, color: 'var(--text3)', flexShrink: 0 }}>{num}.</span>
          <MoveCell move={white} isActive={currentIndex === white.index} ref={currentIndex === white.index ? activeRef : null} onClick={() => onMoveClick(white.index)} />
          {black && <MoveCell move={black} isActive={currentIndex === black.index} ref={currentIndex === black.index ? activeRef : null} onClick={() => onMoveClick(black.index)} />}
        </div>
      ))}
    </div>
  )
}

const MoveCell = React.forwardRef(({ move, isActive, onClick }, ref) => {
  const cls = move.classification || 'good'
  const { icon, color } = ICONS[cls] || ICONS.good

  return (
    <div ref={ref} onClick={onClick}
      style={{
        flex: 1, display: 'flex', alignItems: 'center', gap: 4,
        padding: '6px 6px',
        cursor: 'pointer',
        background: isActive ? 'var(--bg4)' : 'transparent',
        borderLeft: isActive ? '2px solid var(--accent)' : '2px solid transparent',
        transition: 'all 0.1s'
      }}
      onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'var(--bg3)' }}
      onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent' }}>
      <span style={{ fontSize: 13, color: isActive ? 'var(--accent)' : 'var(--text)', fontWeight: isActive ? 500 : 400 }}>
        {move.san}
      </span>
      {icon && <span style={{ fontSize: 10, color, fontWeight: 500 }}>{icon}</span>}
      {move.eval != null && (
        <span
          title={move.evalLoss != null ? `eval ${move.eval.toFixed(2)}, loss ${move.evalLoss.toFixed(2)}` : `eval ${move.eval.toFixed(2)}`}
          style={{ fontSize: 10, color: 'var(--text3)', marginLeft: 'auto' }}
        >
          {move.eval > 0 ? '+' : ''}{move.eval?.toFixed(1)}
          {move.evalLoss != null && move.evalLoss >= 0.1 ? ` / -${move.evalLoss.toFixed(1)}` : ''}
        </span>
      )}
    </div>
  )
})
