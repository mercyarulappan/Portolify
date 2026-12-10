import Ribbon from "./Ribbon.jsx";
import { profile } from "../data.js";

export default function Hero() {
  return (
    <section className="hero" id="top">
      <Ribbon />
      <div className="hero-inner">
        <p className="eyebrow">{profile.role}</p>
        <h1>
          <span className="h-bold">{profile.name}'s {profile.headlineBold}</span>
          <span className="h-light">{profile.headlineLight}</span>
        </h1>
        <p className="lead">{profile.intro}</p>
        <div className="hero-cta">
          <a className="btn" href="#work">View my work</a>
          <a className="btn btn-ghost" href={profile.resumeUrl}>Download résumé</a>
        </div>
      </div>
    </section>
  );
}
