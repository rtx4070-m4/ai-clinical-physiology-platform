import { useState, useEffect } from 'react'
import { useRouter } from 'next/router'
import Cookies from 'js-cookie'
import Layout from '../components/Layout'
import { patientAPI } from '../lib/api'

export default function PatientsPage() {
  const router = useRouter()
  const [patients, setPatients]   = useState([])
  const [loading, setLoading]     = useState(true)
  const [showForm, setShowForm]   = useState(false)
  const [form, setForm]           = useState({ mrn: '', full_name: '', date_of_birth: '', sex: '', ward: '', diagnosis: '', weight_kg: '', height_cm: '' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving]       = useState(false)
  const [search, setSearch]       = useState('')

  useEffect(() => {
    if (!Cookies.get('token')) { router.replace('/login'); return }
    load()
  }, [])

  async function load() {
    setLoading(true)
    try { const { data } = await patientAPI.list(); setPatients(data) }
    catch { setPatients([]) }
    finally { setLoading(false) }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function handleCreate(e) {
    e.preventDefault(); setFormError(''); setSaving(true)
    try {
      const payload = {
        mrn: form.mrn, full_name: form.full_name,
        date_of_birth: form.date_of_birth || undefined,
        sex: form.sex || undefined,
        ward: form.ward || undefined,
        diagnosis: form.diagnosis || undefined,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : undefined,
        height_cm: form.height_cm ? parseFloat(form.height_cm) : undefined,
      }
      await patientAPI.create(payload)
      setForm({ mrn: '', full_name: '', date_of_birth: '', sex: '', ward: '', diagnosis: '', weight_kg: '', height_cm: '' })
      setShowForm(false)
      load()
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to create patient.')
    } finally { setSaving(false) }
  }

  async function handleDelete(id) {
    if (!confirm('Delete this patient and all their records?')) return
    try { await patientAPI.delete(id); load() } catch {}
  }

  const filtered = patients.filter((p) =>
    search === '' ||
    p.full_name.toLowerCase().includes(search.toLowerCase()) ||
    p.mrn.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <Layout title="Patients">
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
        <div style={{ fontFamily: 'var(--font-serif)', fontSize: 26, flex: 1 }}>Patients</div>
        <input value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or MRN…"
          style={{ padding: '8px 14px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text)', fontSize: 13, outline: 'none', width: 220, fontFamily: 'var(--font-sans)' }} />
        <button onClick={() => setShowForm(!showForm)}
          style={{ padding: '9px 18px', background: 'var(--accent)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
          {showForm ? '✕ Cancel' : '+ New Patient'}
        </button>
      </div>

      {/* Create form */}
      {showForm && (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border2)', borderRadius: 'var(--radius)', padding: 24, marginBottom: 24 }}>
          <div style={{ fontFamily: 'var(--font-serif)', fontSize: 18, marginBottom: 18 }}>New Patient</div>
          {formError && <div style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.25)', color: '#fca5a5', fontSize: 13, marginBottom: 14 }}>{formError}</div>}
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              {[
                { k: 'mrn',           label: 'MRN *',           req: true,  type: 'text'   },
                { k: 'full_name',     label: 'Full Name *',     req: true,  type: 'text'   },
                { k: 'date_of_birth', label: 'Date of Birth',   req: false, type: 'date'   },
                { k: 'sex',           label: 'Sex',             req: false, type: 'text', placeholder: 'Male / Female / Other' },
                { k: 'ward',          label: 'Ward',            req: false, type: 'text'   },
                { k: 'diagnosis',     label: 'Primary Diagnosis',req: false, type: 'text'  },
                { k: 'weight_kg',     label: 'Weight (kg)',     req: false, type: 'number' },
                { k: 'height_cm',     label: 'Height (cm)',     req: false, type: 'number' },
              ].map((f) => (
                <div key={f.k}>
                  <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 4, fontWeight: 500 }}>{f.label}</div>
                  <input type={f.type} value={form[f.k]} onChange={set(f.k)} required={f.req}
                    placeholder={f.placeholder || ''}
                    style={{ width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', borderRadius: 7, padding: '8px 12px', color: 'var(--text)', fontSize: 13, outline: 'none', fontFamily: 'var(--font-sans)' }} />
                </div>
              ))}
            </div>
            <div style={{ marginTop: 18, display: 'flex', gap: 10 }}>
              <button type="submit" disabled={saving}
                style={{ padding: '10px 22px', background: 'var(--accent)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'var(--font-sans)', opacity: saving ? 0.6 : 1 }}>
                {saving ? 'Saving…' : 'Create Patient'}
              </button>
              <button type="button" onClick={() => setShowForm(false)}
                style={{ padding: '10px 18px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text2)', fontSize: 13, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Patient list */}
      {loading ? (
        <div style={{ color: 'var(--text3)', fontSize: 13, padding: 24, textAlign: 'center' }}>Loading patients…</div>
      ) : filtered.length === 0 ? (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 40, textAlign: 'center' }}>
          <div style={{ fontSize: 28, marginBottom: 12 }}>👤</div>
          <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text)', marginBottom: 6 }}>No patients found</div>
          <div style={{ fontSize: 13, color: 'var(--text3)' }}>{search ? 'Try a different search term.' : 'Create your first patient using the button above.'}</div>
        </div>
      ) : (
        <div style={{ background: 'var(--card-bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px 100px 80px 60px', padding: '10px 20px', borderBottom: '1px solid var(--border)', fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', letterSpacing: '0.07em', textTransform: 'uppercase' }}>
            <span>Patient</span><span>Diagnosis</span><span>Ward</span><span>DOB</span><span>Sex</span><span>Actions</span>
          </div>
          {filtered.map((p) => (
            <div key={p.id} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 80px 100px 80px 60px', padding: '13px 20px', borderBottom: '1px solid var(--border)', alignItems: 'center', transition: 'background 0.1s' }}
              onMouseEnter={(e) => e.currentTarget.style.background = 'var(--card-hover)'}
              onMouseLeave={(e) => e.currentTarget.style.background = ''}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{p.full_name}</div>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text3)', marginTop: 1 }}>MRN: {p.mrn}</div>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>{p.diagnosis || '—'}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>{p.ward || '—'}</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text2)' }}>{p.date_of_birth || '—'}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>{p.sex || '—'}</div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => handleDelete(p.id)}
                  style={{ padding: '4px 9px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 5, color: 'var(--red)', fontSize: 11, cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                  Del
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 12, fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text3)' }}>
        {filtered.length} of {patients.length} patient{patients.length !== 1 ? 's' : ''}
      </div>
    </Layout>
  )
}
