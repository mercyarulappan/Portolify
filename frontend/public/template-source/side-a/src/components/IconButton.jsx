import Icon from "./Icons.jsx";

// variants: plain, big (accent circle), ghost (outlined pill with text)
export default function IconButton({ icon, label, variant = "plain", active = false, size, children, className = "", ...props }) {
  return (
    <button type="button" className={`ib ib--${variant} ${active ? "is-active" : ""} ${className}`} aria-label={label} title={label} {...props}>
      {icon && <Icon name={icon} size={size || (variant === "big" ? 26 : 20)} />}
      {children}
    </button>
  );
}
