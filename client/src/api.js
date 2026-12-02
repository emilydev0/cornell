const serverUrl = (import.meta.env.VITE_SERVER_URL || "").replace(/\/+$/, "");
export const apiUrl = (path) => `${serverUrl}${path}`;

const TOKEN_KEY = "cy_token";
export const token = {
  get: () => sessionStorage.getItem(TOKEN_KEY),
  set: (t) => sessionStorage.setItem(TOKEN_KEY, t),
  clear: () => sessionStorage.removeItem(TOKEN_KEY),
};

async function request(path, { method = "GET", body, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth && token.get()) headers.Authorization = `Bearer ${token.get()}`;
  const res = await fetch(apiUrl(path), { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && auth) token.clear();
  if (!res.ok) throw new Error(data.error || "The request failed. Please try again.");
  return data;
}

export const api = {
  offerings: () => request("/api/offerings"),
  settings: () => request("/api/settings"),
  xmrRate: () => request("/api/xmr-rate"),
  order: (body) => request("/api/orders", { method: "POST", body }),
  status: (body) => request("/api/orders/status", { method: "POST", body }),
  login: (password) => request("/api/admin/login", { method: "POST", body: { password } }),
  saveCheckout: (body, checkoutId) => request(checkoutId ? `/api/checkouts/${checkoutId}` : "/api/checkouts", { method: checkoutId ? "PATCH" : "POST", body }),
};
export const adminReq = (path, opts = {}) => request(path, { ...opts, auth: true });

// Receipts only. Set these two in client/.env (unsigned upload preset from Cloudinary).
export async function uploadToCloudinary(file) {
  const cloud = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const preset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || !preset) throw new Error("Image upload is not set up yet.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Choose a file under 10 MB.");
  const form = new FormData();
  form.append("file", file);
  form.append("upload_preset", preset);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/auto/upload`, { method: "POST", body: form });
  const data = await res.json();
  if (!res.ok || !data.secure_url) throw new Error(data.error?.message || "Upload failed. Try again.");
  return data.secure_url;
}
