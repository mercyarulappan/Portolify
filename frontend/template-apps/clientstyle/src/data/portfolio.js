// Edit this file to make the portfolio yours.
export const baseUrl = "https://api.yourname.dev";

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
if (typeof design.font === "string" && /^[\w\s,"'()-]+$/.test(design.font)) document.documentElement.style.setProperty("--sans", design.font);
if (Number.isFinite(design.headingSize)) document.documentElement.style.setProperty("--portfolio-heading-size", `${Math.min(72, Math.max(20, design.headingSize))}px`);
if (["left", "center", "right"].includes(design.alignment)) document.documentElement.style.setProperty("--portfolio-alignment", design.alignment);

export const about = {
  name: portfolifyProfile.name || "Your Name",
  title: portfolifyProfile.headline || "Frontend Engineer",
  location: portfolifyProfile.location || "Chennai, India",
  bio: portfolifyProfile.bio || "I build fast, accessible interfaces and the tooling around them.",
  open_to_work: true,
  links: { github: "https://github.com", linkedin: "https://linkedin.com", email: "hello@example.com" },
};

const p = (id, name, year, status, tags, summary, impact) => ({ id, name, year, status, tags, summary, impact, href: `/projects/${id}` });
export const projects = [
  p(1, "Orbit Dashboard", 2026, "shipped", ["react", "d3"], "Analytics dashboard that stays smooth while streaming data.", "p95 render under 200 ms"),
  p(2, "Notebook Sync", 2026, "shipped", ["pwa", "indexeddb"], "Offline-first notes that merge edits across devices.", "Zero data loss offline"),
  p(3, "Tidepool UI", 2026, "maintained", ["typescript", "a11y"], "Accessible component library used by three teams.", "Adopted by 3 teams"),
  p(4, "Chai & Code Blog", 2025, "shipped", ["nextjs", "mdx"], "Recipe blog with search and ingredient scaling.", "Lighthouse 100"),
  p(5, "Ledger Lite", 2025, "shipped", ["react", "node"], "Finance tracker that imports a bank CSV and categorizes spending.", "10k rows in 2 s"),
  p(6, "Pixel Garden", 2025, "archived", ["canvas", "js"], "Small browser game about growing a pixel garden.", "12k plays"),
  p(7, "Fleet Map", 2025, "shipped", ["maps", "websocket"], "Live map of 1,200 moving vehicles without freezing the browser.", "Tracks 1,200 vehicles"),
  p(8, "Weather Wall", 2025, "maintained", ["api", "css"], "Weather screen for a co-working space wall display.", "Runs 24/7"),
  p(9, "Type Tester", 2024, "shipped", ["css", "fonts"], "Font specimen tool with live variable-axis sliders.", "Axes update in real time"),
  p(10, "Pulse CLI", 2024, "shipped", ["node", "cli"], "Command-line tool that audits page performance.", "Audit in 8 s"),
  p(11, "Kanban Kit", 2024, "archived", ["react", "a11y"], "Kanban boards with full keyboard drag and drop.", "Keyboard-only support"),
  p(12, "Route Planner", 2024, "shipped", ["maps", "node"], "Orders up to 25 stops to cut total travel time.", "25 stops in 400 ms"),
];

export const experience = [
  { id: 1, role: "Senior Engineer", company: "Acme Analytics", period: "2024 – now", summary: "Lead the dashboard platform used by 40k people.", href: "/experience/1" },
  { id: 2, role: "Frontend Engineer", company: "Brightpath", period: "2022 – 2024", summary: "Shipped a design system and rebuilt checkout.", href: "/experience/2" },
  { id: 3, role: "Junior Developer", company: "Pixelmill", period: "2020 – 2022", summary: "Built marketing sites and internal tools.", href: "/experience/3" },
];

export const skills = [
  { topic: "React", level: "expert", years: 5 },
  { topic: "JavaScript / TypeScript", level: "expert", years: 7 },
  { topic: "CSS & Animation", level: "expert", years: 7 },
  { topic: "Node & APIs", level: "strong", years: 4 },
  { topic: "Testing", level: "strong", years: 4 },
];

// Sidebar collection. Each item opens in its own tab.
export const collections = [
  { id: "about", name: "About", items: [{ id: "about", method: "GET", name: "Who am I", url: "/about", desc: "Returns my profile: name, role, location, and links." }] },
  {
    id: "projects", name: "Projects",
    items: [
      { id: "projects", method: "GET", name: "List projects", url: "/projects", desc: "Paginated list of projects. Try the params: page, limit (1–12), tag, q, sort (year|name), order (asc|desc)." },
      { id: "projects-react", method: "GET", name: "React projects, 2 per page", url: "/projects?tag=react&limit=2", desc: "Filtered by tag. Change `tag` to `maps` or `node`." },
      { id: "project-1", method: "GET", name: "Get one project", url: "/projects/1", desc: "A single project by id. Try ids 1–12, or 99 for a 404." },
    ],
  },
  { id: "experience", name: "Experience", items: [{ id: "experience", method: "GET", name: "Work history", url: "/experience", desc: "Roles, newest first." }] },
  { id: "skills", name: "Skills", items: [{ id: "skills", method: "GET", name: "List skills", url: "/skills", desc: "Skills with level and years of use." }] },
  {
    id: "contact", name: "Contact",
    items: [{ id: "hire", method: "POST", name: "Hire me", url: "/hire-me", body: '{\n  "name": "",\n  "email": "",\n  "message": ""\n}', desc: "Send me a message. Fill in the body, then press Send. Try leaving a field empty to see validation." }],
  },
];

export const root = { id: "root", method: "GET", name: "Welcome", url: "/", desc: "The API index. Click any link in the response to follow it." };
