/** The backend stores naive UTC datetimes; make sure the browser parses them as UTC. */
export function parseUtc(value) {
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(value);
  return new Date(hasZone ? value : `${value}Z`);
}

export function formatDateTime(value) {
  return parseUtc(value).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function formatPrice(amount) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount);
}

/** Converts a UTC value from the API into the "YYYY-MM-DDTHH:mm" string a datetime-local input expects. */
export function toLocalInputValue(value) {
  const d = parseUtc(value);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Converts a datetime-local input value into an ISO UTC string for the API. */
export function fromLocalInputValue(value) {
  return new Date(value).toISOString();
}
