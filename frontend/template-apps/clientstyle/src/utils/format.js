// URL helpers: the URL string is the single source of truth for a request.
export function parseUrl(url) {
  const [path, query = ""] = url.split("?");
  const params = [...new URLSearchParams(query).entries()];
  return { path: path || "/", params };
}

export function buildUrl(path, params) {
  const qs = params.filter(([k]) => k.trim()).map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join("&");
  return qs ? `${path}?${qs}` : path;
}

export function setParam(url, key, value) {
  const { path, params } = parseUrl(url);
  const rest = params.filter(([k]) => k !== key);
  return buildUrl(path, [...rest, [key, String(value)]]);
}
