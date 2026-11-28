import { useEffect, useState } from "react";
import { apiUrl } from "./api";

async function api(path, options = {}) {
  const response = await fetch(apiUrl(path), {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "The request failed.");
  return result;
}

export default function Admin() {
  const [password, setPassword] = useState("");
  const [requests, setRequests] = useState([]);
  const [authenticated, setAuthenticated] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadRequests = async () => {
    const result = await api("/api/admin/requests");
    setRequests(result.requests);
    setAuthenticated(true);
  };

  useEffect(() => {
    loadRequests()
      .catch(() => setAuthenticated(false))
      .finally(() => setLoading(false));
  }, []);

  const login = async (event) => {
    event.preventDefault();
    setError("");
    try {
      await api("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ password }),
      });
      setPassword("");
      await loadRequests();
    } catch (loginError) {
      setError(loginError.message);
    }
  };

  const logout = async () => {
    try {
      await api("/api/admin/logout", { method: "POST" });
      setAuthenticated(false);
      setRequests([]);
    } catch (logoutError) {
      setError(logoutError.message);
    }
  };

  const refresh = async () => {
    setError("");
    try {
      await loadRequests();
    } catch (refreshError) {
      setError(refreshError.message);
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-12 md:px-12">
      <a href="/" className="text-sm underline underline-offset-4">Back to site</a>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-serif text-xl italic text-crimson">Cornell Young IV</p>
          <h1 className="font-display text-5xl font-black">Request inbox</h1>
        </div>
        {authenticated && (
          <div className="flex gap-3">
            <button onClick={refresh} className="border border-ink px-4 py-2">Refresh</button>
            <button onClick={logout} className="bg-ink px-4 py-2 text-white">Sign out</button>
          </div>
        )}
      </div>

      {loading ? (
        <p className="mt-10">Checking access...</p>
      ) : authenticated ? (
        requests.length ? (
          <div className="mt-10 space-y-5">
            {requests.map((request) => (
              <article key={request.id} className="border-t-2 border-ink bg-white p-6">
                <div className="flex flex-wrap justify-between gap-2">
                  <h2 className="font-display text-2xl font-bold">{request.name}</h2>
                  <time className="text-sm text-slate">{new Date(request.createdAt).toLocaleString()}</time>
                </div>
                <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <div><dt className="text-slate">Email</dt><dd><a className="underline" href={`mailto:${request.email}`}>{request.email}</a></dd></div>
                  <div><dt className="text-slate">City</dt><dd>{request.city}</dd></div>
                  <div className="sm:col-span-2"><dt className="text-slate">Request type</dt><dd>{request.type}</dd></div>
                </dl>
                <p className="mt-4 whitespace-pre-wrap border-t border-ink/15 pt-4">{request.message}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-10 text-slate">No requests have been received yet.</p>
        )
      ) : (
        <form onSubmit={login} className="mt-10 max-w-md space-y-4">
          <label htmlFor="admin-password" className="block font-medium">Admin password</label>
          <input
            id="admin-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full border border-ink/30 bg-white px-4 py-3"
          />
          <button className="bg-ink px-6 py-3 font-medium text-white">Sign in</button>
        </form>
      )}
      {error && <p role="alert" className="mt-6 text-crimson">{error}</p>}
    </main>
  );
}
