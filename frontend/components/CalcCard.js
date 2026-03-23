import { useState, useCallback } from 'react'

export default function CalcCard({ calcKey, calc, onResult, onAIRequest }) {
  const [inputs,  setInputs]  = useState({})
  const [result,  setResult]  = useState(null)
  const [loading, setLoading] = useState(false)

  const setField = useCallback((id, val) => {
    setInputs((prev) => ({ ...prev, [id]: parseFloat(val) }))
  }, [])

  const handleCalc = useCallback(() => {
    const filled = calc.fields.every((f) => inputs[f.id] !== undefined && inputs[f.id] !== '' && !isNaN(inputs[f.id]))
    if (!filled) return
    try {
      const r = calc.calculate(inputs)
      setResult(r)
      onResult?.(calcKey, r, inputs)
    } catch (e) { console.error(e) }
  }, [calc, calcKey, inputs, onResult])

  const handleKeyDown = (e) => { if (e.key === 'Enter') handleCalc() }

  return (
    <div style={s.card}>
      {/* Header */}
      <div style={s.header}>
        <span style={s.icon}>{calc.icon}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={s.name}>{calc.label}</div>
          <div style={s.cat}>{calc.category}</div>
        </div>
      </div>

      {/* Fields */}
      <div style={s.body}>
        {calc.fields.map((field) => (
          <div key={field.id} style={s.fieldRow}>
            <label style={s.label}>{field.label}</label>
            <input
              type="number"
              min={field.min} max={field.max} step={field.step}
              placeholder={`${field.min} – ${field.max}`}
              value={inputs[field.id] ?? ''}
              onChange={(e) => setField(field.id, e.target.value)}
              onKeyDown={handleKeyDown}
              style={s.input}
              onFocus={(e) => { e.target.style.borderColor = 'var(--accent)'; e.target.style.background = 'rgba(59,130,246,0.04)' }}
              onBlur={(e)  => { e.target.style.borderColor = 'var(--border)';  e.target.style.background = 'rgba(255,255,255,0.04)' }}
            />
          </div>
        ))}

        {/* Buttons */}
        <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
          <button style={s.btnPrimary} onClick={handleCalc}>Calculate</button>
          {result && (
            <button style={s.btnGhost} onClick={() => onAIRequest?.(calcKey, result, inputs)}>
              ✦ AI
            </button>
          )}
        </div>

        {/* Result */}
        {result && (
          <div style={{ ...s.result, ...(result.isAbnormal ? s.resultAbn : s.resultOk) }}>
            <div style={s.resultTop}>
              <span style={s.resultValue}>{result.value}</span>
              <span style={s.resultUnit}>{result.unit}</span>
              <span style={{ ...s.badge, ...(result.isAbnormal ? s.badgeRed : s.badgeGreen) }}>
                {result.isAbnormal ? 'Abnormal' : 'Normal'}
              </span>
            </div>
            {result.category && <div style={s.resultCat}>{result.category}</div>}
          </div>
        )}
      </div>
    </div>
  )
}

const s = {
  card: {
    background: 'var(--card-bg)', border: '1px solid var(--border)',
    borderRadius: 'var(--radius)', overflow: 'hidden',
    transition: 'border-color 0.15s, transform 0.15s',
  },
  header: {
    padding: '14px 16px', borderBottom: '1px solid var(--border)',
    display: 'flex', alignItems: 'flex-start', gap: 10,
  },
  icon: { fontSize: 18, lineHeight: 1, marginTop: 1, flexShrink: 0 },
  name: { fontSize: 13.5, fontWeight: 600, color: 'var(--text)', lineHeight: 1.3 },
  cat:  { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', letterSpacing: '0.07em', textTransform: 'uppercase', marginTop: 2 },
  body: { padding: '14px 16px' },
  fieldRow: { marginBottom: 10 },
  label: { display: 'block', fontSize: 12, color: 'var(--text2)', marginBottom: 4, fontWeight: 500 },
  input: {
    width: '100%', background: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border)', borderRadius: 7,
    padding: '8px 10px', color: 'var(--text)',
    fontFamily: 'var(--font-mono)', fontSize: 13, outline: 'none',
    transition: 'border-color 0.12s, background 0.12s',
  },
  btnPrimary: {
    flex: 1, padding: '8px 0', background: 'var(--accent)', border: 'none',
    borderRadius: 7, color: '#fff', fontSize: 13, fontWeight: 600,
    cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'background 0.12s',
  },
  btnGhost: {
    padding: '8px 14px', background: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border2)', borderRadius: 7,
    color: 'var(--accent2)', fontSize: 12, fontWeight: 500,
    cursor: 'pointer', fontFamily: 'var(--font-sans)',
    whiteSpace: 'nowrap',
  },
  result: { marginTop: 12, padding: '11px 13px', borderRadius: 8, border: '1px solid' },
  resultOk:  { background: 'rgba(34,197,94,0.04)',  borderColor: 'rgba(34,197,94,0.2)'  },
  resultAbn: { background: 'rgba(239,68,68,0.04)',  borderColor: 'rgba(239,68,68,0.25)' },
  resultTop: { display: 'flex', alignItems: 'baseline', gap: 7, flexWrap: 'wrap' },
  resultValue: { fontFamily: 'var(--font-mono)', fontSize: 22, fontWeight: 500, color: 'var(--text)' },
  resultUnit:  { fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--text2)' },
  resultCat:   { fontSize: 12, color: 'var(--text2)', marginTop: 5 },
  badge: { marginLeft: 'auto', padding: '2px 9px', borderRadius: 4, fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 600 },
  badgeGreen: { background: 'rgba(34,197,94,0.12)',  color: 'var(--green)' },
  badgeRed:   { background: 'rgba(239,68,68,0.12)',  color: 'var(--red)'   },
}
