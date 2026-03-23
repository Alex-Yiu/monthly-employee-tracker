export const toTitleCase = (value = "") => {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b([a-zÀ-ÿ])([a-zÀ-ÿ'’-]*)/g, (_, first, rest) => {
      return first.toUpperCase() + rest;
    });
};

export const normalizeNamePart = (value = "") => toTitleCase(value);
export const normalizeFreeText = (value = "") => toTitleCase(value);

export const normalizeSuffix = (value = "") => {
  const cleaned = value.trim();
  if (!cleaned) return "";
  return cleaned.toUpperCase().replace(/\s+/g, " ");
};

export const normalizeEmail = (value = "") => value.trim().toLowerCase();

export const normalizeFormData = (data) => ({
  ...data,
  first_name: normalizeNamePart(data.first_name),
  middle_name: normalizeNamePart(data.middle_name),
  last_name: normalizeNamePart(data.last_name),
  suffix: normalizeSuffix(data.suffix),
  email: normalizeEmail(data.email),
  position: normalizeFreeText(data.position),
  unit: normalizeFreeText(data.unit),
  section_head: normalizeFreeText(data.section_head),
  regional_director: normalizeFreeText(data.regional_director),
});

export const buildFullName = (user) => {
  const fn = (user?.first_name || "").trim();
  const mn = (user?.middle_name || "").trim();
  const ln = (user?.last_name || "").trim();
  const sx = (user?.suffix || "").trim();

  const middleInitial = mn ? `${mn[0].toUpperCase()}.` : "";
  const base = [fn, middleInitial, ln].filter(Boolean).join(" ");
  return [base, sx].filter(Boolean).join(" ").trim() || user?.name || "Unknown User";
};

export const getInitials = (user) => {
  const fn = (user?.first_name || "").trim();
  const ln = (user?.last_name || "").trim();
  const fallback = (user?.name || "").trim();

  const first = fn?.[0] || fallback?.[0] || "U";
  const last = ln?.[0] || fallback?.split(" ")[1]?.[0] || "";

  return `${first}${last}`.toUpperCase();
};

export const formatDate = (value) => {
  if (!value) return "—";

  const d = new Date(value);

  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};