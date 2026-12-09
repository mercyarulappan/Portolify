import { useState, type FormEvent } from 'react'
import { BookOpen, LockKeyhole, Plus, Trash2, Upload } from 'lucide-react'
import { useAuth } from '../auth'
import { Footer, SiteHeader } from '../components/SiteChrome'
import { deleteCustomTemplate, uploadCustomTemplate, uploadCustomTemplatePreviewImage, uploadCustomTemplatePreviewVideo } from '../templates/customTemplateApi'
import { useTemplateCatalog } from '../templates/templateCatalog'

export default function AdminTemplatesPage() {
  const { customTemplates, error: catalogError, loading, refresh } = useTemplateCatalog()
  const { session, loading: authLoading, signIn } = useAuth()
  const authorized = session?.role === 'admin'
  const [name, setName] = useState('')
  const [category, setCategory] = useState('Creative')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [previewVideo, setPreviewVideo] = useState<File | null>(null)
  const [previewImages, setPreviewImages] = useState<File[]>([])
  const [previewVideoFiles, setPreviewVideoFiles] = useState<Record<string, File>>({})
  const [previewImageFiles, setPreviewImageFiles] = useState<Record<string, File[]>>({})
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submitTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file) {
      setError('Choose a ZIP file to upload.')
      return
    }
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const template = await uploadCustomTemplate(file, { name: name.trim(), category: category.trim(), description: description.trim() })
      let videoError = ''
      if (previewVideo) {
        try {
          await uploadCustomTemplatePreviewVideo(template.id, previewVideo)
        } catch (reason) {
          videoError = reason instanceof Error ? reason.message : 'Preview video upload failed.'
        }
      }
      let imageError = ''
      for (const imgFile of previewImages.slice(0, 5)) {
        try {
          await uploadCustomTemplatePreviewImage(template.id, imgFile)
        } catch (reason) {
          imageError = reason instanceof Error ? reason.message : 'Preview photo upload failed.'
        }
      }
      setName('')
      setDescription('')
      setFile(null)
      setPreviewVideo(null)
      setPreviewImages([])
      const input = document.getElementById('template-archive') as HTMLInputElement | null
      if (input) input.value = ''
      const videoInput = document.getElementById('template-preview-video') as HTMLInputElement | null
      if (videoInput) videoInput.value = ''
      const imageInput = document.getElementById('template-preview-images') as HTMLInputElement | null
      if (imageInput) imageInput.value = ''
      await refresh()
      if (videoError || imageError) setError(`Template was added, but some preview media could not be uploaded: ${[videoError, imageError].filter(Boolean).join(' ')}`)
      else setMessage('Preview-only template added to the shared gallery.')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Template upload failed.')
    } finally {
      setBusy(false)
    }
  }

  async function removeTemplate(id: string, templateName: string) {
    if (!window.confirm(`Remove "${templateName}" from the shared template library?`)) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await deleteCustomTemplate(id)
      await refresh()
      setMessage(`${templateName} was removed from the library.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not remove the template.')
    } finally {
      setBusy(false)
    }
  }

  async function uploadPreviewVideo(id: string, templateName: string) {
    const video = previewVideoFiles[id]
    if (!video) return
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await uploadCustomTemplatePreviewVideo(id, video)
      setPreviewVideoFiles((current) => {
        const next = { ...current }
        delete next[id]
        return next
      })
      const input = document.getElementById(`template-video-${id}`) as HTMLInputElement | null
      if (input) input.value = ''
      await refresh()
      setMessage(`${templateName} preview video updated.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Preview video upload failed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="public-page">
      <SiteHeader />
      <main className="page-container admin-template-main">
        <section className="admin-template-heading">
          <div><span className="section-kicker">TEMPLATE LIBRARY / ADMIN</span><h1>Manage shared templates</h1><p>Upload a ready-to-preview static website. It appears in the gallery for everyone using this Portfolify server.</p></div>
        </section>

        {!authorized ? <section className="admin-template-panel admin-access-panel">
          <div><h2>Admin access</h2><p>{authLoading ? 'Checking your Google sign-in…' : session ? 'This Google account has trial access. Sign in with one of the designated administrator accounts to manage templates.' : 'Only the two administrator Google accounts can manage templates.'}</p></div>
          <button type="button" className="button button-primary" disabled={authLoading} onClick={signIn}><LockKeyhole size={15} /> {session ? 'Switch Google account' : 'Sign in with Google'}</button>
        </section> : <>
          <section className="admin-template-panel">
            <div className="admin-panel-heading"><div><h2><Upload size={17} /> Add a preview-only template</h2><p>Only the six built-in templates can be edited. Uploaded ZIP templates are available to preview and download. ZIPs up to 20 MB and 5,000 files are accepted.</p></div></div>
            <form className="admin-template-form" onSubmit={(event) => void submitTemplate(event)}>
              <label className="admin-field"><span>Template name</span><input required maxLength={70} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Sakura & Ink" /></label>
              <label className="admin-field"><span>Category</span><input required maxLength={40} value={category} onChange={(event) => setCategory(event.target.value)} placeholder="e.g. Designer" /></label>
              <label className="admin-field admin-field-wide"><span>Description</span><textarea required maxLength={240} rows={3} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Describe the template's visual style and intended audience." /></label>
              <label className="admin-field admin-field-wide admin-file-field" htmlFor="template-archive"><span>Static site ZIP</span><input id="template-archive" required type="file" accept=".zip,application/zip" onChange={(event) => setFile(event.target.files?.[0] ?? null)} /><small>{file ? `${file.name} · ${(file.size / 1024 / 1024).toFixed(1)} MB` : 'Include the generated site output, assets, fonts, and styles.'}</small></label>
              <label className="admin-field admin-field-wide admin-file-field" htmlFor="template-preview-video"><span>Preview video (optional)</span><input id="template-preview-video" type="file" accept=".mp4,.webm,video/mp4,video/webm" onChange={(event) => setPreviewVideo(event.target.files?.[0] ?? null)} /><small>{previewVideo ? `${previewVideo.name} · ${(previewVideo.size / 1024 / 1024).toFixed(1)} MB` : 'MP4 or WebM, up to 20 MB. Shown in the gallery instead of the live-site frame.'}</small></label>
              <label className="admin-field admin-field-wide admin-file-field" htmlFor="template-preview-images"><span>Preview photos (optional, up to 5)</span><input id="template-preview-images" type="file" accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif" multiple onChange={(event) => setPreviewImages(Array.from(event.target.files ?? []).slice(0, 5))} /><small>{previewImages.length ? `${previewImages.length} photo${previewImages.length === 1 ? '' : 's'} selected` : 'PNG, JPG, WebP, or GIF (up to 5 photos, 10 MB each). Can be used alongside or instead of a video.'}</small></label>
              <details id="zip-format" className="admin-zip-help"><summary><BookOpen size={14} /> ZIP format guide</summary><p>Upload a production build, not a source project. Keep <code>index.html</code> and its asset folders together. Exclude <code>node_modules</code>, <code>.git</code>, and source files.</p></details>
              <div className="admin-form-actions"><a href="#zip-format" className="admin-help-link"><BookOpen size={14} /> ZIP format guide</a><button type="submit" className="button button-primary" disabled={busy || !file}><Plus size={15} /> {busy ? 'Uploading…' : 'Add to library'}</button></div>
            </form>
          </section>

          <section className="admin-template-panel admin-library-panel">
            <div className="admin-panel-heading"><div><h2>Imported templates <span className="admin-count">{customTemplates.length}</span></h2><p>Removing a template takes it out of the shared gallery and deletes its stored site files.</p></div></div>
            {catalogError ? <p className="admin-feedback error" role="alert">{catalogError}</p> : loading ? <p className="admin-library-empty">Loading shared templates…</p> : customTemplates.length ? <ul className="admin-template-list">{customTemplates.map((template) => <li key={template.id}>
              <div><strong>{template.name}</strong><span>{template.category} · Added {new Date(template.createdAt).toLocaleDateString()} · Preview and download only{template.previewVideoUrl ? ' · Preview video available' : ''}</span><p>{template.description}</p>
                <div className="admin-template-video-actions"><label htmlFor={`template-video-${template.id}`}>{template.previewVideoUrl ? 'Replace preview video' : 'Add preview video'}<input id={`template-video-${template.id}`} type="file" accept=".mp4,.webm,video/mp4,video/webm" onChange={(event) => { const selected = event.target.files?.[0]; if (selected) setPreviewVideoFiles((current) => ({ ...current, [template.id]: selected })) }} /></label><small>{previewVideoFiles[template.id]?.name ?? 'MP4 or WebM, up to 20 MB'}</small>{previewVideoFiles[template.id] && <button type="button" className="button button-secondary compact-button" disabled={busy} onClick={() => void uploadPreviewVideo(template.id, template.name)}>Upload video</button>}</div>
                <div className="admin-template-video-actions"><label htmlFor={`template-images-${template.id}`}>Add preview photos ({template.previewImageUrls?.length ?? 0}/5)<input id={`template-images-${template.id}`} type="file" accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif" multiple onChange={(event) => { const selected = Array.from(event.target.files ?? []).slice(0, 5); if (selected.length) setPreviewImageFiles((current) => ({ ...current, [template.id]: selected })) }} /></label><small>{previewImageFiles[template.id]?.length ? `${previewImageFiles[template.id].length} selected` : 'PNG, JPG, WebP, or GIF'}</small>{previewImageFiles[template.id]?.length ? <button type="button" className="button button-secondary compact-button" disabled={busy} onClick={async () => { setBusy(true); setError(''); setMessage(''); try { for (const img of previewImageFiles[template.id]) { await uploadCustomTemplatePreviewImage(template.id, img) } setPreviewImageFiles((c) => { const next = { ...c }; delete next[template.id]; return next }); await refresh(); setMessage(`${template.name} preview photos updated.`) } catch (r) { setError(r instanceof Error ? r.message : 'Preview photo upload failed.') } finally { setBusy(false) } }}>Upload photos</button> : null}</div>
              </div>
              <button type="button" className="button button-danger compact-button" disabled={busy} onClick={() => void removeTemplate(template.id, template.name)}><Trash2 size={14} /> Remove</button>
            </li>)}</ul> : <p className="admin-library-empty">No imported templates yet. Add a ZIP to make it available in the gallery.</p>}
          </section>
        </>}
        {message && <p className="admin-feedback success" role="status">{message}</p>}
        {error && <p className="admin-feedback error" role="alert">{error}</p>}
        {!authorized && catalogError && <p className="admin-feedback error" role="alert">{catalogError}</p>}
      </main>
      <Footer />
    </div>
  )
}
