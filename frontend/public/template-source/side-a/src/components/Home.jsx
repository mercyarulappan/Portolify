import Cover from "./Cover.jsx";
import IconButton from "./IconButton.jsx";
import AlbumCard from "./AlbumCard.jsx";
import { artist } from "../data/portfolio.js";

export default function Home({ albums, player, onOpen, onView }) {
  const hero = albums[0];
  const isPlaying = player.playing && player.albumId === hero.id;
  return (
    <section>
      <div className="hero" style={{ "--h": hero.hue }}>
        <div className="hero__art"><Cover album={hero} /></div>
        <div className="hero__text">
          <p className="muted">Now featuring</p>
          <h1 className="hero__title">{hero.title}</h1>
          <p className="hero__blurb">{artist.name}, {artist.role}. {hero.blurb}</p>
          <div className="row">
            <IconButton variant="big" icon={isPlaying ? "pause" : "play"} label={isPlaying ? "Pause" : `Play ${hero.title}`} onClick={() => (isPlaying ? player.toggle() : player.play(hero.id))} />
            <IconButton variant="ghost" onClick={() => onOpen(hero.id)}>Read the liner notes</IconButton>
          </div>
        </div>
      </div>
      <div className="shelf-head">
        <h2 className="h2">Jump back in</h2>
        <button className="link" onClick={() => onView("albums")}>See all albums</button>
      </div>
      <div className="grid grid--shelf">
        {albums.slice(1, 5).map((a) => (
          <AlbumCard key={a.id} album={a} playing={player.playing && player.albumId === a.id} onOpen={onOpen} onPlay={(id) => (player.playing && player.albumId === id ? player.toggle() : player.play(id))} />
        ))}
      </div>
    </section>
  );
}
