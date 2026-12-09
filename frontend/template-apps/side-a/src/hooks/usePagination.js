import { useMemo } from "react";

// Pure paging math. The page is clamped so it can never leave the valid range.
export default function usePagination(items, page, pageSize) {
  return useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
    const current = Math.min(Math.max(1, page), totalPages);
    const start = (current - 1) * pageSize;
    return {
      current,
      totalPages,
      slice: items.slice(start, start + pageSize),
      from: items.length ? start + 1 : 0,
      to: Math.min(start + pageSize, items.length),
    };
  }, [items, page, pageSize]);
}
