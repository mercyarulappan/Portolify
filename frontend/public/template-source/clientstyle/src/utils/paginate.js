// Pure paging. Page and limit are clamped, so a bad value can never break the result.
export function paginate(items, page, limit, max = 12) {
  const per_page = Math.min(Math.max(parseInt(limit, 10) || 4, 1), max);
  const total = items.length;
  const total_pages = Math.max(1, Math.ceil(total / per_page));
  const current = Math.min(Math.max(parseInt(page, 10) || 1, 1), total_pages);
  const start = (current - 1) * per_page;
  return { data: items.slice(start, start + per_page), meta: { page: current, per_page, total, total_pages } };
}
