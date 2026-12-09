import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { initialPortfolio, isEditableTemplate, templates } from './data'
import type { PortfolioSection, PortfolioState, TemplateId } from './types'
import { getPortfolioRecord, savePortfolioDraft } from './templates/publishApi'

type SaveStatus = 'Saved' | 'Saving…' | 'Unsaved changes' | 'Save failed' | 'Read-only'
type EditSession = {
  role: 'admin' | 'user'
  canEdit: boolean
  trial: null | { expiresAt: number; expired: boolean }
} | null

type PortfolioContextValue = {
  portfolio: PortfolioState
  templateResetNotice: boolean
  saveStatus: SaveStatus
  updatePortfolio: (updates: Partial<PortfolioState>) => void
  updateSection: (id: string, updates: Partial<PortfolioSection>) => void
  setTemplate: (id: TemplateId) => void
  addSection: (title: string) => string
  deleteSection: (id: string) => void
  moveSection: (id: string, direction: -1 | 1) => void
  saveNow: (state?: PortfolioState) => void
}

const STORAGE_KEY = 'portfolify-portfolio-v1'
const ACCOUNT_MIGRATION_KEY = 'portfolify-account-migration-v1'
const PortfolioContext = createContext<PortfolioContextValue | null>(null)

function hasEditAccess(session: EditSession) {
  return session?.role === 'admin' || (session?.canEdit === true && session.trial?.expired === false && Date.now() < session.trial.expiresAt)
}

function storageKey(email: string) {
  return `${STORAGE_KEY}:${encodeURIComponent(email.toLowerCase())}`
}

function readPortfolio(key: string): PortfolioState {
  let raw = window.localStorage.getItem(key)
  if (!raw && !window.localStorage.getItem(ACCOUNT_MIGRATION_KEY)) {
    const legacy = window.localStorage.getItem(STORAGE_KEY)
    if (legacy) {
      try {
        const saved = JSON.parse(legacy) as Partial<PortfolioState> | null
        if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
          raw = JSON.stringify({ ...saved, published: false })
          window.localStorage.setItem(key, raw)
        }
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error
      }
    }
    window.localStorage.setItem(ACCOUNT_MIGRATION_KEY, 'true')
  }
  if (!raw) return initialPortfolio
  try {
    const saved = JSON.parse(raw) as Partial<PortfolioState>
    return {
      ...initialPortfolio,
      ...saved,
      design: { ...initialPortfolio.design, ...saved.design },
      sections: Array.isArray(saved.sections) ? saved.sections : initialPortfolio.sections,
    }
  } catch (error) {
    if (error instanceof SyntaxError) return initialPortfolio
    throw error
  }
}

