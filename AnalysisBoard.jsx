import React, { useState, useEffect, useCallback, useRef } from 'react'
import { Chessboard } from 'react-chessboard'
import { Chess } from 'chess.js'
import { useStockfish, classifyMove, evalToBarPercent, getMoveLoss } from '../hooks/useStockfish'
import { parsePGN, uciToSquares, startingFen } from '../utils/pgn'
import EvalBar from './EvalBar'
import EngineLines from './EngineLines'
import MoveList from './MoveList'

export default function AnalysisBoard({ game, folders, onSaveGame }) {
  const safeFolders = Array.isArray(folders) ? folders : []
  const [moves, setMoves] = useState([])
  const [currentIndex, setCurrentIndex] = useState(-1)
  const [depthTarget, setDepthTarget] = useState(20)
  const [saveTarget, setSaveTarget] = useState(safeFolders[0]?.id || '')
  const [saveStatus, setSaveStatus] = useState('')
  const [reviewRunning, setReviewRunning] = useState(false)
  const [reviewProgress, setReviewProgress] = useState(0)
  const reviewRef = useRef(false)

  const { ready, lines, bestMove, depth, isAnalyzing, analyze, analyzeOnce, stop } = useStockfish()

  const currentFen = currentIndex >= 0 ? moves[currentIndex]?.fen : startingFen()
  const currentLine = lines[0]
  const evalNum = currentLine?.evalNum ?? 0
  const evalScore = currentLine?.evalScore ?? ''

  // Load game PGN
  useEffect(() => {
    if (!game) return
    const parsed = parsePGN(game.pgn)
    // Restore analysis if saved
    if (game.analysis?.moves) {
      const merged = parsed.map((m, i) => ({
        ...m,
        eval: game.analysis.moves[i]?.eval ?? null,
        evalLoss: game.analysis.moves[i]?.evalLoss ?? null,
        classification: game.analysis.moves[i]?.classification ?? null
      }))
      setMoves(merged)
    } else {
      setMoves(parsed)
    }
    setCurrentIndex(parsed.length > 0 ? parsed.length - 1 : -1)
    reviewRef.current = false
    setReviewRunning(false)
    setReviewProgress(0)
  }, [game])

  // Auto-analyze current position
  useEffect(() => {
    if (!ready || reviewRef.current) return
    analyze(currentFen, depthTarget)
  }, [currentFen, ready, depthTarget])

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'ArrowLeft') setCurrentIndex(i => Math.max(-1, i - 1))
      if (e.key === 'ArrowRight') setCurrentIndex(i => Math.min(moves.length - 1, i + 1))
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [moves.length])

  // Best move arrows
  const bestMoveSquares = bestMove ? uciToSquares(bestMove) : null
  const arrows = bestMoveSquares
    ? [[bestMoveSquares.from, bestMoveSquares.to, 'rgba(200, 240, 96, 0.7)']]
    : []

  // Full game review
  async function runReview() {
    if (!ready || moves.length === 0) return
    setReviewRunning(true)
    reviewRef.current = true
    const reviewed = [...moves]

    try {
      await stop()

      const positions = [startingFen(), ...reviewed.map(move => move.fen)]
      const positionAnalysis = []

      for (let i = 0; i < positions.length; i++) {
        if (!reviewRef.current) break
        setReviewProgress(Math.round((i / positions.length) * 100))

        const result = await analyzeOnce(positions[i], { movetime: 1000 })
        const previous = positionAnalysis[i - 1]
        positionAnalysis[i] = {
          eval: result.topLine?.evalNum ?? previous?.eval ?? 0,
          hasEval: !!result.topLine,
          depth: result.topLine?.depth ?? 0,
          turn: positions[i].split(' ')[1],
          bestMove: result.bestMove
        }
      }

      for (let i = 0; i < reviewed.length; i++) {
        const before = positionAnalysis[i]
        const after = positionAnalysis[i + 1]
        if (!before || !after) break

        const isWhite = reviewed[i].color === 'white'
        const beforeEval = before.eval
        const afterEval = after.eval
        const { loss } = getMoveLoss(beforeEval, afterEval, isWhite)
        reviewed[i].eval = afterEval
        reviewed[i].evalLoss = loss
        reviewed[i].classification = before.hasEval && after.hasEval
          ? classifyMove(
            beforeEval,
            afterEval,
            isWhite,
            reviewed[i].uci,
            before.bestMove
          )
          : 'good'
      }
    } catch (error) {
      console.error('Review failed:', error)
    } finally {
      setMoves([...reviewed])
      reviewRef.current = false
      setReviewRunning(false)
      setReviewProgress(100)
    }
  }

  function stopReview() {
    reviewRef.current = false
    stop()
    setReviewRunning(false)
  }

  function handleSave() {
    if (!game || !saveTarget) return
    const savedGame = {
      ...game,
      analysis: {
        moves: moves.map(m => ({ move: m.san, eval: m.eval, evalLoss: m.evalLoss, classification: m.classification })),
        accuracy: calcAccuracy(moves)
      }
    }
    onSaveGame(saveTarget, savedGame)
    setSaveStatus('saved!')
    setTimeout(() => setSaveStatus(''), 2000)
  }

  function calcAccuracy(moves) {
    const classify = (cls) => {
      if (cls === 'best') return 100
      if (cls === 'good') return 90
      if (cls === 'inaccuracy') return 70
      if (cls === 'mistake') return 40
      if (cls === 'blunder') return 0
      return 85
    }
    const whiteMoves = moves.filter(m => m.color === 'white' && m.classification)
    const blackMoves = moves.filter(m => m.color === 'black' && m.classification)
    const avg = (arr) => arr.length ? Math.round(arr.reduce((s, m) => s + classify(m.classification), 0) / arr.length) : null
    return { white: avg(whiteMoves), black: avg(blackMoves) }
  }

  const accuracy = calcAccuracy(moves)
  const barPct = evalToBarPercent(evalNum)

  if (!game) return (
    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: 'var(--text3)' }}>
      <div style={{ fontSize: 48, opacity: 0.3 }}>♛</div>
      <div>Select a game to analyze</div>
      <div style={{ fontSize: 11 }}>from the game browser or your saved folders</div>
    </div>
  )

  return (
    <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
      {/* Board area */}
      <div style={{ display: 'flex', flex: 1, flexDirection: 'column', overflow: 'hidden' }}>
        {/* Game header */}
        <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text)' }}>
              {game.white} <span style={{ color: 'var(--text3)' }}>vs</span> {game.black}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 1 }}>
              {game.opening} • {game.date} • {game.timeControl}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {accuracy.white != null && (
              <div style={{ fontSize: 11, color: 'var(--text3)', textAlign: 'right' }}>
                <span style={{ color: '#d4d4d4' }}>W {accuracy.white}%</span>
                <span style={{ margin: '0 4px', color: 'var(--text3)' }}>·</span>
                <span style={{ color: 'var(--text3)' }}>B {accuracy.black}%</span>
              </div>
            )}
            <select value={saveTarget} onChange={e => setSaveTarget(e.target.value)}
              style={{ background: 'var(--bg3)', border: '1px solid var(--border)', color: 'var(--text)', borderRadius: 4, padding: '4px 8px', fontSize: 12, fontFamily: 'var(--font-mono)' }}>
              {safeFolders.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
            </select>
            <button className="btn btn-primary" onClick={handleSave}>
              {saveStatus || '↓ save'}
            </button>
          </div>
        </div>

        {/* Board + eval bar */}
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, gap: 10, overflow: 'hidden' }}>
          <EvalBar evalNum={evalNum} evalScore={evalScore} isAnalyzing={isAnalyzing} depth={depth} />

          <div style={{ height: '100%', aspectRatio: '1', maxHeight: 'calc(100vh - 280px)' }}>
            <Chessboard
              position={currentFen}
              customArrows={arrows}
              boardOrientation={game.myColor || 'white'}
              customBoardStyle={{ borderRadius: 6, overflow: 'hidden' }}
              customDarkSquareStyle={{ backgroundColor: 'var(--black-sq)' }}
              customLightSquareStyle={{ backgroundColor: 'var(--white-sq)' }}
              arePiecesDraggable={false}
            />
          </div>

          {/* Placeholder for right spacing */}
          <div style={{ width: 28 }} />
        </div>

        {/* Navigation */}
        <div style={{ padding: '8px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 6, alignItems: 'center' }}>
          <button className="btn btn-ghost" onClick={() => setCurrentIndex(-1)} style={{ padding: '4px 10px' }}>⟨⟨</button>
          <button className="btn btn-ghost" onClick={() => setCurrentIndex(i => Math.max(-1, i - 1))} style={{ padding: '4px 10px' }}>⟨</button>
          <span style={{ fontSize: 11, color: 'var(--text3)', flex: 1, textAlign: 'center' }}>
            {currentIndex >= 0 ? `move ${moves[currentIndex]?.moveNumber} (${moves[currentIndex]?.color})` : 'start position'}
            <span style={{ color: 'var(--text3)', marginLeft: 6 }}>← → to navigate</span>
          </span>
          <button className="btn btn-ghost" onClick={() => setCurrentIndex(i => Math.min(moves.length - 1, i + 1))} style={{ padding: '4px 10px' }}>⟩</button>
          <button className="btn btn-ghost" onClick={() => setCurrentIndex(moves.length - 1)} style={{ padding: '4px 10px' }}>⟩⟩</button>
        </div>

        {/* Engine lines */}
        <EngineLines
          lines={lines}
          fen={currentFen}
          isAnalyzing={isAnalyzing}
          depth={depth}
          depthTarget={depthTarget}
          onDepthChange={setDepthTarget}
        />
      </div>

      {/* Right panel — move list */}
      <div style={{ width: 220, borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', background: 'var(--bg2)' }}>
        <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>Moves</span>
          {!reviewRunning ? (
            <button className="btn btn-ghost" style={{ padding: '3px 10px', fontSize: 11 }}
              onClick={runReview} disabled={!ready || moves.length === 0}>
              review all
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <span style={{ fontSize: 11, color: 'var(--accent)' }}>{reviewProgress}%</span>
              <button className="btn btn-danger" style={{ padding: '3px 10px', fontSize: 11 }} onClick={stopReview}>stop</button>
            </div>
          )}
        </div>

        <MoveList moves={moves} currentIndex={currentIndex} onMoveClick={setCurrentIndex} />

        {/* Classification legend */}
        <div style={{ padding: '8px 12px', borderTop: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', gap: '4px 10px' }}>
          {[['??', 'var(--red)', 'blunder'], ['?', 'var(--orange)', 'mistake'], ['?!', 'var(--yellow)', 'inaccuracy'], ['!!', 'var(--blue)', 'best']].map(([sym, col, label]) => (
            <div key={sym} style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 10, color: 'var(--text3)' }}>
              <span style={{ color: col, fontWeight: 500 }}>{sym}</span> {label}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
