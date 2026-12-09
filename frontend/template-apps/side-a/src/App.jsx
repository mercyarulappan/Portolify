import { useEffect, useState } from "react";
import { albums } from "./data/portfolio.js";
import usePlayer from "./hooks/usePlayer.js";
import Sidebar from "./components/Sidebar.jsx";
import PlayerBar from "./components/PlayerBar.jsx";
import Home from "./components/Home.jsx";
import AlbumsView from "./components/AlbumsView.jsx";
import AlbumDetail from "./components/AlbumDetail.jsx";
import Playlists from "./components/Playlists.jsx";
import About from "./components/About.jsx";

export default function App() {
  const [view, setView] = useState("home");
  const [albumId, setAlbumId] = useState(null);
  // Filters and page live here so they survive opening an album and coming back.
  const [list, setList] = useState({ query: "", genre: "All", page: 1 });
  const player = usePlayer(albums);

  const open = (id) => { setAlbumId(id); setView("album"); window.scrollTo?.(0, 0); };

  // Space toggles playback unless a control has focus.
  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== "Space" || /^(INPUT|BUTTON|TEXTAREA|SELECT|A)$/.test(e.target.tagName)) return;
      e.preventDefault();
      player.toggle();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [player.toggle]);

  const album = albums.find((a) => a.id === albumId);

  return (
    <div className="app">
      <Sidebar view={view} onView={setView} />
      <main className="main" key={view === "album" ? `a${albumId}` : view}>
        {view === "home" && <Home albums={albums} player={player} onOpen={open} onView={setView} />}
        {view === "albums" && <AlbumsView albums={albums} state={list} onState={(p) => setList((l) => ({ ...l, ...p }))} player={player} onOpen={open} />}
        {view === "album" && album && <AlbumDetail album={album} albums={albums} player={player} onOpen={open} onBack={() => setView("albums")} />}
        {view === "playlists" && <Playlists />}
        {view === "about" && <About />}
      </main>
      <PlayerBar player={player} onOpenAlbum={open} />
    </div>
  );
}
