import { useState } from 'react'
import { Columns2, Info } from 'lucide-react'
import { useAuth } from '../auth'
import { usePortfolio } from '../store'
import AccountMenu from './AccountMenu'

const links = [
  { href: '/templates', label: 'Templates' },
  { href: '/editor', label: 'Editor' },
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/publish', label: 'Publish' },
]

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a className="brand" href="/" aria-label="Portfolify home">
      <span className="brand-mark"><Columns2 size={17} strokeWidth={2.2} /></span>
      {!compact && <span>PORTFOLIFY</span>}
    </a>
  )
}

export function TrialBadge({ trial }: { trial?: { expiresAt: number; expired: boolean } | null }) {
  const [open, setOpen] = useState(false)
  if (!trial) return null
  const trialDays = Math.max(0, Math.ceil((trial.expiresAt - Date.now()) / 86400000))
  const label = trial.expired
    ? '7-Day Trial Expired · Read-only'
    : `7-Day Free Trial · ${trialDays} day${trialDays === 1 ? '' : 's'} left`

  return (
    <div className="trial-badge-wrap">
      <button
        type="button"
        className={`header-account-status trial-badge-btn ${trial.expired ? 'trial-expired' : ''}`}
        onClick={() => setOpen((v) => !v)}
        onBlur={(e) => {
          if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node)) setOpen(false)
        }}
        aria-expanded={open}
        title="View 7-day free trial terms"
      >
        <Info size={13} aria-hidden="true" />
        <span>{label}</span>
      </button>
      {open && (
        <div className="trial-popover" role="dialog" aria-label="7-Day Free Trial Terms">
          <strong>7-Day Free Trial</strong>
          <p>
            {trial.expired
              ? 'Your 7-day free trial has ended. Your saved portfolio remains safe, but editing and publishing are paused in read-only mode.'
              : `You have ${trialDays} day${trialDays === 1 ? '' : 's'} remaining in your 7-day free trial with full access to all templates, the live editor, and publishing.`}
          </p>
          <p className="trial-popover-terms">
            <strong>Terms:</strong> No credit card required. After 7 days, your workspace switches to read-only mode unless upgraded; your data is never deleted.
          </p>
        </div>
      )}
    </div>
  )
}

export function SiteHeader({ active }: { active?: string }) {
  const { session, loading, error, signIn } = useAuth()
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Brand />
        <nav className="primary-nav" aria-label="Primary navigation">
          {links.map((link) => (
            <a key={link.href} className={active === link.href ? 'active' : ''} href={link.href}>{link.label}</a>
          ))}
          {session?.role === 'admin' && <a className={active === '/admin/templates' ? 'active' : ''} href="/admin/templates">Manage templates</a>}
        </nav>
        <div className="header-actions">
          <TrialBadge trial={session?.trial} />
          {session ? <AccountMenu session={session} /> : <button className="button button-quiet sign-in-button" type="button" onClick={signIn} disabled={loading}><span className="sign-in-desktop">Sign in with Google</span><span className="sign-in-mobile">Sign in</span></button>}
          <a className="button button-primary header-cta" href="/editor">Build Your Portfolio</a>
          {error && <span className="header-auth-error" role="status">{error}</span>}
        </div>
      </div>
    </header>
  )
}

export function EditorHeader({ active = 'Canvas' }: { active?: string }) {
  const { saveStatus } = usePortfolio()
  const { session, signIn } = useAuth()
  return (
    <header className="editor-header">
      <div className="editor-brand-group">
        <Brand compact />
        <span className="editor-brand-name">PORTFOLIFY</span>
        <span className="slash">/</span>
        <span className="project-name">Kenji Takahashi — Systems</span>
        <span className={`save-pill ${saveStatus === 'Save failed' ? 'save-error' : ''} ${saveStatus === 'Read-only' ? 'save-readonly' : ''}`}>
          <span />{saveStatus}
        </span>
      </div>
      <div className="editor-toolbar-center">
        <div className="mode-tabs">
          {['Canvas', 'Content', 'Theme'].map((tab) => (
            <a href={tab === 'Theme' ? '/theme' : tab === 'Content' ? '/content' : '/editor'} key={tab} className={active === tab ? 'selected' : ''}>{tab}</a>
          ))}
        </div>
      </div>
      <div className="editor-header-actions">
        <TrialBadge trial={session?.trial} />
        {session?.role === 'admin' && <a className="button button-secondary compact-button" href="/admin/templates">Templates</a>}
        <a className="button button-secondary compact-button" href="/dashboard">Dashboard</a>
        {session ? <AccountMenu session={session} /> : <button className="button button-quiet compact-button" type="button" onClick={signIn}>Sign in</button>}
        <a className="button button-primary compact-button" href="/publish">Publish</a>
      </div>
    </header>
  )
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div><Brand /><span>© 2026 Portfolify Studio</span></div>
      <nav aria-label="Footer navigation">
        {links.map((link) => <a href={link.href} key={link.href}>{link.label}</a>)}
      </nav>
    </footer>
  )
}

