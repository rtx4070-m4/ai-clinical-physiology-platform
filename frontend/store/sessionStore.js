/**
 * Simple in-memory session store for calculation results.
 * Used to share state across pages without a full state management library.
 * Persisted to sessionStorage so page navigation doesn't lose data.
 */

const KEY = 'cp_session'

function load() {
  if (typeof window === 'undefined') return { results: {}, inputs: {}, history: [] }
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : { results: {}, inputs: {}, history: [] }
  } catch {
    return { results: {}, inputs: {}, history: [] }
  }
}

function save(state) {
  if (typeof window === 'undefined') return
  try { sessionStorage.setItem(KEY, JSON.stringify(state)) } catch {}
}

export function getSession() { return load() }

export function setResult(calcKey, result, inputs) {
  const state = load()
  state.results[calcKey] = result
  state.inputs[calcKey]  = inputs
  state.history = [
    { calcKey, result, inputs, time: new Date().toISOString() },
    ...state.history.slice(0, 99),
  ]
  save(state)
}

export function clearSession() {
  if (typeof window !== 'undefined') sessionStorage.removeItem(KEY)
}

export function computeRiskFromSession() {
  const { results } = load()
  let cv = 0, renal = 0, septic = 0, resp = 0
  const alerts = []

  Object.entries(results).forEach(([calcKey, r]) => {
    if (!r?.isAbnormal) return
    const v = parseFloat(r.value)

    if (calcKey === 'map') {
      cv += v < 65 ? 40 : 20
      alerts.push({ type: v < 65 ? 'danger' : 'warning', title: `Low MAP: ${r.value} ${r.unit}`, msg: 'Risk of end-organ hypoperfusion.' })
    }
    if (calcKey === 'egfr') {
      renal += v < 15 ? 80 : v < 30 ? 55 : 30
      alerts.push({ type: v < 30 ? 'danger' : 'warning', title: `Reduced eGFR: ${r.value}`, msg: r.category || '' })
    }
    if (calcKey === 'sofa') {
      septic += v >= 6 ? 70 : 35
      alerts.push({ type: v >= 6 ? 'danger' : 'warning', title: `SOFA Score: ${r.value}`, msg: r.category || '' })
    }
    if (calcKey === 'apache2' && v > 20) {
      septic += 30
      alerts.push({ type: v > 30 ? 'danger' : 'warning', title: `APACHE II: ${r.value}`, msg: r.category || '' })
    }
    if (calcKey === 'gcs') {
      alerts.push({ type: v <= 8 ? 'danger' : 'warning', title: `GCS: ${r.value}`, msg: r.category || '' })
      cv += 10
    }
    if (calcKey === 'aa_gradient') {
      resp += 35
      alerts.push({ type: 'warning', title: `Elevated A-a Gradient: ${r.value}`, msg: r.category || '' })
    }
    if (calcKey === 'do2') {
      resp += parseFloat(r.value) < 400 ? 50 : 25
      alerts.push({ type: parseFloat(r.value) < 400 ? 'danger' : 'warning', title: `O₂ Delivery: ${r.value}`, msg: r.category || '' })
    }
    if (calcKey === 'anion_gap') {
      alerts.push({ type: 'warning', title: `Elevated Anion Gap: ${r.value}`, msg: r.category || '' })
    }
    if (calcKey === 'chadsvasc' && v >= 2) {
      cv += 20
      alerts.push({ type: 'warning', title: `CHA₂DS₂-VASc: ${r.value}`, msg: r.category || '' })
    }
    if (calcKey === 'fena') {
      renal += 15
      alerts.push({ type: 'warning', title: `Elevated FENa: ${r.value}%`, msg: r.category || '' })
    }
    if (calcKey === 'bmi' && v >= 25) cv += 10
    if (calcKey === 'meld') {
      alerts.push({ type: v >= 25 ? 'danger' : 'warning', title: `MELD-Na: ${r.value}`, msg: r.category || '' })
    }
  })

  return {
    cv:     Math.min(cv,    100),
    renal:  Math.min(renal, 100),
    septic: Math.min(septic,100),
    resp:   Math.min(resp,  100),
    overall:Math.min(Math.round((cv + renal + septic + resp) / 4), 100),
    alerts,
  }
}
