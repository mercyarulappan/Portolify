const PATHS = {
  play: "M8 5v14l11-7z",
  pause: "M6 5h4v14H6zm8 0h4v14h-4z",
  prev: "M6 5h2v14H6zm3 7 10-7v14z",
  next: "M16 5h2v14h-2zM5 5l10 7-10 7z",
  heart: "M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6C19 16.500 12 21 12 21z",
  home: "m3 11 9-8 9 8v10h-6v-6H9v6H3z",
  disc: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 8a2 2 0 1 1 0 4 2 2 0 0 1 0-4z",
  list: "M4 6h16v2H4zm0 5h16v2H4zm0 5h10v2H4z",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0z",
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
