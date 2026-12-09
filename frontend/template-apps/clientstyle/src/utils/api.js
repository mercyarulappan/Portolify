import { about, projects, experience, skills } from "../data/portfolio.js";
import { parseUrl, buildUrl } from "./format.js";
import { paginate } from "./paginate.js";

const STATUS = { 200: "OK", 201: "Created", 400: "Bad Request", 404: "Not Found", 405: "Method Not Allowed", 422: "Unprocessable Entity" };
const reply = (status, body, headers = {}) => ({ status, body, headers });

const ENDPOINTS = [
  ["GET", "/about", "Who I am"],
  ["GET", "/projects", "Paginated projects"],
  ["GET", "/projects/:id", "One project"],
  ["GET", "/experience", "Work history"],
  ["GET", "/skills", "What I use"],
  ["POST", "/hire-me", "Send me a message"],
];

function listProjects(q) {
  const term = (q.q || "").toLowerCase();
  let list = projects.filter((x) => (!q.tag || x.tags.includes(q.tag.toLowerCase())) && (!term || x.name.toLowerCase().includes(term) || x.summary.toLowerCase().includes(term)));
  const dir = q.order === "asc" ? 1 : -1;
  list = [...list].sort((a, b) => (q.sort === "name" ? a.name.localeCompare(b.name) * (q.order === "desc" ? -1 : 1) : (a.year - b.year || a.id - b.id) * dir));
  const { data, meta } = paginate(list, q.page, q.limit);
  const extra = Object.entries(q).filter(([k]) => k !== "page");
  const link = (n) => buildUrl("/projects", [...extra, ["page", n]]);
  return reply(200, { data, meta, links: { self: link(meta.page), prev: meta.page > 1 ? link(meta.page - 1) : null, next: meta.page < meta.total_pages ? link(meta.page + 1) : null } });
}

function hireMe(text) {
  let b;
  try { b = JSON.parse(text || ""); } catch (e) { return reply(400, { error: "Invalid JSON in request body", detail: e.message }); }
  const errors = [];
  if (!b.name || !String(b.name).trim()) errors.push({ field: "name", message: "name is required" });
  if (!/^\S+@\S+\.\S+$/.test(b.email || "")) errors.push({ field: "email", message: "email must be a valid address" });
  if (!b.message || String(b.message).trim().length < 10) errors.push({ field: "message", message: "message must be at least 10 characters" });
  if (errors.length) return reply(422, { error: "Validation failed", errors });
  const subject = encodeURIComponent(`Hello from ${b.name}`);
  const mail = `mailto:${about.links.email}?subject=${subject}&body=${encodeURIComponent(`${b.message}\n\n${b.name} (${b.email})`)}`;
  return reply(201, { data: { id: `req_${Date.now().toString(36)}`, status: "received" }, message: `Thanks, ${b.name}. I will reply within 24 hours.`, links: { send_as_email: mail } });
}

export function handle(method, url, bodyText) {
  const { path, params } = parseUrl(url);
  const q = Object.fromEntries(params);
  let r;
  if (path === "/hire-me") {
    r = method === "POST" ? hireMe(bodyText) : reply(405, { error: "Method not allowed", hint: "Use POST /hire-me" }, { Allow: "POST" });
  } else if (method !== "GET") {
    r = reply(405, { error: "Method not allowed", hint: `Try GET ${path}` }, { Allow: "GET" });
  } else if (path === "/") {
    r = reply(200, { name: "Portfolio API", version: "1.0", open_to_work: about.open_to_work, endpoints: ENDPOINTS.map(([m, p, d]) => ({ method: m, path: p, description: d })), links: { about: "/about", projects: "/projects", experience: "/experience", skills: "/skills" } });
  } else if (path === "/about") {
    r = reply(200, { data: about });
  } else if (path === "/projects") {
    r = listProjects(q);
  } else if (/^\/projects\/\d+$/.test(path)) {
    const item = projects.find((x) => x.id === Number(path.split("/")[2]));
    r = item ? reply(200, { data: item, links: { all: "/projects" } }) : reply(404, { error: "Project not found", hint: "Ids run from 1 to 12", links: { all: "/projects" } });
  } else if (path === "/experience") {
    r = reply(200, { data: experience });
  } else if (/^\/experience\/\d+$/.test(path)) {
    const item = experience.find((x) => x.id === Number(path.split("/")[2]));
    r = item ? reply(200, { data: item, links: { all: "/experience" } }) : reply(404, { error: "Role not found", links: { all: "/experience" } });
  } else if (path === "/skills") {
    r = reply(200, { data: skills });
  } else {
    r = reply(404, { error: "Route not found", hint: "Start at GET /", links: { index: "/" } });
  }
  const text = JSON.stringify(r.body, null, 2);
  return { ...r, statusText: STATUS[r.status], size: new TextEncoder().encode(text).length, headers: { "Content-Type": "application/json; charset=utf-8", "X-Open-To-Work": String(about.open_to_work), ...r.headers } };
}
