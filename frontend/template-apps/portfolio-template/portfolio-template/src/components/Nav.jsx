import { useState } from "react";
import { profile } from "../data.js";

const links = [
  { href: "#work", label: "Work" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];

function Logo() {
  return (
    <a href="#top" className="logo" aria-label={`${profile.name} home`}>
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <path
          d="M16 1 C17 10 22 15 31 16 C22 17 17 22 16 31 C15 22 10 17 1 16 C10 15 15 10 16 1Z"
          fill="currentColor"
        />
      </svg>
      <span>{profile.name.split(" ")[0].toLowerCase()}</span>
    </a>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className="nav">
      <Logo />
      <button
        className="nav-toggle"
        aria-label="Toggle menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span />
        <span />
      </button>
      <nav className={open ? "nav-links open" : "nav-links"}>
        {links.map((l) => (
          <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </a>
        ))}
        <a className="btn btn-sm" href={`mailto:${profile.email}`}>
          Hire me
        </a>
      </nav>
    </header>
  );
}
