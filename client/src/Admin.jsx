import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { api, adminReq, token, uploadToCloudinary } from "./api";

const money = (n) => `$${Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const KINDS = [["video", "Video"], ["call", "Live call"], ["meet", "Meet & greet"], ["merch", "Merch"]];
const KIND_NAME = Object.fromEntries(KINDS);
const SERVICE = { venmo: "Venmo", cashapp: "Cash App", zelle: "Zelle", paypal: "PayPal", chime: "Chime" };
const input = "w-full border border-ink/30 bg-white px-3 py-2";
const btn = "border border-ink px-3 py-1.5 text-sm hover:bg-ink hover:text-white";
const btnDark = "bg-ink px-3 py-1.5 text-sm text-white hover:bg-crimson";
const badge = { pending: "bg-marker", approved: "bg-green-200", delivered: "bg-sky-200", rejected: "bg-red-200" };

function Label({ text, children, className = "" }) {
  return <label className={`block ${className}`}><span className="mb-1 block text-sm text-slate">{text}</span>{children}</label>;
}

function Login({ onOk }) {
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const go = async (e) => {
    e.preventDefault();
    try { const { token: t } = await api.login(pw); token.set(t); onOk(); } catch (x) { setErr(x.message); }
  };
  return (
    <main className="mx-auto min-h-screen max-w-md px-6 py-20">
      <h1 className="font-display text-4xl font-black">Admin</h1>
      <form onSubmit={go} className="mt-8 space-y-4">
        <Label text="Admin password"><input type="password" autoFocus required value={pw} onChange={(e) => setPw(e.target.value)} className={input} autoComplete="current-password" /></Label>
        {err && <p role="alert" className="text-crimson">{err}</p>}
        <button className="bg-ink px-6 py-3 font-medium text-white">Sign in</button>
      </form>
    </main>
  );
}

function Row({ k, v }) {
  if (!v) return null;
  return <p className="text-sm"><span className="text-slate">{k}: </span><span className="whitespace-pre-wrap">{v}</span></p>;
}

function Orders() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState("pending");
  const [err, setErr] = useState("");
  const load = useCallback(() => adminReq("/api/admin/orders").then(setOrders).catch((x) => setErr(x.message)), []);
  useEffect(() => { load(); }, [load]);
  const setStatus = async (id, status) => {
    setErr("");
    try { await adminReq(`/api/admin/orders/${id}`, { method: "PATCH", body: { status } }); load(); } catch (x) { setErr(x.message); }
  };
  const count = (s) => orders.filter((o) => o.status === s).length;
  const shown = orders.filter((o) => filter === "all" || o.status === filter);
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {["pending", "approved", "delivered", "rejected", "all"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`px-3 py-1.5 text-sm ${filter === s ? "bg-ink text-white" : "border border-ink/30"}`}>
            {s[0].toUpperCase() + s.slice(1)} ({s === "all" ? orders.length : count(s)})
          </button>
        ))}
        <button onClick={load} className={btn}>Refresh</button>
      </div>
      {err && <p role="alert" className="mt-4 text-crimson">{err}</p>}
      {!shown.length && <p className="mt-6 text-slate">No orders here.</p>}
      <div className="mt-6 space-y-5">
        {shown.map((o) => {
          const d = o.details || {};
          const sh = d.shipping;
          return (
            <article key={o._id} className="border-t-2 border-ink bg-white p-5">
              <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <strong className="font-display text-xl">{o.ref}</strong>
                  <button type="button" className={btn} onClick={() => navigator.clipboard?.writeText(o.ref)}>Copy</button>
                </div>
                <span className={`px-2 py-0.5 text-sm font-medium ${badge[o.status]}`}>{o.status}</span>
              </header>
              <p className="mt-3 font-medium">{o.title} <span className="text-slate">({KIND_NAME[o.kind]})</span>, {money(o.amountUsd)}{o.shippingFeeUsd > 0 && <span className="text-slate"> incl. {money(o.shippingFeeUsd)} shipping</span>}</p>
              <p className="mt-1 text-sm">{o.fullName}, <a className="underline" href={`mailto:${o.email}`}>{o.email}</a>{o.phone && <>, <a className="underline" href={`tel:${o.phone.replace(/\s/g, "")}`}>{o.phone}</a></>}</p>
              <div className="mt-3 space-y-1 border-t border-ink/15 pt-3">
                <Row k="For" v={d.forName} /><Row k="Occasion" v={d.occasion} /><Row k="Request" v={d.instructions} /><Row k="Pronunciation" v={d.pronunciation} />
                <Row k="Preferred times" v={d.preferredTimes} /><Row k="Time zone / city" v={d.timeZone} /><Row k="Notes" v={d.notes} /><Row k="Size" v={d.size} />
                {sh && <Row k="Ship to" v={[sh.line1, sh.line2, `${sh.city}${sh.state ? `, ${sh.state}` : ""} ${sh.zip}`, sh.country].filter(Boolean).join("\n")} />}
              </div>
              <p className="mt-3 text-sm">
                <span className="text-slate">Payment: </span>
                {o.method === "xmr" ? `Monero${o.xmrAmount ? `, expected ${o.xmrAmount} XMR` : ""}`
                  : o.method === "custom" ? `${SERVICE[o.customPaymentService] || o.customPaymentService}, ${o.customPaymentName}${o.customPaymentInfo ? ` (${o.customPaymentInfo})` : ""}`
                  : `${o.giftCardType} gift card, declared ${money(o.giftCardValueUsd)}${o.giftCardNote ? `, note: ${o.giftCardNote}` : ""}`}
              </p>
              <div className="mt-3 flex flex-wrap gap-3">
                {(o.proofUrls || []).map((u) => (
                  <a key={u} href={u} target="_blank" rel="noreferrer" className="block size-20 bg-paper">
                    {/\.pdf$/i.test(u) ? <span className="grid size-full place-items-center text-sm">PDF</span> : <img src={u} alt="Payment proof" className="size-full object-cover" />}
                  </a>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate">{new Date(o.createdAt).toLocaleString()}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {o.status === "pending" && <button className={btnDark} onClick={() => setStatus(o._id, "approved")}>Approve</button>}
                {o.status === "approved" && <button className={btnDark} onClick={() => setStatus(o._id, "delivered")}>Mark delivered</button>}
                {o.status !== "rejected" && <button className={btn} onClick={() => setStatus(o._id, "rejected")}>Reject</button>}
                {o.status !== "pending" && <button className={btn} onClick={() => setStatus(o._id, "pending")}>Set pending</button>}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Checkouts() {
  const [checkouts, setCheckouts] = useState([]);
  const [err, setErr] = useState("");
  const load = useCallback(() => adminReq("/api/admin/checkouts").then(setCheckouts).catch((x) => setErr(x.message)), []);
  useEffect(() => { load(); }, [load]);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate">People who continued to payment but have not submitted an order.</p>
        <button onClick={load} className={btn}>Refresh</button>
      </div>
      {err && <p role="alert" className="mt-4 text-crimson">{err}</p>}
      {!checkouts.length && !err && <p className="mt-6 text-slate">No unfinished checkouts.</p>}
      <div className="mt-6 space-y-5">
        {checkouts.map((c) => {
          const d = c.details || {};
          const sh = d.shipping;
          return (
            <article key={c._id} className="border-t-2 border-ink bg-white p-5">
              <header className="flex flex-wrap items-center justify-between gap-3">
                <strong className="font-display text-xl">{c.title} <span className="font-sans text-base font-normal text-slate">({KIND_NAME[c.kind]})</span></strong>
                <span className="bg-marker px-2 py-0.5 text-sm font-medium">Unfinished checkout</span>
              </header>
              <p className="mt-3 font-medium">{money(c.amountUsd)}</p>
              <p className="mt-1 text-sm">
                {c.fullName}, <a className="underline" href={`mailto:${c.email}`}>{c.email}</a>
                {c.phone && <>, <a className="underline" href={`tel:${c.phone.replace(/\s/g, "")}`}>{c.phone}</a></>}
              </p>
              <div className="mt-3 space-y-1 border-t border-ink/15 pt-3">
                <Row k="For" v={d.forName} /><Row k="Occasion" v={d.occasion} /><Row k="Request" v={d.instructions} /><Row k="Pronunciation" v={d.pronunciation} />
                <Row k="Preferred times" v={d.preferredTimes} /><Row k="Time zone / city" v={d.timeZone} /><Row k="Notes" v={d.notes} /><Row k="Size" v={d.size} />
                {sh && <Row k="Ship to" v={[sh.line1, sh.line2, `${sh.city}${sh.state ? `, ${sh.state}` : ""} ${sh.zip}`, sh.country].filter(Boolean).join("\n")} />}
              </div>
              <p className="mt-3 text-xs text-slate">Started {new Date(c.createdAt).toLocaleString()}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

const blank = { title: "", kind: "video", description: "", priceUsd: 90, active: true, sortOrder: 0, slotsTotal: 0, includesText: "", collectShipping: false, shippingFeeUsd: 0, sizes: "", isCustom: false };

function Offerings() {
  const [list, setList] = useState([]);
  const [f, setF] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState("");
  const load = useCallback(() => adminReq("/api/admin/offerings").then(setList).catch((x) => setErr(x.message)), []);
  useEffect(() => { load(); }, [load]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  const save = async (e) => {
    e.preventDefault(); setErr("");
    try {
      await adminReq(editing ? `/api/admin/offerings/${editing}` : "/api/admin/offerings", { method: editing ? "PUT" : "POST", body: f });
      setF(blank); setEditing(null); load();
    } catch (x) { setErr(x.message); }
  };
  const edit = (o) => { setEditing(o._id); setF({ ...blank, ...o, sizes: (o.sizes || []).join(", ") }); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const del = async (id) => {
    if (!window.confirm("Delete this option?")) return;
    try { await adminReq(`/api/admin/offerings/${id}`, { method: "DELETE" }); load(); } catch (x) { setErr(x.message); }
  };
  return (
    <div>
      <form onSubmit={save} className="max-w-2xl space-y-4 border-t-2 border-ink bg-white p-5">
        <h3 className="font-display text-xl font-bold">{editing ? "Edit option" : "Add option"}</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Label text="Title"><input required value={f.title} onChange={set("title")} className={input} placeholder="Birthday video" /></Label>
          <Label text="Type"><select value={f.kind} onChange={set("kind")} className={input}>{KINDS.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></Label>
        </div>
        <Label text="Description"><textarea rows={2} maxLength={600} value={f.description} onChange={set("description")} className={input} /></Label>
        <div className="grid gap-4 sm:grid-cols-3">
          <Label text="Price (USD)"><input required type="number" min="0" step="0.01" value={f.priceUsd} onChange={set("priceUsd")} className={input} /></Label>
          <Label text="Slots (0 = unlimited)"><input type="number" min="0" value={f.slotsTotal} onChange={set("slotsTotal")} className={input} /></Label>
          <Label text="Sort order"><input type="number" value={f.sortOrder} onChange={set("sortOrder")} className={input} /></Label>
        </div>
        <Label text="Line shown with the price, e.g. “Includes a signed item” (optional)"><input value={f.includesText} onChange={set("includesText")} className={input} /></Label>
        <div className="flex flex-wrap items-end gap-5">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.collectShipping} onChange={set("collectShipping")} /> Ask for a shipping address</label>
          {f.collectShipping && <Label text="Shipping fee (USD)"><input type="number" min="0" step="0.01" value={f.shippingFeeUsd} onChange={set("shippingFeeUsd")} className={`${input} w-32`} /></Label>}
        </div>
        <Label text="Sizes, separated by commas (leave empty if none)"><input value={f.sizes} onChange={set("sizes")} className={input} placeholder="S, M, L, XL" /></Label>
        {f.kind === "video" && <label className="flex items-center gap-2"><input type="checkbox" checked={f.isCustom} onChange={set("isCustom")} /> Custom video (larger request box)</label>}
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.active} onChange={set("active")} /> Visible on the site</label>
        {err && <p role="alert" className="text-crimson">{err}</p>}
        <div className="flex gap-3">
          <button className="bg-ink px-5 py-2 text-white">{editing ? "Save changes" : "Add option"}</button>
          {editing && <button type="button" className={btn} onClick={() => { setEditing(null); setF(blank); }}>Cancel</button>}
        </div>
      </form>
      <div className="mt-8 space-y-4">
        {list.map((o) => (
          <article key={o._id} className="border-t border-ink/25 bg-white p-4">
            <header className="flex flex-wrap items-center justify-between gap-2">
              <strong>{o.title} <span className="font-normal text-slate">({KIND_NAME[o.kind]})</span></strong>
              <span className={`px-2 py-0.5 text-sm ${o.active ? "bg-green-200" : "bg-red-200"}`}>{o.active ? "visible" : "hidden"}</span>
            </header>
            <p className="mt-1 text-sm text-slate">{money(o.priceUsd)}{o.collectShipping ? ` + ${money(o.shippingFeeUsd)} shipping` : ""}{o.slotsTotal > 0 ? `, ${o.slotsTaken}/${o.slotsTotal} slots held` : ", unlimited slots"}</p>
            <div className="mt-3 flex gap-2"><button className={btn} onClick={() => edit(o)}>Edit</button><button className={btn} onClick={() => del(o._id)}>Delete</button></div>
          </article>
        ))}
      </div>
    </div>
  );
}

function Payments() {
  const [s, setS] = useState(null);
  const [msg, setMsg] = useState("");
  const [uploading, setUploading] = useState(null);
  useEffect(() => { adminReq("/api/admin/settings").then(setS).catch((x) => setMsg(x.message)); }, []);
  if (!s) return <p className="text-slate">{msg || "Loading…"}</p>;
  const methods = s.paymentMethods || [];
  const limits = s.weeklyLimits || {};
  const update = (id, ch) => setS((c) => ({ ...c, paymentMethods: c.paymentMethods.map((m) => (m.id === id ? { ...m, ...ch } : m)) }));
  const save = async (e) => {
    e.preventDefault(); setMsg("");
    try { setS(await adminReq("/api/admin/settings", { method: "PUT", body: s })); setMsg("Saved."); } catch (x) { setMsg(x.message); }
  };
  const upload = async (id, e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg("Choose an image file for the QR code.");
    setUploading(id); setMsg("");
    try { update(id, { imageUrl: await uploadToCloudinary(file) }); } catch (x) { setMsg(x.message); } finally { setUploading(null); }
  };
  return (
    <form onSubmit={save} className="max-w-2xl space-y-5">
      <h3 className="font-display text-xl font-bold">Weekly limits</h3>
      <p className="text-sm text-slate">Orders allowed per week for each type (not counting rejected ones). The week resets Monday, 00:00 UTC. Use 0 for no limit. Example: set Video to 3 for “3 private videos a week”.</p>
      <div className="grid gap-4 sm:grid-cols-4">
        {KINDS.map(([k, n]) => (
          <Label key={k} text={n}><input type="number" min="0" value={limits[k] ?? 0} onChange={(e) => setS({ ...s, weeklyLimits: { ...limits, [k]: e.target.value } })} className={input} /></Label>
        ))}
      </div>

      <h3 className="font-display text-xl font-bold">Monero and gift cards</h3>
      <Label text="Main Monero (XMR) address"><input value={s.xmrAddress || ""} onChange={(e) => setS({ ...s, xmrAddress: e.target.value })} placeholder="4... or 8..." spellCheck={false} className={input} /></Label>
      <p className="text-sm text-slate">Fans see this address and a QR code at checkout. Leave it empty to turn Monero off.</p>
      {s.xmrAddress && <div className="inline-block bg-white p-3"><QRCodeSVG value={`monero:${s.xmrAddress.trim()}`} size={120} /></div>}
      <Label text="Note under the address (optional)"><input value={s.xmrNote || ""} onChange={(e) => setS({ ...s, xmrNote: e.target.value })} className={input} /></Label>
      <Label text="Gift card types, separated by commas"><input value={(s.giftCardTypes || []).join(", ")} onChange={(e) => setS({ ...s, giftCardTypes: e.target.value.split(",").map((t) => t.trim()) })} className={input} /></Label>
      <Label text="Hide gift cards when the order total is above (USD, 0 = never hide)"><input type="number" min="0" value={s.giftCardMaxUsd ?? 0} onChange={(e) => setS({ ...s, giftCardMaxUsd: e.target.value })} className={`${input} w-40`} /></Label>

      <h3 className="font-display text-xl font-bold">Venmo, Cash App and other methods</h3>
      <p className="text-sm text-slate">A method shows at checkout once it has a service, a name, and payment details or a QR image.</p>
      {methods.map((m) => (
        <section key={m.id} className="space-y-3 border-t border-ink/20 pt-4">
          <div className="grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
            <Label text="Service"><select value={m.service || ""} onChange={(e) => update(m.id, { service: e.target.value })} className={input}><option value="">Select a service</option>{Object.entries(SERVICE).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></Label>
            <Label text="Name"><input maxLength={100} value={m.name || ""} onChange={(e) => update(m.id, { name: e.target.value })} className={input} placeholder="Cornell’s Venmo" /></Label>
            <button type="button" className={btn} onClick={() => setS((c) => ({ ...c, paymentMethods: c.paymentMethods.filter((x) => x.id !== m.id) }))}>Remove</button>
          </div>
          <Label text="Payment information (optional)"><textarea rows={2} maxLength={500} value={m.paymentInfo || ""} onChange={(e) => update(m.id, { paymentInfo: e.target.value })} className={input} placeholder="@handle or email" /></Label>
          <div>
            {m.imageUrl && <div className="mb-2 flex items-center gap-3"><img src={m.imageUrl} alt={`QR code for ${m.name || "payment method"}`} className="size-24 object-contain" /><button type="button" className={btn} onClick={() => update(m.id, { imageUrl: "" })}>Remove image</button></div>}
            <label className={`${btn} inline-block cursor-pointer`}><input type="file" accept="image/*" hidden onChange={(e) => upload(m.id, e)} />{uploading === m.id ? "Uploading…" : m.imageUrl ? "Replace QR image" : "Upload QR image"}</label>
          </div>
        </section>
      ))}
      <button type="button" className={btn} onClick={() => setS((c) => ({ ...c, paymentMethods: [...(c.paymentMethods || []), { id: crypto.randomUUID(), service: "", name: "", paymentInfo: "", imageUrl: "" }] }))}>Add payment method</button>
      {msg && <p role={msg === "Saved." ? "status" : "alert"} className={msg === "Saved." ? "text-slate" : "text-crimson"}>{msg}</p>}
      <div><button className="bg-ink px-6 py-3 text-white">Save settings</button></div>
    </form>
  );
}

export default function Admin() {
  const [authed, setAuthed] = useState(!!token.get());
  const [tab, setTab] = useState("orders");
  if (!authed) return <Login onOk={() => setAuthed(true)} />;
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-12 md:px-12">
      <a href="/" className="text-sm underline underline-offset-4">Back to site</a>
      <header className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-serif text-xl italic text-crimson">Cornell Young IV</p>
          <h1 className="font-display text-5xl font-black">Admin</h1>
        </div>
        <button className="bg-ink px-4 py-2 text-white" onClick={() => { token.clear(); setAuthed(false); }}>Sign out</button>
      </header>
      <nav className="mt-8 flex flex-wrap gap-2 border-b border-ink/20 pb-3" aria-label="Admin sections">
        {[["orders", "Orders"], ["checkouts", "Unfinished checkouts"], ["offerings", "Offerings"], ["payments", "Payments & limits"]].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} aria-current={tab === k} className={`px-4 py-2 ${tab === k ? "bg-ink text-white" : "border border-ink/30"}`}>{l}</button>
        ))}
      </nav>
      <div className="mt-8">
        {tab === "orders" && <Orders />}
        {tab === "checkouts" && <Checkouts />}
        {tab === "offerings" && <Offerings />}
        {tab === "payments" && <Payments />}
      </div>
    </main>
  );
}
