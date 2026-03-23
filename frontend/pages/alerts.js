import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Cookies from 'js-cookie'
import Layout from '../components/Layout'
import { getSession, computeRiskFromSession } from '../store/sessionStore'
import { CALCULATORS } from '../lib/calculators'

function AlertRow({ a }) {
  const d = a.type === 'danger'
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '14px 16px', borderRadius: 10, marginBottom: 8, border: '1px solid', borderColor: d ? 'rgba(239,68,68,0.3)' : 'rgba(245,158,11,0.25)', background: d ? 'rgba(239,68,68,0.06)' : 'rgba(245,158,11,0.05)' }}>
      <span style={{ fontSize: 18, color: d ? 'var(--red)' : 'var(--amber)', marginTop: 1 }}>{d ? '⚠' : '◉'}</span>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: d ? '#fca5a5' : '#fcd34d', marginBottom: 3 }}>{a.title}</div>
        <div style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.5 }}>{a.msg}</div>
      </div>
      <span style={{ padding: '4px 10px', borderRadius: 5, fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, flexShrink: 0, background: d ? 'rgba(239,68,68,0.18)' : 'rgba(245,158,11,0.14)', color: d ? 'var(--red)' : 'var(--amber)' }}>
        {d ? 'CRITICAL' : 'WARNING'}
      </span>
    </div>
  )
}

export default function AlertsPage() {
  const router = useRouter()
  const [risk, setRisk]     = useState({ alerts: [] })
  const [abnormal, setAbn]  = useState([])

  useEffect(() => {
    if (!Cookies.get('token')) { router.replace('/login'); return }
    const s = getSession()
    setRisk(computeRiskFromSession())
    setAbn(
      Object.entries(s.results || {})
        .filter(([, r]) => r?.isAbnormal)
        .map(([key, r]) => ({ key, r, meta: CALCULATORS[key] || {} }))
    )
  }, [])

  const danger  = risk.alerts.filter((a) => a.type === 'danger')
  const warning = risk.alerts.filter((a) => a.type === 'warning')

  return (
    <Layout title="Clinical Alerts" abnormalCount={risk.alerts.length}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 14, marginBottom: 24 }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 26 }}>Clinical Alerts</div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: risk.alerts.length === 0 ? 'var(--green)' : danger.length > 0 ? 'var(--red)' : 'var(--amber)' }}>
          {risk.alerts.length === 0 ? '✓ All clear' : `${risk.alerts.length} active`}
        </span>
      </div>

      {risk.alerts.length === 0 && (
        <div style={{ padding: '22px 20px', background: 'rgba(34,197,94,0.04)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 'var(--radius)', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <span style={{ color: 'var(--green)', fontSize: 20 }}>✓</span>
          <div>
            <div style={{ fontWeight: 600, color: 'var(--green)', fontSize: 14 }}>No Active Alerts</div>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 2 }}>All calculated values are within normal range, or no calculations have been performed yet.</div>
          </div>
        </div>
      )}

      {danger.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--red)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>⚠ Critical ({danger.length})</div>
          {danger.map((a, i) => <AlertRow key={i} a={a} />)}
        </div>
      )}

      {warning.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--amber)', letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 10 }}>◉ Warnings ({warning.length})</div>
          {warning.map((a, i) => <AlertRow key={i} a={a} />)}
        </div>
      )}

      {abnormal.length > 0 && (
        <div>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 18, marginBottom: 14 }}>Abnormal Values</div>
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 90px', padding: '10px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
              <span>Calculator</span><span>Interpretation</span><span>Result</span><span>Status</span>
            </div>
            {abnormal.map(({ key, r, meta }) => (
              <div key={key} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr 90px', padding: '12px 20px', borderBottom: '1px solid var(--border)', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16 }}>{meta.icon}</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{meta.label || key}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)' }}>{meta.category}</div>
                  </div>
                </div>
                <div style={{ fontSize: 12, color: 'var(--text2)' }}>{r.category || '—'}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 600 }}>{r.value} <span style={{ fontSize: 11, color: 'var(--text3)', fontWeight: 400 }}>{r.unit}</span></div>
                <span style={{ padding: '3px 8px', borderRadius: 5, fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, background: 'rgba(239,68,68,0.12)', color: 'var(--red)', display: 'inline-block' }}>ABNORMAL</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
        <button onClick={() => router.push('/calculators')} style={{ padding: '10px 20px', background: 'var(--accent)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>Open Calculators</button>
        <button onClick={() => router.push('/risk')} style={{ padding: '10px 20px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text2)', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>Risk Analysis</button>
      </div>
    </Layout>
  )
}