export function PortfolioProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const canEdit = session?.role === 'admin' || session?.canEdit === true
  const accountStorageKey = session ? storageKey(session.email) : ''
  const [portfolio, setPortfolio] = useState<PortfolioState>(initialPortfolio)
  const portfolioRef = useRef(portfolio)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('Read-only')
  const [templateResetNotice, setTemplateResetNotice] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (loading) return
    setReady(false)
    setTemplateResetNotice(false)
    let active = true
    const loadPortfolio = async () => {
      let next = accountStorageKey ? readPortfolio(accountStorageKey) : initialPortfolio
      let remoteLoadFailed = false
      if (accountStorageKey) {
        try {
          const record = await getPortfolioRecord()
          if (record?.draft) {
            next = {
              ...initialPortfolio,
              ...record.draft,
              slug: record.slug,
              published: record.status === 'PUBLISHED',
              domain: record.status === 'PUBLISHED' ? `${window.location.host}/p/${record.slug}` : '',
              design: { ...initialPortfolio.design, ...record.draft.design },
              sections: Array.isArray(record.draft.sections) ? record.draft.sections : initialPortfolio.sections,
            }
            window.localStorage.setItem(accountStorageKey, JSON.stringify(next))
          }
        } catch (error) {
          remoteLoadFailed = true
          console.error('Could not load the saved portfolio from the server.', error)
        }
      }
      const templateWasReset = !isEditableTemplate(next.templateId)
      if (templateWasReset) next = { ...next, templateId: initialPortfolio.templateId }
      if (!active) return
      setTemplateResetNotice(templateWasReset)
      portfolioRef.current = next
      setPortfolio(next)
      setSaveStatus(!canEdit ? 'Read-only' : remoteLoadFailed ? 'Save failed' : 'Saved')
      setReady(true)
    }
    void loadPortfolio().catch((error) => {
      console.error('Could not load the local portfolio.', error)
      if (!active) return
      portfolioRef.current = initialPortfolio
      setPortfolio(initialPortfolio)
      setSaveStatus('Save failed')
      setReady(true)
    })
    return () => { active = false }
  }, [accountStorageKey, canEdit, loading])

  const updatePortfolio = useCallback((updates: Partial<PortfolioState>) => {
    if (!hasEditAccess(session) || !ready) {
      setSaveStatus('Read-only')
      return
    }
    const updated = { ...portfolioRef.current, ...updates }
    portfolioRef.current = updated
    setPortfolio(updated)
    setSaveStatus('Unsaved changes')
  }, [ready, session])

  const updateSection = useCallback((id: string, updates: Partial<PortfolioSection>) => {
    if (!hasEditAccess(session) || !ready) {
      setSaveStatus('Read-only')
      return
    }
    const current = portfolioRef.current
    const updated = {
      ...current,
      sections: current.sections.map((section) => section.id === id ? { ...section, ...updates } : section),
    }
    portfolioRef.current = updated
    setPortfolio(updated)
    setSaveStatus('Unsaved changes')
  }, [ready, session])

  const setTemplate = useCallback((id: TemplateId) => {
    if (!hasEditAccess(session) || !ready) {
      setSaveStatus('Read-only')
      return
    }
    if (!isEditableTemplate(id)) return
    const current = portfolioRef.current
    const template = templates.find((item) => item.id === id)
    const updated = {
      ...current,
      templateId: id,
      ...(template ? { design: {
        ...current.design,
        accent: template.accent,
        font: template.font,
        pageColor: template.background,
        pageTextColor: template.foreground,
      } } : {}),
    }
    portfolioRef.current = updated
    setPortfolio(updated)
    setSaveStatus('Unsaved changes')
  }, [ready, session])

  const addSection = useCallback((title: string) => {
    if (!hasEditAccess(session) || !ready) {
      setSaveStatus('Read-only')
      return ''
    }
    const id = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`
    const updated = {
      ...portfolioRef.current,
      sections: [...portfolioRef.current.sections, { id, title, body: `Add your ${title.toLowerCase()} details here.`, visible: true }],
    }
    portfolioRef.current = updated
    setPortfolio(updated)
    setSaveStatus('Unsaved changes')
    return id
  }, [ready, session])

  const deleteSection = useCallback((id: string) => {
    if (!hasEditAccess(session) || !ready) {
      setSaveStatus('Read-only')
      return
    }
    const updated = { ...portfolioRef.current, sections: portfolioRef.current.sections.filter((section) => section.id !== id) }
    portfolioRef.current = updated
    setPortfolio(updated)
    setSaveStatus('Unsaved changes')
  }, [ready, session])

  const moveSection = useCallback((id: string, direction: -1 | 1) => {
    if (!hasEditAccess(session) || !ready) {
      setSaveStatus('Read-only')
      return
    }
    const current = portfolioRef.current
    const index = current.sections.findIndex((section) => section.id === id)
    const nextIndex = index + direction
    if (index < 0 || nextIndex < 0 || nextIndex >= current.sections.length) return
    const sections = [...current.sections]
    ;[sections[index], sections[nextIndex]] = [sections[nextIndex], sections[index]]
    const updated = { ...current, sections }
    portfolioRef.current = updated
    setPortfolio(updated)
    setSaveStatus('Unsaved changes')
  }, [ready, session])

  const saveNow = useCallback((state = portfolioRef.current) => {
    if (!hasEditAccess(session) || !ready || !accountStorageKey) {
      setSaveStatus('Read-only')
      return
    }
    try {
      window.localStorage.setItem(accountStorageKey, JSON.stringify(state))
      setSaveStatus('Saved')
    } catch {
      setSaveStatus('Save failed')
    }
  }, [accountStorageKey, ready, session])

  useEffect(() => {
    if (!ready || !hasEditAccess(session) || !accountStorageKey) return
    setSaveStatus('Saving…')
    const timeout = window.setTimeout(() => {
      if (!hasEditAccess(session)) {
        setSaveStatus('Read-only')
        return
      }
      const save = async () => {
        window.localStorage.setItem(accountStorageKey, JSON.stringify(portfolio))
        if (session?.email) await savePortfolioDraft(portfolio)
        setSaveStatus('Saved')
      }
      void save().catch((error) => {
        console.error('Could not save the portfolio.', error)
        setSaveStatus('Save failed')
      })
    }, 500)
    const saveBeforeNavigation = () => {
      if (!hasEditAccess(session)) return
      window.localStorage.setItem(accountStorageKey, JSON.stringify(portfolioRef.current))
    }
    window.addEventListener('beforeunload', saveBeforeNavigation)
    return () => {
      window.clearTimeout(timeout)
      window.removeEventListener('beforeunload', saveBeforeNavigation)
    }
  }, [accountStorageKey, portfolio, ready, session])

  const value = useMemo(() => ({
    portfolio, templateResetNotice, saveStatus, updatePortfolio, updateSection, setTemplate, addSection, deleteSection, moveSection, saveNow,
  }), [portfolio, templateResetNotice, saveStatus, updatePortfolio, updateSection, setTemplate, addSection, deleteSection, moveSection, saveNow])

  return <PortfolioContext.Provider value={value}>{children}</PortfolioContext.Provider>
}

export function usePortfolio() {
  const context = useContext(PortfolioContext)
  if (!context) throw new Error('usePortfolio must be used within PortfolioProvider')
  return context
}
