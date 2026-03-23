import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Cookies from 'js-cookie'
import Layout from '../components/Layout'
import { getSession, clearSession, computeRiskFromSession } from '../store/sessionStore'
import { CALCULATORS } from '../lib/calculators'

export default function HistoryPage() {
  const router  = useRouter()
  const [history, setHistory] = useState([])
  const [filter, setFilter]   = useState('All')   // All | Abnormal | Normal
  const [abnCount, setAbnCount] = useState(0)

  useEffect(() => {
    if (!Cookies.get('token')) { router.replace('/login'); return }
    const s = getSession()
    setHistory(s.history || [])
    setAbnCount(computeRiskFromSession().alerts.length)
  }, [])

  function handleClear() {
    if (!confirm('Clear all session calculations? This cannot be undone.')) return
    clearSession()
    setHistory([])
    setAbnCount(0)
  }

  const filtered = history.filter((h) => {
    if (filter === 'All')     return true
    if (filter === 'Abnormal') return h.result?.isAbnormal
    if (filter === 'Normal')   return !h.result?.isAbnormal
    return true
  })

  return (
    <Layout title="Calculation History" abnormalCount={abnCount}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 26, flex: 1 }}>Calculation History</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {['All', 'Abnormal', 'Normal'].map((f) => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: '6px 14px', borderRadius: 6, border: '1px solid', cursor: 'pointer',
              fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.04em',
              borderColor: filter === f ? 'var(--accent)' : 'var(--border)',
              background: filter === f ? 'rgba(59,130,246,0.1)' : 'none',
              color: filter === f ? 'var(--accent2)' : 'var(--text2)',
            }}>{f}</button>
          ))}
        </div>
        {history.length > 0 && (
          <button onClick={handleClear} style={{ padding: '7px 14px', background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 7, color: 'var(--red)', fontSize: 12, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
            Clear All
          </button>
        )}
      </div>

      {/* Summary bar */}
      {history.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 20 }}>
          {[
            { label: 'Total Calculations', value: history.length, color: 'var(--text)' },
            { label: 'Abnormal Results',   value: history.filter((h) => h.result?.isAbnormal).length, color: 'var(--red)' },
            { label: 'Normal Results',     value: history.filter((h) => !h.result?.isAbnormal).length, color: 'var(--green)' },
          ].map((s) => (
            <div key={s.label} style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '16px 18px' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 6 }}>{s.label}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 26, fontWeight: 500, color: s.color }}>{s.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* History table */}
      {filtered.length === 0 ? (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 28, marginBottom: 12 }}>◷</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>No history yet</div>
          <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 18 }}>Use the Calculators page to get started.</div>
          <button onClick={() => router.push('/calculators')} style={{ padding: '9px 20px', background: 'var(--accent)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
            Open Calculators
          </button>
        </div>
      ) : (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr 1fr', padding: '10px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
            <span>Calculator</span><span>Time</span><span>Interpretation</span><span>Result</span>
          </div>
          {filtered.map((h, i) => {
            const meta = CALCULATORS[h.calcKey] || {}
            return (
              <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 2fr 1fr', padding: '12px 20px', borderBottom: '1px solid var(--border)', alignItems: 'center', gap: 8 }}
                onMouseEnter={(e) => e.currentTarget.style.background = 'var(--card-hover)'}
                onMouseLeave={(e) => e.currentTarget.style.background = ''}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 15 }}>{meta.icon || '·'}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{meta.label || h.calcKey}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)' }}>{meta.category}</div>
                  </div>
                </div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text3)' }}>
                  {new Date(h.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  <br />
                  {new Date(h.time).toLocaleDateString([], { day: '2-digit', month: 'short' })}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text2)', lineHeight: 1.4 }}>{h.result?.category || '—'}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
                    {h.result?.value} <span style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 400 }}>{h.result?.unit}</span>
                  </div>
                  <span style={{ padding: '2px 7px', borderRadius: 4, fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, background: h.result?.isAbnormal ? 'rgba(239,68,68,0.12)' : 'rgba(34,197,94,0.1)', color: h.result?.isAbnormal ? 'var(--red)' : 'var(--green)' }}>
                    {h.result?.isAbnormal ? 'Abn' : 'OK'}
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {filtered.length > 0 && (
        <div style={{ marginTop: 12, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text3)' }}>
          Showing {filtered.length} of {history.length} entries
        </div>
      )}
    </Layout>
  )
}
