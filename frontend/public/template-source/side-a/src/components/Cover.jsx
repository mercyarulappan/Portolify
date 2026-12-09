// Generated cover art: layered gradients and a pattern chosen from the album id.
export default function Cover({ album, className = "" }) {
  return (
    <div className={`cover cover--p${album.id % 3} ${className}`} style={{ "--h": album.hue }} role="img" aria-label={`Cover art for ${album.title}`}>
      <span className="cover__year">{album.year}</span>
      <span className="cover__title">{album.title}</span>
    </div>
  );
}
