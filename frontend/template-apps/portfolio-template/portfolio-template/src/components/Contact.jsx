import { profile, socials } from "../data.js";

export default function Contact() {
  return (
    <section className="section contact" id="contact">
      <h2>
        <span className="h-bold">Let's work</span> <span className="h-light">together</span>
      </h2>
      <a className="mail" href={`mailto:${profile.email}`}>{profile.email}</a>
      <div className="socials">
        {socials.map((s) => (
          <a key={s.label} href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
        ))}
      </div>
      <footer className="footer">
        © {new Date().getFullYear()} {profile.name}. All rights reserved.
      </footer>
    </section>
  );
}
