import React from 'react'
import { evalToBarPercent } from '../hooks/useStockfish'

export default function EvalBar({ evalNum, isMate, evalScore, isAnalyzing, depth }) {
  const pct = evalToBarPercent(evalNum ?? 0)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: 28, gap: 4 }}>
      
      <div style={{
        fontSize: 11, fontWeight: 500, color: 'var(--text2)',
        fontFamily: 'var(--font-mono)', letterSpacing: '0.02em',
        minHeight: 16, textAlign: 'center'
      }}>
        {evalScore || '—'}
      </div>

      
      <div style={{
        width: 16, flex: 1, background: 'var(--bg4)',
        borderRadius: 3, overflow: 'hidden', position: 'relative',
        border: '1px solid var(--border)'
      }}>
        
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0,
          height: `${pct}%`,
          background: '#d4d4d4',
          transition: 'height 0.4s ease'
        }} />
        {}
      </div>

      {/* Depth */}
      <div style={{ fontSize: 10, color: 'var(--text3)', textAlign: 'center' }}>
        {isAnalyzing ? (
          <span style={{ animation: 'pulse 1s ease infinite' }}>d{depth}</span>
        ) : depth ? `d${depth}` : ''}
      </div>

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
    </div>
  )
}
