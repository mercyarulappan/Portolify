export default function StatusPill({ status, text }) {
  const tone = status >= 400 ? 'bad' : status >= 300 ? 'warn' : 'ok'
  return <span className={`pill pill--${tone}`}>{status} {text}</span>
}
