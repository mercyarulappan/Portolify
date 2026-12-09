// Edit this file to make the portfolio yours.
function readPortfolifyProfile() {
  if (window.__portfolifyProfile && typeof window.__portfolifyProfile === "object") return window.__portfolifyProfile;
  try {
    const saved = JSON.parse(window.localStorage.getItem("portfolify-portfolio-v1") || "{}");
    const params = new URLSearchParams(window.location.search);
    return {
      ...saved,
      name: params.get("name") || saved.name,
      headline: params.get("headline") || saved.headline,
      location: params.get("location") || saved.location,
      bio: params.get("bio") || saved.bio,
      design: {
        ...saved.design,
        accent: params.get("accent") || saved.design?.accent,
        pageColor: params.get("pageColor") || saved.design?.pageColor,
        pageTextColor: params.get("pageTextColor") || saved.design?.pageTextColor,
        font: params.get("font") || saved.design?.font,
        headingSize: Number(params.get("headingSize")) || saved.design?.headingSize,
        alignment: params.get("alignment") || saved.design?.alignment,
      },
    };
  } catch {
    return {};
  }
}

const portfolifyProfile = readPortfolifyProfile();
const design = portfolifyProfile.design || {};
if (/^#[\da-f]{3,8}$/i.test(design.accent || "")) document.documentElement.style.setProperty("--accent", design.accent);
if (/^#[\da-f]{3,8}$/i.test(design.pageColor || "")) document.documentElement.style.setProperty("--bg", design.pageColor);
if (/^#[\da-f]{3,8}$/i.test(design.pageTextColor || "")) document.documentElement.style.setProperty("--text", design.pageTextColor);
if (typeof design.font === "string" && /^[\w\s,"'()-]+$/.test(design.font)) {
  document.documentElement.style.setProperty("--sans", design.font);
  document.documentElement.style.setProperty("--display", design.font);
}
if (Number.isFinite(design.headingSize)) document.documentElement.style.setProperty("--portfolio-heading-size", `${Math.min(72, Math.max(20, design.headingSize))}px`);
if (["left", "center", "right"].includes(design.alignment)) document.documentElement.style.setProperty("--portfolio-alignment", design.alignment);

export const artist = {
  name: portfolifyProfile.name || "Your Name",
  role: portfolifyProfile.headline || "Frontend Engineer",
  location: portfolifyProfile.location || "Chennai, India",
  bio: portfolifyProfile.bio || "I build fast, accessible interfaces and the tooling around them. I like small details that make software feel good to use.",
  email: "hello@example.com",
  links: [["GitHub", "https://github.com"], ["LinkedIn", "https://linkedin.com"]],
};

// Each album is a project. Its three tracks are the case study: problem, process, result.
const A = (id, title, year, tags, hue, blurb, problem, process, result, link = "#") => ({
  id, title, year, tags, hue, blurb, link,
  tracks: [
    { id: `${id}-1`, title: "The Problem", lines: problem },
    { id: `${id}-2`, title: "The Process", lines: process },
    { id: `${id}-3`, title: "The Result", lines: result },
  ].map((t) => ({ ...t, duration: t.lines.length * 6 })),
});

export const albums = [
  A(1, "Orbit Dashboard", 2026, ["React", "Data viz"], 262, "An analytics dashboard that stays smooth under a flood of live data.",
    ["Teams watched charts freeze whenever new data arrived.", "Fifty thousand points had to scroll at 60 frames a second."],
    ["I virtualized the long tables so only visible rows render.", "Heavy aggregation moved into a web worker.", "Chart layers were memoized so updates touch one layer."],
    ["Render time dropped under 200 ms at the 95th percentile.", "Forty thousand people now use it every week."]),
  A(2, "Notebook Sync", 2026, ["PWA", "Offline"], 330, "Notes that work with no signal and merge cleanly when you return.",
    ["People lost edits whenever their connection dropped.", "Two devices could overwrite each other without warning."],
    ["Every edit became an event stored on the device.", "Vector clocks gave events a stable order.", "On reconnect the events replay and merge."],
    ["No edit was lost in two hundred offline tests.", "Sync finishes before the user notices."]),
  A(3, "Tidepool UI", 2026, ["TypeScript", "A11y"], 190, "An accessible component library three teams adopted.",
    ["Each team rebuilt the same buttons and inputs differently.", "Accessibility bugs kept coming back."],
    ["Design tokens came first, then primitives on top.", "Every component shipped with keyboard tests.", "Storybook documented each state."],
    ["Three teams switched with no style overrides.", "The library passes WCAG AA."]),
  A(4, "Chai & Code", 2025, ["Next.js", "MDX"], 28, "A recipe blog with search and ingredient scaling.",
    ["Recipe sites are slow and full of pop-ups.", "I wanted amounts to scale for any number of servings."],
    ["Recipes live in MDX and build to static pages.", "A small index powers instant search.", "Scaling uses one ratio applied to every amount."],
    ["Lighthouse scores 100 across the board.", "Search answers in under 50 ms."]),
  A(5, "Ledger Lite", 2025, ["React", "Node"], 150, "A finance tracker that imports your bank CSV.",
    ["Bank exports have messy headers and odd date formats.", "Large files froze the page."],
    ["Parsing runs in a worker, one chunk at a time.", "Headers are normalized before matching.", "A rules table assigns categories."],
    ["Ten thousand rows import in about two seconds.", "92 percent are categorized automatically."]),
  A(6, "Pixel Garden", 2025, ["Canvas", "Game"], 95, "A tiny browser game about growing a pixel garden.",
    ["I wanted a game that fits in under 100 KB.", "It had to run on a mid-range phone."],
    ["One fixed-step game loop drives everything.", "Sprites share a single atlas.", "Saves go to local storage."],
    ["The game holds 60 frames a second on phones.", "Twelve thousand people have played it."]),
  A(7, "Fleet Map", 2025, ["Maps", "Realtime"], 210, "A live map of twelve hundred moving vehicles.",
    ["Hundreds of markers froze the map.", "Updates arrived every second."],
    ["The server clusters vehicles on a grid.", "Only changed positions are sent over the socket.", "Everything draws to one canvas layer."],
    ["The map tracks 1,200 vehicles smoothly.", "Reconnects no longer leak memory."]),
  A(8, "Weather Wall", 2025, ["API", "CSS"], 50, "A weather screen for a co-working space wall.",
    ["The screen had to be readable from three meters.", "It could never show a blank page."],
    ["Fetches retry with backoff.", "The last good response is cached.", "Type scales with the screen size."],
    ["It has run around the clock for a year.", "Offline, it shows the last data it had."]),
  A(9, "Type Tester", 2024, ["CSS", "Fonts"], 310, "A font specimen tool with live variable-axis sliders.",
    ["Designers wanted to see every axis move in real time.", "Layout must not jump while sliding."],
    ["Axes are read straight from the font file.", "Sliders drive CSS custom properties.", "One click copies the final CSS."],
    ["Four axes update live with no layout shift.", "Designers use it to hand off type specs."]),
  A(10, "Route Planner", 2024, ["Maps", "Algorithms"], 12, "Orders up to 25 stops to cut travel time.",
    ["Finding the perfect route is too slow for a web request.", "Near-optimal is good enough."],
    ["A nearest-neighbor tour gives a fast start.", "Two-opt swaps then shorten it.", "The distance matrix is cached."],
    ["Twenty-five stops plan in 400 ms.", "Routes are about 12 percent shorter than the first tour."]),
];

export const playlists = [
  { id: "frontend", name: "Frontend", hue: 262, blurb: "What I reach for every day.", skills: [
    { name: "React", years: 5, level: 95 }, { name: "JavaScript & TypeScript", years: 7, level: 92 }, { name: "CSS & Animation", years: 7, level: 90 },
    { name: "Accessibility", years: 4, level: 85 }, { name: "Performance tuning", years: 4, level: 84 }, { name: "Design systems", years: 3, level: 82 },
  ] },
  { id: "backend", name: "Backend", hue: 190, blurb: "Enough server to ship whole features.", skills: [
    { name: "Node.js", years: 4, level: 78 }, { name: "REST & WebSocket APIs", years: 4, level: 76 }, { name: "SQL & data modeling", years: 3, level: 66 },
    { name: "Auth & security basics", years: 3, level: 68 },
  ] },
  { id: "craft", name: "Craft", hue: 28, blurb: "The habits behind the code.", skills: [
    { name: "Testing", years: 4, level: 80 }, { name: "Code review", years: 5, level: 88 }, { name: "Mentoring", years: 3, level: 74 },
    { name: "Technical writing", years: 4, level: 72 }, { name: "Figma handoff", years: 3, level: 70 },
  ] },
];

export const discography = [
  { year: "2024 – now", title: "Senior Engineer", label: "Acme Analytics", note: "Lead the dashboard platform used by 40k people." },
  { year: "2022 – 2024", title: "Frontend Engineer", label: "Brightpath", note: "Shipped a design system and rebuilt checkout." },
  { year: "2020 – 2022", title: "Junior Developer", label: "Pixelmill", note: "Marketing sites and internal tools." },
];
