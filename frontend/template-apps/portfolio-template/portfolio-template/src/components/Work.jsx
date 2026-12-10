import { projects } from "../data.js";

export default function Work() {
  return (
    <section className="section" id="work">
      <div className="section-head">
        <h2>
          <span className="h-bold">Selected</span> <span className="h-light">work</span>
        </h2>
        <p className="muted">A few projects I'm proud of.</p>
      </div>
      <div className="grid">
        {projects.map((p) => (
          <a className="card" key={p.title} href={p.link}>
            <div className="card-thumb" style={{ background: p.gradient }}>
              <span className="card-year">{p.year}</span>
            </div>
            <div className="card-body">
              <p className="muted small">{p.category}</p>
              <h3>{p.title}</h3>
              <p className="muted">{p.description}</p>
              <span className="card-link">View project →</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
