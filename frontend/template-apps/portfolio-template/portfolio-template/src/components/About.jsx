import { skills, experience, profile } from "../data.js";

export default function About() {
  return (
    <section className="section" id="about">
      <div className="section-head">
        <h2>
          <span className="h-bold">About</span> <span className="h-light">me</span>
        </h2>
      </div>
      <div className="about-grid">
        <div>
          <p className="lead">
            Hi, I'm {profile.name}, based in {profile.location}. I enjoy turning ideas into
            polished, usable products — from first sketch to final code.
          </p>
          <div className="chips">
            {skills.map((s) => (
              <span className="chip" key={s}>{s}</span>
            ))}
          </div>
        </div>
        <ul className="timeline">
          {experience.map((e) => (
            <li key={e.title}>
              <span className="muted small">{e.period}</span>
              <strong>{e.title}</strong>
              <span className="muted">{e.org}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
