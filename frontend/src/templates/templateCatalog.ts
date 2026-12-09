import { useCallback, useEffect, useState } from 'react'
import { templates, type Template } from '../data'
import { listCustomTemplates, type CustomTemplateRecord } from './customTemplateApi'

const customColors = {
  background: '#14161A',
  foreground: '#DFE3EA',
  muted: '#8C94A5',
  border: '#2F3440',
  accent: '#FF6C37',
  font: '"DM Sans", system-ui, sans-serif',
}

export function toCatalogTemplate(item: CustomTemplateRecord): Template {
  return {
    id: item.id,
    name: item.name,
    description: item.description,
    category: item.category,
    label: 'Imported static site',
    previewTitle: item.name,
    ...customColors,
    mark: item.name.toUpperCase(),
    previewUrl: item.previewUrl,
    previewVideoUrl: item.previewVideoUrl,
    previewImageUrls: item.previewImageUrls,
    templateType: 'html-css-js',
    syncProfile: true,
  }
}

export function useTemplateCatalog() {
  const [customTemplates, setCustomTemplates] = useState<CustomTemplateRecord[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      setCustomTemplates(await listCustomTemplates())
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load imported templates.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return {
    templates: [...templates, ...customTemplates.map(toCatalogTemplate)],
    customTemplates,
    error,
    loading,
    refresh,
  }
}
