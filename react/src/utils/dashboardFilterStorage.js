// src/utils/dashboardFilterStorage.js

const KEY = "dashboard_filter_v1";

// Store shape: { year: number, months: number[] }
export function getDashboardFilter() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.year !== "number" || !Array.isArray(parsed.months)) {
      return null;
    }

    const months = [...new Set(parsed.months)]
      .map((m) => Number(m))
      .filter((m) => Number.isFinite(m) && m >= 1 && m <= 12);

    if (!months.length) return null;

    return { year: parsed.year, months };
  } catch {
    return null;
  }
}

export function setDashboardFilter(data) {
  try {
    if (!data || typeof data.year !== "number" || !Array.isArray(data.months)) return;

    const months = [...new Set(data.months)]
      .map((m) => Number(m))
      .filter((m) => Number.isFinite(m) && m >= 1 && m <= 12);

    if (!months.length) return;

    sessionStorage.setItem(KEY, JSON.stringify({ year: data.year, months }));
  } catch {
    // ignore
  }
}

export function clearDashboardFilter() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}