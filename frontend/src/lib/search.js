export const DEFAULT_FILTERS = {
  q: "",
  category: "",
  datePreset: "all",
  maxPrice: "",
};

export function hasActiveFilters(filters) {
  return Boolean(
    filters.q.trim() ||
      filters.category.trim() ||
      filters.datePreset !== "all" ||
      String(filters.maxPrice).trim()
  );
}

function getDateRangeForPreset(preset, now = new Date()) {
  if (preset === "today") {
    const start = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0
    );
    const end = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59,
      999
    );
    return { dateFrom: start.toISOString(), dateTo: end.toISOString() };
  }

  if (preset === "weekend") {
    const day = now.getDay();
    const startOffset = day === 0 ? 0 : 6 - day;
    const endOffset = day === 0 ? 0 : 7 - day;
    const start = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + startOffset,
      0,
      0,
      0,
      0
    );
    const end = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + endOffset,
      23,
      59,
      59,
      999
    );
    return { dateFrom: start.toISOString(), dateTo: end.toISOString() };
  }

  return null;
}

export function buildSearchQuery(filters, now = new Date()) {
  const params = new URLSearchParams();
  const q = filters.q.trim();
  const category = filters.category.trim();
  const maxPrice = String(filters.maxPrice).trim();

  if (q) {
    params.set("q", q);
  }
  if (category) {
    params.set("category", category);
  }
  if (maxPrice !== "") {
    params.set("max_price", maxPrice);
  }

  const range = getDateRangeForPreset(filters.datePreset, now);
  if (range) {
    params.set("date_from", range.dateFrom);
    params.set("date_to", range.dateTo);
  }

  return params.toString();
}
