import axios from 'axios'
import Cookies from 'js-cookie'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = Cookies.get('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Handle 401 globally → redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== 'undefined') {
      Cookies.remove('token')
      Cookies.remove('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ─── Auth ──────────────────────────────────────────────────────────────────

export const authAPI = {
  register: (data) => api.post('/api/auth/register', data),
  login:    (data) => api.post('/api/auth/login', data),
  me:       ()     => api.get('/api/auth/me'),
  updateMe: (data) => api.put('/api/auth/me', data),
}

// ─── Calculators ──────────────────────────────────────────────────────────

export const calcAPI = {
  list:      ()     => api.get('/api/calculators/list'),
  calculate: (data) => api.post('/api/calculators/calculate', data),
  history:   ()     => api.get('/api/calculators/history'),
}

// ─── Patients ─────────────────────────────────────────────────────────────

export const patientAPI = {
  list:   ()         => api.get('/api/patients/'),
  create: (data)     => api.post('/api/patients/', data),
  get:    (id)       => api.get(`/api/patients/${id}`),
  update: (id, data) => api.put(`/api/patients/${id}`, data),
  delete: (id)       => api.delete(`/api/patients/${id}`),
}

// ─── Records ──────────────────────────────────────────────────────────────

export const recordAPI = {
  forPatient: (pid) => api.get(`/api/records/patient/${pid}`),
  get:        (id)  => api.get(`/api/records/${id}`),
  delete:     (id)  => api.delete(`/api/records/${id}`),
}

// ─── AI ───────────────────────────────────────────────────────────────────

export const aiAPI = {
  interpret:   (data) => api.post('/api/ai/interpret', data),
  riskSummary: (data) => api.post('/api/ai/risk-summary', data),
}

// ─── Direct Anthropic call (frontend, for instant feedback without saving) ──

export async function callClaudeDirect(prompt) {
  const apiKey = process.env.NEXT_PUBLIC_ANTHROPIC_KEY
  if (!apiKey) {
    return 'AI key not configured. Set NEXT_PUBLIC_ANTHROPIC_KEY or use the backend AI endpoint.'
  }
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 900,
      messages: [{ role: 'user', content: prompt }],
    }),
  })
  const data = await res.json()
  return data.content?.map((c) => c.text || '').join('') || 'No response.'
}

export default api
