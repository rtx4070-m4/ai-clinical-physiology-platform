export default function RiskBars({ cv, renal, septic, respiratory, overall, mlProb }) {
  const bars = [
    { label: 'Cardiovascular',    val: cv,          desc: 'MAP · BMI · CHA₂DS₂-VASc' },
    { label: 'Renal',             val: renal,        desc: 'eGFR · FENa' },
    { label: 'Septic/Infectious', val: septic,       desc: 'SOFA · APACHE II' },
    { label: 'Respiratory',       val: respiratory,  desc: 'A-a gradient · DO₂' },
  ]

  function color(v) {
    if (v < 20) return 'var(--green)'
    if (v < 50) return 'var(--amber)'
    return 'var(--red)'
  }

  return (
    <div>
      {bars.map((b) => (
        <div key={b.label} style={s.row}>
          <div style={s.rowTop}>
            <div>
              <div style={s.barLabel}>{b.label}</div>
              <div style={s.barDesc}>{b.desc}</div>
            </div>
            <div style={{ ...s.pct, color: color(b.val) }}>{b.val}%</div>
          </div>
          <div style={s.track}>
            <div style={{
              ...s.fill,
              width: `${b.val}%`,
              background: `linear-gradient(90deg, ${color(b.val)}66, ${color(b.val)})`,
              transition: 'width 0.7s cubic-bezier(0.4,0,0.2,1)',
            }} />
          </div>
          <div style={s.scale}>
            <span>Low</span><span>Moderate</span><span>High</span>
          </div>
        </div>
      ))}

      {/* Overall + ML */}
      <div style={s.overallCard}>
        <div style={s.overallLeft}>
          <div style={s.overallLabel}>Overall Deterioration Risk</div>
          {mlProb !== undefined && (
            <div style={s.mlBadge}>ML model: {mlProb}% probability</div>
          )}
        </div>
        <div style={{ ...s.overallVal, color: color(overall) }}>{overall}%</div>
      </div>
    </div>
  )
}

const s = {
  row: { marginBottom: 20 },
  rowTop: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  barLabel: { fontSize: 13.5, fontWeight: 600, color: 'var(--text)' },
  barDesc:  { fontSize: 11, color: 'var(--text3)', marginTop: 1, fontFamily: 'var(--font-mono)' },
  pct: { fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 500 },
  track: { height: 10, background: 'rgba(255,255,255,0.06)', borderRadius: 5, overflow: 'hidden' },
  fill:  { height: '100%', borderRadius: 5 },
  scale: { display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--font-mono)', marginTop: 3 },
  overallCard: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    marginTop: 6, padding: '14px 16px', borderRadius: 10,
    background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border)',
  },
  overallLeft: {},
  overallLabel: { fontSize: 14, fontWeight: 600, color: 'var(--text)' },
  mlBadge: { marginTop: 3, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--teal)' },
  overallVal: { fontFamily: 'var(--font-mono)', fontSize: 32, fontWeight: 500 },
}
