/** Small fetch wrapper that attaches the JWT and turns API errors into ApiError. */
const BASE_URL = "/api";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    let message = data?.detail;
    // FastAPI validation errors come back as a list of { msg } objects
    if (Array.isArray(message)) message = message.map((d) => d.msg).join(", ");
    throw new ApiError(message || `Request failed (${res.status})`, res.status);
  }
  return data;
}
