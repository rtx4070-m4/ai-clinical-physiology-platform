import { useState } from 'react'
import { useRouter } from 'next/router'
import { useAuth } from '../hooks/useAuth'

const NAV_ITEMS = [
  { id: 'dashboard',   label: 'Dashboard',    icon: '◉',  href: '/dashboard'   },
  { id: 'calculators', label: 'Calculators',  icon: '⊞',  href: '/calculators' },
  { id: 'risk',        label: 'Risk Analysis', icon: '◈', href: '/risk'        },
  { id: 'alerts',      label: 'Alerts',        icon: '◬', href: '/alerts'      },
  { id: 'patients',    label: 'Patients',      icon: '👤', href: '/patients'    },
  { id: 'history',     label: 'History',       icon: '◷', href: '/history'     },
]

export default function Layout({ children, title, abnormalCount = 0 }) {
  const router       = useRouter()
  const { user, logout } = useAuth()
  const active       = router.pathname.replace('/', '') || 'dashboard'
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div style={s.app}>
      {/* Sidebar */}
      <aside style={s.sidebar}>
        <div style={s.sidebarLogo}>
          <div style={s.logoTitle}>Clinical Physiology<br />Intelligence</div>
          <div style={s.logoSub}>✦ AI-Powered Platform</div>
        </div>

        <nav style={s.nav}>
          <div style={s.navLabel}>Navigation</div>
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.id
            const showBadge = item.id === 'alerts' && abnormalCount > 0
            return (
              <button key={item.id}
                style={{ ...s.navItem, ...(isActive ? s.navItemActive : {}) }}
                onClick={() => router.push(item.href)}>
                <span style={s.navIcon}>{item.icon}</span>
                <span style={{ flex: 1, textAlign: 'left' }}>{item.label}</span>
                {showBadge && (
                  <span style={s.badge}>{abnormalCount}</span>
                )}
              </button>
            )
          })}
        </nav>

        {user && (
          <div style={s.sidebarFooter}>
            <div style={s.userRow}>
              <div style={s.userAvatar}>{user.full_name?.[0] || '?'}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={s.userName}>{user.full_name}</div>
                <div style={s.userRole}>{user.role}</div>
              </div>
            </div>
            <button style={s.logoutBtn} onClick={logout}>Sign Out</button>
          </div>
        )}
      </aside>

      {/* Main */}
      <div style={s.main}>
        {/* Topbar */}
        <div style={s.topbar}>
          <div style={s.topbarTitle}>{title}</div>
          <div style={s.topbarRight}>
            <div style={s.statusPill}>
              <div style={s.statusDot} />
              <span>AI Engine</span>
            </div>
            {abnormalCount > 0 && (
              <div style={s.alertBadge} onClick={() => router.push('/alerts')}>
                ◬ {abnormalCount} alert{abnormalCount !== 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>

        {/* Page content */}
        <div style={s.content}>
          {children}
        </div>
      </div>
    </div>
  )
}

const s = {
  app: { display: 'flex', minHeight: '100vh', background: 'var(--bg)' },
  sidebar: {
    width: 256, minHeight: '100vh', background: 'var(--bg2)',
    borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column',
    position: 'fixed', top: 0, left: 0, zIndex: 100, overflowY: 'auto',
  },
  sidebarLogo: { padding: '24px 20px 18px', borderBottom: '1px solid var(--border)' },
  logoTitle: { fontFamily: 'var(--font-serif)', fontSize: 17, color: 'var(--text)', lineHeight: 1.3 },
  logoSub: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--accent)', letterSpacing: '0.1em', marginTop: 5, textTransform: 'uppercase' },
  nav: { padding: '12px 10px', flex: 1 },
  navLabel: { fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text3)', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '6px 10px', marginBottom: 2 },
  navItem: {
    display: 'flex', alignItems: 'center', gap: 9,
    padding: '8px 12px', borderRadius: 8,
    border: 'none', background: 'none', color: 'var(--text2)',
    fontSize: 13, fontWeight: 500, cursor: 'pointer', width: '100%',
    fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
    marginBottom: 1,
  },
  navItemActive: { background: 'rgba(59,130,246,0.1)', color: 'var(--accent2)' },
  navIcon: { fontSize: 14, width: 18, textAlign: 'center', flexShrink: 0 },
  badge: {
    background: 'var(--red)', color: '#fff', borderRadius: 999,
    fontSize: 10, fontFamily: 'var(--font-mono)', padding: '1px 6px', fontWeight: 700,
  },
  sidebarFooter: { padding: '14px 16px', borderTop: '1px solid var(--border)', marginTop: 'auto' },
  userRow: { display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 },
  userAvatar: {
    width: 32, height: 32, borderRadius: '50%',
    background: 'rgba(59,130,246,0.2)', color: 'var(--accent2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontSize: 13, fontWeight: 700, flexShrink: 0,
  },
  userName: { fontSize: 13, fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  userRole: { fontSize: 11, color: 'var(--text3)', fontFamily: 'var(--font-mono)', textTransform: 'capitalize' },
  logoutBtn: {
    width: '100%', padding: '7px', background: 'rgba(255,255,255,0.03)',
    border: '1px solid var(--border)', borderRadius: 7,
    color: 'var(--text3)', fontSize: 12, cursor: 'pointer',
    fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
  },
  main: { marginLeft: 256, flex: 1, display: 'flex', flexDirection: 'column', minHeight: '100vh' },
  topbar: {
    position: 'sticky', top: 0, zIndex: 50,
    background: 'rgba(7,8,10,0.88)', backdropFilter: 'blur(14px)',
    borderBottom: '1px solid var(--border)',
    padding: '0 32px', height: 60,
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  topbarTitle: { fontFamily: 'var(--font-serif)', fontSize: 20, fontStyle: 'italic', color: 'var(--text)', letterSpacing: '-0.01em' },
  topbarRight: { display: 'flex', alignItems: 'center', gap: 10 },
  statusPill: {
    display: 'flex', alignItems: 'center', gap: 6,
    padding: '5px 12px', borderRadius: 999,
    border: '1px solid var(--border2)', fontFamily: 'var(--font-mono)',
    fontSize: 11, color: 'var(--text2)',
  },
  statusDot: { width: 6, height: 6, borderRadius: '50%', background: 'var(--green)', boxShadow: '0 0 8px var(--green)', animation: 'none' },
  alertBadge: {
    padding: '5px 12px', borderRadius: 999, cursor: 'pointer',
    background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
    color: '#fca5a5', fontFamily: 'var(--font-mono)', fontSize: 11,
  },
  content: { flex: 1, padding: '32px' },
}
