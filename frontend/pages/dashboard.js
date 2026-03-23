import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Cookies from 'js-cookie'
import Layout from '../components/Layout'
import RiskBars from '../components/RiskBars'
import { getSession, computeRiskFromSession } from '../store/sessionStore'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Tooltip, Filler,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

function hour() {
  const h = new Date().getHours()
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'
}

function getRiskColor(v) {
  if (v < 20) return 'var(--green)'
  if (v < 50) return 'var(--amber)'
  return 'var(--red)'
}

export default function Dashboard() {
  const router = useRouter()
  const [session, setSession] = useState({ results: {}, history: [] })
  const [risk, setRisk]       = useState({ cv: 0, renal: 0, septic: 0, resp: 0, overall: 0, alerts: [] })

  useEffect(() => {
    if (!Cookies.get('token')) { router.replace('/login'); return }
    const s = getSession()
    setSession(s)
    setRisk(computeRiskFromSession())
  }, [])

  const allResults = Object.entries(session.results || {})
  const abnormal   = allResults.filter(([, r]) => r?.isAbnormal)
  const totalCalcs = (session.history || []).length
  const user       = (() => { try { return JSON.parse(Cookies.get('user') || '{}') } catch { return {} } })()
  const histSlice  = (session.history || []).slice(0, 10).reverse()

  const chartData = {
    labels: histSlice.map((h) => new Date(h.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
    datasets: [{
      data: histSlice.map((_, i) => i + 1),
      borderColor: '#3b82f6',
      backgroundColor: 'rgba(59,130,246,0.08)',
      fill: true, tension: 0.4,
      pointRadius: 4, pointBackgroundColor: '#3b82f6',
    }],
  }
  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#555d6b', font: { family: 'DM Mono', size: 10 } } },
      y: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: '#555d6b', font: { family: 'DM Mono', size: 10 } } },
    },
  }

  return (
    <Layout title="Clinical Dashboard" abnormalCount={abnormal.length}>
      {/* Welcome */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 28, color: 'var(--text)', letterSpacing: '-0.01em' }}>
          Good {hour()}, {user.full_name?.split(' ')[0] || 'Clinician'}
        </div>
        <div style={{ color: 'var(--text2)', fontSize: 14, marginTop: 4 }}>
          AI-assisted physiological assessment &middot; {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Session Calculations', value: totalCalcs,          color: 'var(--text)'  },
          { label: 'Abnormal Values',       value: abnormal.length,    color: abnormal.length  > 0 ? 'var(--red)'   : 'var(--green)' },
          { label: 'CV Risk Score',          value: `${risk.cv}%`,     color: getRiskColor(risk.cv) },
          { label: 'Active Alerts',          value: risk.alerts.length, color: risk.alerts.length > 0 ? 'var(--amber)' : 'var(--green)' },
        ].map((c) => (
          <div key={c.label} style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 20 }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>{c.label}</div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: 30, fontWeight: 500, color: c.color, lineHeight: 1 }}>{c.value}</div>
          </div>
        ))}
      </div>

      {/* Two-column grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Risk bars */}
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: 17 }}>Risk Profile</div>
            <button style={{ background: 'none', border: 'none', color: 'var(--accent2)', fontSize: 12, cursor: 'pointer' }} onClick={() => router.push('/risk')}>Full Analysis →</button>
          </div>
          <div style={{ padding: '16px 20px' }}>
            {totalCalcs === 0
              ? <div style={{ color: 'var(--text3)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>Run calculations to generate a risk profile</div>
              : <RiskBars cv={risk.cv} renal={risk.renal} septic={risk.septic} respiratory={risk.resp} overall={risk.overall} />
            }
          </div>
        </div>

        {/* Right side */}
        <div>
          {/* Alerts */}
          {risk.alerts.length > 0 && (
            <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', marginBottom: 18 }}>
              <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: 17 }}>Alerts</div>
                <button style={{ background: 'none', border: 'none', color: 'var(--accent2)', fontSize: 12, cursor: 'pointer' }} onClick={() => router.push('/alerts')}>View All →</button>
              </div>
              <div style={{ padding: '8px 12px' }}>
                {risk.alerts.slice(0, 3).map((a, i) => (
                  <div key={i} style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10,
                    padding: '9px 10px', borderRadius: 8, marginBottom: 6, border: '1px solid',
                    borderColor: a.type === 'danger' ? 'rgba(239,68,68,0.25)' : 'rgba(245,158,11,0.25)',
                    background: a.type === 'danger' ? 'rgba(239,68,68,0.05)' : 'rgba(245,158,11,0.05)',
                  }}>
                    <span style={{ color: a.type === 'danger' ? 'var(--red)' : 'var(--amber)', fontSize: 14 }}>{a.type === 'danger' ? '⚠' : '◉'}</span>
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: a.type === 'danger' ? '#fca5a5' : '#fcd34d' }}>{a.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text2)', marginTop: 1 }}>{a.msg}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent history */}
          <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
            <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between' }}>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: 17 }}>Recent Results</div>
              <button style={{ background: 'none', border: 'none', color: 'var(--accent2)', fontSize: 12, cursor: 'pointer' }} onClick={() => router.push('/history')}>All History →</button>
            </div>
            {(session.history || []).length === 0
              ? <div style={{ padding: 24, color: 'var(--text3)', fontSize: 13, textAlign: 'center' }}>No calculations yet — go to Calculators to start.</div>
              : (session.history || []).slice(0, 7).map((h, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 20px', borderBottom: '1px solid var(--border)' }}>
                    <div style={{ flex: 1, fontSize: 13, fontWeight: 500, color: 'var(--text)' }}>{h.calcKey}</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--accent2)' }}>{h.result?.value} {h.result?.unit}</div>
                    <span style={{ padding: '2px 7px', borderRadius: 4, fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 600, background: h.result?.isAbnormal ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', color: h.result?.isAbnormal ? 'var(--red)' : 'var(--green)' }}>
                      {h.result?.isAbnormal ? 'Abn' : 'OK'}
                    </span>
                  </div>
                ))
            }
          </div>
        </div>
      </div>

      {/* Chart */}
      {histSlice.length >= 2 && (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', marginTop: 20 }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-serif)', fontSize: 17 }}>Session Activity</div>
          <div style={{ padding: '16px 20px', height: 150 }}>
            <Line data={chartData} options={chartOpts} />
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14, marginTop: 20 }}>
        {[
          { icon: '⊞', label: 'Calculators',   sub: '22 physiology tools', href: '/calculators' },
          { icon: '◈', label: 'Risk Analysis', sub: 'ML-powered scoring',  href: '/risk'        },
          { icon: '👤', label: 'Patients',      sub: 'Manage records',      href: '/patients'    },
        ].map((q) => (
          <button key={q.href} onClick={() => router.push(q.href)}
            style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 20, cursor: 'pointer', textAlign: 'center', fontFamily: 'var(--font-sans)' }}>
            <div style={{ fontSize: 22, marginBottom: 8 }}>{q.icon}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{q.label}</div>
            <div style={{ fontSize: 12, color: 'var(--text3)', marginTop: 2 }}>{q.sub}</div>
          </button>
        ))}
      </div>
    </Layout>
  )
}
