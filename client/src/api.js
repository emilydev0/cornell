const serverUrl = (import.meta.env.VITE_SERVER_URL || "").replace(/\/+$/, "");

export function apiUrl(path) {
  return `${serverUrl}${path}`;
}
