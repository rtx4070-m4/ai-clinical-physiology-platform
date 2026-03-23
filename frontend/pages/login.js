import { useState } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../hooks/useAuth'

export default function LoginPage() {
  const [mode, setMode]       = useState('login')   // login | register
  const [form, setForm]       = useState({ email: '', password: '', full_name: '', department: '' })
  const [error, setError]     = useState('')
  const [success, setSuccess] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const { login, register }   = useAuth()

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(''); setSuccess(''); setLoading(true)
    try {
      if (mode === 'login') {
        await login(form.email, form.password)
        router.replace('/dashboard')
      } else {
        await register({ email: form.email, password: form.password,
                         full_name: form.full_name, department: form.department })
        setSuccess('Account created. You can now sign in.')
        setMode('login')
        setForm({ ...form, full_name: '', department: '' })
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Something went wrong.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={s.page}>
      {/* Background grid */}
      <div style={s.grid} />

      <div style={s.card}>
        {/* Header */}
        <div style={s.header}>
          <div style={s.logoRow}>
            <div style={s.logoIcon}>✦</div>
            <div>
              <div style={s.logoTitle}>Clinical Physiology</div>
              <div style={s.logoSub}>Intelligence Platform</div>
            </div>
          </div>
          <div style={s.tagRow}>
            <span style={s.tag}>AI-Powered</span>
            <span style={s.tag}>22+ Calculators</span>
            <span style={s.tag}>Risk Analysis</span>
          </div>
        </div>

        {/* Tabs */}
        <div style={s.tabs}>
          {['login', 'register'].map((t) => (
            <button key={t} style={{ ...s.tab, ...(mode === t ? s.tabActive : {}) }}
              onClick={() => { setMode(t); setError(''); setSuccess('') }}>
              {t === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          ))}
        </div>

        {/* Alerts */}
        {error   && <div style={{ ...s.alert, ...s.alertErr }}>{error}</div>}
        {success && <div style={{ ...s.alert, ...s.alertOk }}>{success}</div>}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {mode === 'register' && (
            <>
              <Field label="Full Name"    value={form.full_name}  onChange={set('full_name')}  placeholder="Dr. Jane Smith"    required />
              <Field label="Department"   value={form.department} onChange={set('department')} placeholder="Intensive Care Unit" />
            </>
          )}
          <Field label="Email Address" type="email"    value={form.email}    onChange={set('email')}    placeholder="clinician@hospital.org" required />
          <Field label="Password"      type="password" value={form.password} onChange={set('password')} placeholder="••••••••"               required />

          <button type="submit" style={{ ...s.btn, opacity: loading ? 0.6 : 1 }} disabled={loading}>
            {loading
              ? 'Please wait…'
              : mode === 'login' ? 'Sign In →' : 'Create Account →'}
          </button>
        </form>

        <div style={s.footer}>
          {mode === 'login' ? "Don't have an account? " : 'Already registered? '}
          <button style={s.link} onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
            {mode === 'login' ? 'Register' : 'Sign In'}
          </button>
        </div>
      </div>

      <div style={s.bottomNote}>
        For clinical use only · Calculations require clinical judgment
      </div>
    </div>
  )
}

function Field({ label, type = 'text', value, onChange, placeholder, required }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 5, fontWeight: 500 }}>{label}</div>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder} required={required}
        style={{
          width: '100%', background: 'rgba(255,255,255,0.04)',
          border: '1px solid var(--border2)', borderRadius: 8,
          padding: '10px 14px', color: 'var(--text)',
          fontFamily: 'var(--font-sans)', fontSize: 14, outline: 'none',
        }}
        onFocus={(e) => { e.target.style.borderColor = 'var(--accent)' }}
        onBlur={(e)  => { e.target.style.borderColor = 'var(--border2)' }}
      />
    </div>
  )
}

const s = {
  page: {
    minHeight: '100vh', display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    background: 'var(--bg)', padding: 24, position: 'relative', overflow: 'hidden',
  },
  grid: {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    backgroundImage: 'linear-gradient(rgba(59,130,246,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(59,130,246,0.03) 1px, transparent 1px)',
    backgroundSize: '40px 40px',
  },
  card: {
    width: '100%', maxWidth: 420,
    background: 'var(--bg2)', border: '1px solid var(--border)',
    borderRadius: 16, padding: 32, position: 'relative', zIndex: 1,
    boxShadow: '0 40px 80px rgba(0,0,0,0.5)',
  },
  header: { marginBottom: 28 },
  logoRow: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 },
  logoIcon: { fontSize: 24, color: 'var(--accent)', lineHeight: 1 },
  logoTitle: { fontFamily: 'var(--font-serif)', fontSize: 20, color: 'var(--text)', lineHeight: 1.2 },
  logoSub: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent2)', letterSpacing: '0.1em', textTransform: 'uppercase', marginTop: 2 },
  tagRow: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  tag: { padding: '3px 8px', borderRadius: 4, background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.18)', color: 'var(--accent2)', fontFamily: 'var(--font-mono)', fontSize: 10, letterSpacing: '0.05em' },
  tabs: { display: 'flex', gap: 2, background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 3, marginBottom: 20 },
  tab: { flex: 1, padding: '8px 0', borderRadius: 6, border: 'none', background: 'none', color: 'var(--text2)', fontSize: 13, fontWeight: 500, cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'all 0.15s' },
  tabActive: { background: 'rgba(59,130,246,0.15)', color: 'var(--accent2)' },
  alert: { padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 4, border: '1px solid' },
  alertErr: { background: 'rgba(239,68,68,0.06)', borderColor: 'rgba(239,68,68,0.25)', color: '#fca5a5' },
  alertOk:  { background: 'rgba(34,197,94,0.06)',  borderColor: 'rgba(34,197,94,0.25)',  color: '#86efac'  },
  btn: {
    width: '100%', padding: '12px', background: 'var(--accent)',
    border: 'none', borderRadius: 8, color: '#fff', fontSize: 14, fontWeight: 600,
    cursor: 'pointer', fontFamily: 'var(--font-sans)', letterSpacing: '0.01em',
    transition: 'background 0.15s', marginTop: 4,
  },
  footer: { textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text2)' },
  link: { background: 'none', border: 'none', color: 'var(--accent2)', cursor: 'pointer', fontSize: 13, textDecoration: 'underline', fontFamily: 'var(--font-sans)' },
  bottomNote: { marginTop: 24, fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--font-mono)', letterSpacing: '0.05em', position: 'relative', zIndex: 1 },
}
