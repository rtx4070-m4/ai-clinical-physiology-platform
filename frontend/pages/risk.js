import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import Cookies from 'js-cookie'
import Layout from '../components/Layout'
import RiskBars from '../components/RiskBars'
import AIPanel from '../components/AIPanel'
import { getSession, computeRiskFromSession } from '../store/sessionStore'
import { callClaudeDirect } from '../lib/api'
import { CALCULATORS } from '../lib/calculators'

function riskColor(v) { return v < 20 ? 'var(--green)' : v < 50 ? 'var(--amber)' : 'var(--red)' }
function riskLabel(v) { return v < 20 ? 'Low' : v < 50 ? 'Moderate' : 'High' }

export default function RiskPage() {
  const router = useRouter()
  const [risk, setRisk]           = useState({ cv: 0, renal: 0, septic: 0, resp: 0, overall: 0, alerts: [] })
  const [aiLoading, setAiLoading] = useState(false)
  const [aiText, setAiText]       = useState('')
  const [totalCalcs, setTotal]    = useState(0)

  useEffect(() => {
    if (!Cookies.get('token')) { router.replace('/login'); return }
    const s = getSession()
    setTotal((s.history || []).length)
    setRisk(computeRiskFromSession())
  }, [])

  const generateSummary = useCallback(async () => {
    setAiLoading(true); setAiText('')
    const { results } = getSession()
    const lines = Object.entries(results).map(([key, r]) =>
      `- ${CALCULATORS[key]?.label || key}: ${r.value} ${r.unit}${r.category ? ` (${r.category})` : ''} → ${r.isAbnormal ? 'ABNORMAL' : 'Normal'}`
    )
    const alerts = risk.alerts.slice(0, 6).map((a) => `  • [${a.type.toUpperCase()}] ${a.title}: ${a.msg}`).join('\n')
    const prompt = `You are a clinical AI providing a holistic patient risk assessment.

Calculations performed:
${lines.length ? lines.join('\n') : 'None yet.'}

Risk scores:
- Cardiovascular: ${risk.cv}%
- Renal: ${risk.renal}%
- Septic/Infectious: ${risk.septic}%
- Respiratory: ${risk.resp}%
- Overall composite: ${risk.overall}%

Active alerts (${risk.alerts.length}):
${alerts || '  None'}

Write a 4-paragraph clinical risk summary:
1. Overall clinical picture and dominant concern.
2. Organ systems at risk and physiological reasoning.
3. Prioritised immediate clinical actions and monitoring.
4. Additional investigations that would most change management.

Be specific and direct. This is for a trained clinician.`
    try { setAiText(await callClaudeDirect(prompt)) }
    catch { setAiText('AI summary failed. Check API key configuration.') }
    finally { setAiLoading(false) }
  }, [risk])

  return (
    <Layout title="Risk Analysis" abnormalCount={risk.alerts.length}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 24 }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 26 }}>Risk Stratification</div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text3)' }}>
          {totalCalcs} calculation{totalCalcs !== 1 ? 's' : ''} · {risk.alerts.length} alert{risk.alerts.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Hero */}
      <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '22px 28px', display: 'flex', alignItems: 'center', gap: 28, marginBottom: 22, flexWrap: 'wrap' }}>
        <div style={{ textAlign: 'center', minWidth: 90 }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 52, fontWeight: 500, color: riskColor(risk.overall), lineHeight: 1 }}>{risk.overall}</div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', marginTop: 4, letterSpacing: '0.08em' }}>COMPOSITE %</div>
        </div>
        <div style={{ width: 1, height: 60, background: 'var(--border)', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 18, fontWeight: 700, color: riskColor(risk.overall) }}>{riskLabel(risk.overall)} Risk</div>
          <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>
            {totalCalcs === 0
              ? 'Run calculations on the Calculators page to generate a risk profile.'
              : 'Composite score from cardiovascular, renal, septic and respiratory sub-scores.'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexShrink: 0 }}>
          <button onClick={() => router.push('/calculators')} style={{ padding: '9px 16px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text2)', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
            Add Calculations
          </button>
          <button onClick={generateSummary} disabled={aiLoading} style={{ padding: '9px 18px', background: 'var(--accent)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600, cursor: aiLoading ? 'not-allowed' : 'pointer', fontFamily: 'var(--font-sans)', opacity: aiLoading ? 0.6 : 1 }}>
            ✦ AI Summary
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Bars */}
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-serif)', fontSize: 17 }}>Domain Scores</div>
          <div style={{ padding: 20 }}>
            {totalCalcs === 0
              ? <div style={{ color: 'var(--text3)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No data yet</div>
              : <RiskBars cv={risk.cv} renal={risk.renal} septic={risk.septic} respiratory={risk.resp} overall={risk.overall} />
            }
          </div>
        </div>

        {/* Breakdown table */}
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-serif)', fontSize: 17 }}>Score Breakdown</div>
          {[
            { domain: 'Cardiovascular',    score: risk.cv,    driven: 'MAP · BMI · CHA₂DS₂-VASc · PP' },
            { domain: 'Renal',             score: risk.renal, driven: 'eGFR · FENa · Osmolality' },
            { domain: 'Septic/Infectious', score: risk.septic,driven: 'SOFA · APACHE II · GCS' },
            { domain: 'Respiratory',       score: risk.resp,  driven: 'A-a Gradient · DO₂' },
          ].map((row) => (
            <div key={row.domain} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 20px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{row.domain}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', marginTop: 1 }}>{row.driven}</div>
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 20, fontWeight: 500, color: riskColor(row.score), width: 44, textAlign: 'right' }}>{row.score}%</div>
              <span style={{ padding: '3px 9px', borderRadius: 5, fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, background: `${riskColor(row.score)}22`, color: riskColor(row.score) }}>{riskLabel(row.score)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* AI summary */}
      {(aiLoading || aiText) && (
        <div style={{ marginTop: 20 }}>
          <AIPanel loading={aiLoading} text={aiText} calcLabel="Risk Summary" onRegenerate={generateSummary} />
        </div>
      )}

      {/* Alerts */}
      {risk.alerts.length > 0 && (
        <div style={{ marginTop: 20, background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-serif)', fontSize: 17 }}>Contributing Alerts ({risk.alerts.length})</div>
          <div style={{ padding: '10px 14px' }}>
            {risk.alerts.map((a, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '11px 12px', borderRadius: 9, marginBottom: 7, border: '1px solid', borderColor: a.type === 'danger' ? 'rgba(239,68,68,0.25)' : 'rgba(245,158,11,0.25)', background: a.type === 'danger' ? 'rgba(239,68,68,0.05)' : 'rgba(245,158,11,0.05)' }}>
                <span style={{ color: a.type === 'danger' ? 'var(--red)' : 'var(--amber)', fontSize: 16 }}>{a.type === 'danger' ? '⚠' : '◉'}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: a.type === 'danger' ? '#fca5a5' : '#fcd34d' }}>{a.title}</div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{a.msg}</div>
                </div>
                <span style={{ padding: '3px 8px', borderRadius: 4, fontFamily: 'var(--font-mono)', fontSize: 10, fontWeight: 700, background: a.type === 'danger' ? 'rgba(239,68,68,0.15)' : 'rgba(245,158,11,0.12)', color: a.type === 'danger' ? 'var(--red)' : 'var(--amber)' }}>{a.type === 'danger' ? 'CRITICAL' : 'WARNING'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Layout>
  )
}
