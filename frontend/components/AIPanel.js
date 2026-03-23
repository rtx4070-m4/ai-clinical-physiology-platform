export default function AIPanel({ loading, text, onRegenerate, calcLabel }) {
  if (!loading && !text) return null

  return (
    <div style={s.panel}>
      <div style={s.header}>
        <span style={{ fontSize: 16, color: 'var(--accent)' }}>✦</span>
        <span style={s.label}>AI Clinical Interpretation</span>
        {calcLabel && <span style={s.calcBadge}>{calcLabel}</span>}
        <span style={s.model}>claude-sonnet</span>
      </div>

      <div style={s.body}>
        {loading ? (
          <div style={s.thinking}>
            <ThinkingDots />
            <div style={s.thinkingText}>Analysing clinical context…</div>
          </div>
        ) : (
          <div style={s.text}>
            {parseMarkdown(text)}
          </div>
        )}
      </div>

      {!loading && text && onRegenerate && (
        <div style={s.footer}>
          <button style={s.regenBtn} onClick={onRegenerate}>↺ Regenerate</button>
        </div>
      )}
    </div>
  )
}

function ThinkingDots() {
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {[0, 1, 2].map((i) => (
        <span key={i} style={{
          width: 7, height: 7, borderRadius: '50%',
          background: 'var(--accent)',
          animation: `pulseDot 1.4s ${i * 0.2}s infinite both`,
        }} />
      ))}
      <style>{`@keyframes pulseDot { 0%,80%,100%{opacity:0.15} 40%{opacity:1} }`}</style>
    </div>
  )
}

function parseMarkdown(text) {
  // Convert **bold** and paragraph breaks
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={i} style={{ color: 'var(--accent2)', fontWeight: 600 }}>{part.slice(2, -2)}</strong>
    }
    // Convert newlines to line breaks
    return part.split('\n').map((line, j) => (
      <span key={`${i}-${j}`}>{line}{j < part.split('\n').length - 1 && <br />}</span>
    ))
  })
}

const s = {
  panel: {
    background: 'var(--card-bg)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', overflow: 'hidden',
  },
  header: {
    padding: '14px 20px', borderBottom: '1px solid var(--border)',
    display: 'flex', alignItems: 'center', gap: 8,
  },
  label: { fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent2)', letterSpacing: '0.1em', textTransform: 'uppercase' },
  calcBadge: {
    padding: '2px 8px', borderRadius: 4, background: 'rgba(59,130,246,0.1)',
    border: '1px solid rgba(59,130,246,0.2)', color: 'var(--accent2)',
    fontFamily: 'var(--font-mono)', fontSize: 10,
  },
  model: { marginLeft: 'auto', fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text3)', padding: '3px 8px', border: '1px solid var(--border)', borderRadius: 4 },
  body: { padding: 20, minHeight: 160, maxHeight: 440, overflowY: 'auto' },
  thinking: { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 140, gap: 12 },
  thinkingText: { fontSize: 13, color: 'var(--text2)' },
  text: { fontSize: 14, lineHeight: 1.85, color: 'var(--text)', whiteSpace: 'pre-wrap' },
  footer: { padding: '12px 20px', borderTop: '1px solid var(--border)' },
  regenBtn: {
    width: '100%', padding: '8px', background: 'rgba(255,255,255,0.03)',
    border: '1px solid var(--border)', borderRadius: 7,
    color: 'var(--text2)', fontSize: 13, cursor: 'pointer',
    fontFamily: 'var(--font-sans)',
  },
}
