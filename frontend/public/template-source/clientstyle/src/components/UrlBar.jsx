import Button from "../../Button.jsx";
import { baseUrl } from "../data/portfolio.js";

const METHODS = ["GET", "POST", "PUT", "DELETE"];

export default function UrlBar({ method, url, loading, onMethod, onUrl, onSend, onCancel }) {
  return (
    <div className="urlbar">
      <select className={`urlbar__method method--${method.toLowerCase()}`} value={method} onChange={(e) => onMethod(e.target.value)} aria-label="Method">
        {METHODS.map((m) => <option key={m}>{m}</option>)}
      </select>
      <div className="urlbar__field">
        <span className="urlbar__base" title={baseUrl}>{"{{base_url}}"}</span>
        <input value={url} onChange={(e) => onUrl(e.target.value)} onKeyDown={(e) => e.key === "Enter" && onSend()} spellCheck="false" aria-label="Request URL" />
      </div>
      {loading ? <Button variant="ghost" onClick={onCancel}>Cancel</Button> : <Button variant="send" onClick={onSend}>Send</Button>}
    </div>
  );
}
