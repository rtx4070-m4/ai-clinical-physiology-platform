import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/router'
import Cookies from 'js-cookie'
import Layout from '../components/Layout'
import CalcCard from '../components/CalcCard'
import AIPanel from '../components/AIPanel'
import { CALCULATORS, CATEGORIES } from '../lib/calculators'
import { setResult as saveResult, computeRiskFromSession } from '../store/sessionStore'
import { callClaudeDirect } from '../lib/api'

export default function CalculatorsPage() {
  const router = useRouter()
  const [category, setCategory]   = useState('All')
  const [aiLoading, setAiLoading] = useState(false)
  const [aiText, setAiText]       = useState('')
  const [aiCalcLabel, setAiLabel] = useState('')
  const [aiCtx, setAiCtx]         = useState(null)
  const [abnormal, setAbnormal]   = useState(0)

  useEffect(() => {
    if (!Cookies.get('token')) { router.replace('/login'); return }
    setAbnormal(computeRiskFromSession().alerts.length)
  }, [])

  const filtered = Object.entries(CALCULATORS).filter(
    ([, c]) => category === 'All' || c.category === category
  )

  const handleResult = useCallback((calcKey, result, inputs) => {
    saveResult(calcKey, result, inputs)
    setAbnormal(computeRiskFromSession().alerts.length)
  }, [])

  const handleAIRequest = useCallback(async (calcKey, result, inputs) => {
    const calc = CALCULATORS[calcKey]
    setAiLoading(true); setAiText(''); setAiLabel(calc.label)
    setAiCtx({ calcKey, result, inputs })
    const fieldLines = calc.fields.map((f) => `  ${f.label}: ${inputs[f.id] ?? 'N/A'}`).join('\n')
    const prompt = `You are a clinical decision support AI embedded in a hospital physiology platform.
A clinician has requested interpretation of the following result.

Calculator: ${calc.label} (${calc.category})
Input values:
${fieldLines}
Result: ${result.value} ${result.unit}${result.category ? ` — ${result.category}` : ''}
Status: ${result.isAbnormal ? 'ABNORMAL ⚠️' : 'Within normal range ✓'}

Provide a concise, clinically actionable interpretation with exactly these four sections:

**Clinical Significance**
What this result means physiologically and in the clinical context.

**Potential Causes**
${result.isAbnormal ? 'The most likely causes of this abnormal result.' : 'Factors that could shift this value from normal.'}

**Clinical Actions**
Specific, prioritised clinical steps to consider based on this result.

**Caveats & Limitations**
Important limitations of this calculation or result to keep in mind.

Be direct and practical. This is a tool for trained clinicians.`
    try {
      const text = await callClaudeDirect(prompt)
      setAiText(text)
    } catch {
      setAiText('AI interpretation failed. Check your API key configuration.')
    } finally {
      setAiLoading(false)
    }
  }, [])

  return (
    <Layout title="Physiology Calculators" abnormalCount={abnormal}>
      {/* Filter chips */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
        {['All', ...CATEGORIES].map((cat) => (
          <button key={cat} onClick={() => setCategory(cat)} style={{
            padding: '6px 13px', borderRadius: 999, cursor: 'pointer',
            fontFamily: 'var(--font-mono)', fontSize: 11, letterSpacing: '0.04em',
            border: `1px solid ${category === cat ? 'var(--accent)' : 'var(--border)'}`,
            background: category === cat ? 'rgba(59,130,246,0.1)' : 'none',
            color: category === cat ? 'var(--accent2)' : 'var(--text2)',
            transition: 'all 0.12s',
          }}>
            {cat}
          </button>
        ))}
      </div>

      {/* Heading */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 20 }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 22 }}>
          {category === 'All' ? 'All Calculators' : category}
        </div>
        <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text3)' }}>
          {filtered.length} shown
        </div>
      </div>

      {/* Grid + AI panel */}
      <div style={{ display: 'grid', gridTemplateColumns: (aiLoading || aiText) ? '1fr 390px' : '1fr', gap: 24, alignItems: 'start' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 14 }}>
          {filtered.map(([key, calc]) => (
            <CalcCard key={key} calcKey={key} calc={calc} onResult={handleResult} onAIRequest={handleAIRequest} />
          ))}
        </div>
        {(aiLoading || aiText) && (
          <div style={{ position: 'sticky', top: 76 }}>
            <AIPanel loading={aiLoading} text={aiText} calcLabel={aiCalcLabel}
              onRegenerate={() => aiCtx && handleAIRequest(aiCtx.calcKey, aiCtx.result, aiCtx.inputs)} />
          </div>
        )}
      </div>
    </Layout>
  )
}
