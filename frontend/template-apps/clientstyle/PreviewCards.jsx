export default function PreviewCards({ body, onLink }) {
  const items = body?.data
  if (Array.isArray(items)) {
    return <div className="cards">{items.map((item) => <article className="card" key={item.id ?? item.topic}><h4>{item.name ?? item.title ?? item.topic ?? item.role}</h4>{item.summary && <p>{item.summary}</p>}<p className="card__sub">{item.year ?? item.company ?? item.level ?? ''}</p>{item.href && onLink && <button type="button" className="j-link" onClick={() => onLink(item.href)}>Open details</button>}</article>)}</div>
  }
  if (body?.data) return <div className="callout"><h3 className="callout__title">{body.data.name ?? body.data.title ?? 'Response'}</h3><p>{body.data.bio ?? body.data.summary ?? body.message ?? JSON.stringify(body.data)}</p></div>
  return <pre className="json json--raw">{JSON.stringify(body, null, 2)}</pre>
}
