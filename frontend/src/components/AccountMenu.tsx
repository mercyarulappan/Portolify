import { useEffect, useRef, useState } from 'react'
import { LogOut } from 'lucide-react'
import type { AuthSession } from '../auth'
import { useAuth } from '../auth'

export default function AccountMenu({ session }: { session: AuthSession }) {
  const { signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [error, setError] = useState('')
  const menuRef = useRef<HTMLDivElement>(null)
  const initial = session.name.trim().charAt(0).toLocaleUpperCase() || session.email.charAt(0).toLocaleUpperCase()

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('keydown', dismissOnEscape)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('keydown', dismissOnEscape)
    }
  }, [])

  async function handleSignOut() {
    setSigningOut(true)
    setError('')
    try {
      await signOut()
      setOpen(false)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not sign out.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="account-menu" ref={menuRef}>
      <button
        className="account-trigger"
        type="button"
        aria-label={`Account menu for ${session.name}`}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => { setOpen((value) => !value); setError('') }}
      >
        <span className="account-avatar" aria-hidden="true">{initial}</span>
      </button>
      {open && <div className="account-popover" role="menu">
        <div className="account-identity">
          <span className="account-name">{session.name}</span>
          <span className="account-email">{session.email}</span>
          <span className="account-role">
            {session.role === 'admin'
              ? 'Administrator'
              : session.trial
                ? session.trial.expired
                  ? '7-day trial expired · read-only'
                  : `7-day free trial · ${Math.max(0, Math.ceil((session.trial.expiresAt - Date.now()) / 86400000))} day${Math.max(0, Math.ceil((session.trial.expiresAt - Date.now()) / 86400000)) === 1 ? '' : 's'} left`
                : 'Portfolio account'}
          </span>
        </div>
        <button className="account-signout" type="button" role="menuitem" disabled={signingOut} onClick={() => void handleSignOut()}>
          <LogOut size={15} />
          {signingOut ? 'Signing out…' : 'Sign out'}
        </button>
        {error && <p className="account-error" role="alert">{error}</p>}
      </div>}
    </div>
  )
}
