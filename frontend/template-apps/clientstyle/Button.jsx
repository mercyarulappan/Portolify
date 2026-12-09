export default function Button({ children, variant = 'button', active = false, className = '', ...props }) {
  return <button type="button" className={`btn ${variant === 'tab' ? 'btn--tab' : ''} ${active ? 'is-active' : ''} ${className}`} {...props}>{children}</button>
}
