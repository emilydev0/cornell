import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { site } from "./config";
import { api, uploadToCloudinary } from "./api";
import PhoneInput, { buildPhone, emptyPhone } from "./PhoneInput";
import Video from "./Video";

const pad = "px-6 md:px-12 lg:px-20";
const money = (n) => `$${Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
const GROUPS = [
  ["video", "Personal videos"],
  ["call", "Live video call"],
  ["meet", "Meet & greet"],
  ["merch", "Signed merch"],
];
const SERVICE = { venmo: "Venmo", cashapp: "Cash App", zelle: "Zelle", paypal: "PayPal", chime: "Chime" };
const field = "w-full border-b border-ink/40 bg-transparent py-3 text-ink placeholder:text-ink/40 focus:border-crimson focus:outline-none";
const label = "block text-sm text-slate";

function Field({ id, text, children }) {
  return <div><label htmlFor={id} className={label}>{text}</label>{children}</div>;
}

function groupByPrice(offerings) {
  const groups = new Map();
  for (const offering of offerings) {
    const key = `${offering.priceUsd}:${offering.collectShipping}:${offering.shippingFeeUsd}`;
    const group = groups.get(key);
    if (group) group.push(offering);
    else groups.set(key, [offering]);
  }
  return [...groups.values()];
}

/* ---------- Checkout dialog ---------- */
function Checkout({ offering, onClose }) {
  const [step, setStep] = useState("details");
  const [f, setF] = useState({ fullName: "", email: "", forName: "", occasion: "", instructions: "", pronunciation: "", preferredTimes: "", timeZone: "", notes: "", size: "", line1: "", line2: "", city: "", state: "", zip: "", country: "" });
  const [phone, setPhone] = useState(emptyPhone);
  const [settings, setSettings] = useState(null);
  const [choice, setChoice] = useState(null); // { type: 'custom', id } | { type: 'xmr' } | { type: 'giftcard' }
  const [rate, setRate] = useState(null);
  const [gift, setGift] = useState({ type: "", value: "", note: "" });
  const [proofs, setProofs] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ref, setRef] = useState("");
  const [checkoutId, setCheckoutId] = useState("");
  const [savingCheckout, setSavingCheckout] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const shipping = offering.collectShipping ? offering.shippingFeeUsd : 0;
  const total = +(offering.priceUsd + shipping).toFixed(2);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  useEffect(() => { api.settings().then((s) => { setSettings(s); setGift((g) => ({ ...g, type: s.giftCardTypes[0] || "" })); }).catch((e) => setError(e.message)); }, []);
  useEffect(() => { if (choice?.type === "xmr" && !rate) api.xmrRate().then((r) => setRate(r.usd)).catch(() => {}); }, [choice, rate]);

  const giftAllowed = settings && settings.giftCardTypes.length > 0 && (!settings.giftCardMaxUsd || total <= settings.giftCardMaxUsd);
  const methods = useMemo(() => settings?.paymentMethods || [], [settings]);
  const hasAnyMethod = methods.length > 0 || !!settings?.xmrAddress || giftAllowed;
  const picked = choice?.type === "custom" ? methods.find((m) => m.id === choice.id) : null;

  const orderDetails = () => {
    const details = {};
    if (offering.kind === "video") Object.assign(details, { forName: f.forName, occasion: f.occasion, instructions: f.instructions, pronunciation: f.pronunciation });
    if (offering.kind === "call" || offering.kind === "meet") Object.assign(details, { preferredTimes: f.preferredTimes, timeZone: f.timeZone, notes: f.notes });
    if (offering.sizes.length) details.size = f.size;
    if (offering.collectShipping) details.shipping = { line1: f.line1, line2: f.line2, city: f.city, state: f.state, zip: f.zip, country: f.country };
    return details;
  };
  const checkoutDetails = () => ({
    offeringId: offering.id,
    fullName: f.fullName,
    email: f.email,
    phone: buildPhone(phone),
    details: orderDetails(),
  });
  const toPay = async (e) => {
    e.preventDefault();
    setError("");
    setSavingCheckout(true);
    try {
      const checkout = await api.saveCheckout(checkoutDetails(), checkoutId);
      setCheckoutId(checkout.checkoutId);
      setStep("pay");
    } catch (x) {
      setError(x.message);
    } finally {
      setSavingCheckout(false);
    }
  };

  const onFiles = async (e) => {
    const files = [...(e.target.files || [])].slice(0, 6 - proofs.length);
    e.target.value = "";
    if (!files.length) return;
    setUploading(true); setError("");
    try {
      const urls = [];
      for (const file of files) urls.push(await uploadToCloudinary(file));
      setProofs((p) => [...p, ...urls]);
    } catch (x) { setError(x.message); } finally { setUploading(false); }
  };

  const submit = async () => {
    setError("");
    if (!choice) return setError("Choose how you are paying.");
    if (!proofs.length) return setError("Upload your payment receipt first.");
    if (!checkoutId) return setError("Please continue to payment again before submitting.");
    setBusy(true);
    try {
      const res = await api.order({
        ...checkoutDetails(), checkoutId,
        method: choice.type, paymentMethodId: choice.id, proofUrls: proofs,
        giftCardType: gift.type, giftCardValueUsd: gift.value, giftCardNote: gift.note,
      });
      setRef(res.ref); setStep("done");
    } catch (x) {
      setError(x.message);
    } finally { setBusy(false); }
  };

  const kind = offering.kind;
  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/70 px-4 py-8" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="co-title" className="mx-auto max-w-2xl bg-paper p-6 text-ink md:p-10">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 id="co-title" className="font-display text-3xl font-black">{offering.title}</h2>
            <p className="mt-1 font-serif text-2xl italic text-crimson">{money(total)}{shipping > 0 && <span className="text-base text-slate not-italic"> ({money(offering.priceUsd)} + {money(shipping)} shipping)</span>}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-3xl leading-none">×</button>
        </div>

        {step === "details" && (
          <form onSubmit={toPay} className="mt-8 space-y-6">
            <div className="grid gap-6 sm:grid-cols-2">
              <Field id="co-name" text="Your full name"><input id="co-name" required minLength={2} value={f.fullName} onChange={set("fullName")} autoComplete="name" className={field} /></Field>
              <Field id="co-email" text="Email (we send everything here)"><input id="co-email" type="email" required value={f.email} onChange={set("email")} autoComplete="email" className={field} /></Field>
            </div>
            <Field id="co-phone" text="Phone number">
              <PhoneInput id="co-phone" value={phone} onChange={setPhone} inputClass={`${field} flex-1 min-w-0`} />
            </Field>

            {kind === "video" && (
              <>
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field id="co-for" text="Who is the video for?"><input id="co-for" required value={f.forName} onChange={set("forName")} className={field} /></Field>
                  <Field id="co-occ" text="Occasion (optional)"><input id="co-occ" value={f.occasion} onChange={set("occasion")} className={field} placeholder="Birthday, graduation…" /></Field>
                </div>
                <Field id="co-ins" text={offering.isCustom ? "Describe the video you want" : "What should Cornell say?"}>
                  <textarea id="co-ins" required rows={offering.isCustom ? 6 : 4} minLength={5} maxLength={1000} value={f.instructions} onChange={set("instructions")} className={field} placeholder={offering.isCustom ? "Tell the team exactly what you have in mind." : "Names, inside jokes, a message you want him to pass on."} />
                  <span className="text-xs text-slate">{f.instructions.length}/1000</span>
                </Field>
                <Field id="co-pron" text="How to pronounce the name (optional)"><input id="co-pron" value={f.pronunciation} onChange={set("pronunciation")} className={field} /></Field>
                <p className="text-sm text-slate">{site.book.videoNote}</p>
              </>
            )}

            {(kind === "call" || kind === "meet") && (
              <>
                <Field id="co-times" text="Days and times that suit you"><textarea id="co-times" required rows={3} maxLength={500} value={f.preferredTimes} onChange={set("preferredTimes")} className={field} placeholder="e.g. Weekday evenings, or Saturdays after 2 pm" /></Field>
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field id="co-tz" text={kind === "meet" ? "Your city or time zone" : "Your time zone"}><input id="co-tz" value={f.timeZone} onChange={set("timeZone")} className={field} placeholder="Eastern, Lagos, Los Angeles…" /></Field>
                  <Field id="co-notes" text="Anything else? (optional)"><input id="co-notes" value={f.notes} onChange={set("notes")} className={field} placeholder={kind === "meet" ? "Bringing a guest, accessibility needs" : ""} /></Field>
                </div>
                <p className="text-sm text-slate">{kind === "meet" ? site.book.meetNote : site.book.callNote}</p>
              </>
            )}

            {offering.sizes.length > 0 && (
              <Field id="co-size" text="Size">
                <select id="co-size" required value={f.size} onChange={set("size")} className={field}>
                  <option value="">Choose a size</option>
                  {offering.sizes.map((s) => <option key={s}>{s}</option>)}
                </select>
              </Field>
            )}

            {offering.collectShipping && (
              <fieldset className="space-y-6">
                <legend className="font-display text-lg font-bold">Shipping address</legend>
                <Field id="co-l1" text="Street address"><input id="co-l1" required value={f.line1} onChange={set("line1")} autoComplete="address-line1" className={field} /></Field>
                <Field id="co-l2" text="Apartment, suite (optional)"><input id="co-l2" value={f.line2} onChange={set("line2")} autoComplete="address-line2" className={field} /></Field>
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field id="co-city" text="City"><input id="co-city" required value={f.city} onChange={set("city")} autoComplete="address-level2" className={field} /></Field>
                  <Field id="co-state" text="State or region"><input id="co-state" value={f.state} onChange={set("state")} autoComplete="address-level1" className={field} /></Field>
                  <Field id="co-zip" text="ZIP or postal code"><input id="co-zip" required value={f.zip} onChange={set("zip")} autoComplete="postal-code" className={field} /></Field>
                  <Field id="co-country" text="Country"><input id="co-country" required value={f.country} onChange={set("country")} autoComplete="country-name" className={field} /></Field>
                </div>
              </fieldset>
            )}
            {offering.includesText && <p className="border-l-4 border-marker pl-3 font-medium">{offering.includesText}</p>}
            <button disabled={savingCheckout} className="bg-crimson px-8 py-3 font-semibold text-white hover:bg-ink disabled:cursor-wait disabled:opacity-70">{savingCheckout ? "Saving…" : "Continue to payment"}</button>
          </form>
        )}

        {step === "pay" && (
          <div className="mt-8 space-y-6">
            <button type="button" onClick={() => setStep("details")} className="text-sm underline underline-offset-4">Back to details</button>
            {!settings && !error && <p>Loading payment options…</p>}
            {settings && !hasAnyMethod && <p role="alert" className="text-crimson">No payment method is available right now. Please contact the team at {site.teamEmail}.</p>}
            {settings && hasAnyMethod && (
              <fieldset>
                <legend className="font-display text-lg font-bold">How do you want to pay {money(total)}?</legend>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {methods.map((m) => (
                    <label key={m.id} className={`flex cursor-pointer items-center gap-3 border p-3 ${choice?.id === m.id ? "border-ink bg-white" : "border-ink/25"}`}>
                      <input type="radio" name="pay" checked={choice?.id === m.id} onChange={() => setChoice({ type: "custom", id: m.id })} />
                      <span><span className="font-semibold">{SERVICE[m.service] || m.service}</span><span className="block text-sm text-slate">{m.name}</span></span>
                    </label>
                  ))}
                  {settings.xmrAddress && (
                    <label className={`flex cursor-pointer items-center gap-3 border p-3 ${choice?.type === "xmr" ? "border-ink bg-white" : "border-ink/25"}`}>
                      <input type="radio" name="pay" checked={choice?.type === "xmr"} onChange={() => setChoice({ type: "xmr" })} /><span className="font-semibold">Monero (XMR)</span>
                    </label>
                  )}
                  {giftAllowed && (
                    <label className={`flex cursor-pointer items-center gap-3 border p-3 ${choice?.type === "giftcard" ? "border-ink bg-white" : "border-ink/25"}`}>
                      <input type="radio" name="pay" checked={choice?.type === "giftcard"} onChange={() => setChoice({ type: "giftcard" })} /><span className="font-semibold">Gift card</span>
                    </label>
                  )}
                </div>
              </fieldset>
            )}

            {picked && (
              <div className="space-y-3 border-t border-ink/20 pt-5">
                <p>Send exactly <strong>{money(total)}</strong> with <strong>{SERVICE[picked.service] || picked.service}</strong> to:</p>
                {picked.paymentInfo && <p className="whitespace-pre-wrap bg-white p-3 font-medium">{picked.paymentInfo}</p>}
                {picked.imageUrl && <img src={picked.imageUrl} alt={`QR code for ${picked.name}`} className="size-44 border border-ink/20 bg-white object-contain" />}
                <p className="text-sm text-slate">Then upload a screenshot of the receipt below.</p>
              </div>
            )}
            {choice?.type === "xmr" && (
              <div className="space-y-3 border-t border-ink/20 pt-5">
                <p>Send <strong>{rate ? `${(total / rate).toFixed(6)} XMR` : "the Monero equivalent"}</strong> ({money(total)}) to this address:</p>
                <p className="break-all bg-white p-3 font-mono text-sm">{settings.xmrAddress}</p>
                <div className="inline-block bg-white p-3"><QRCodeSVG value={`monero:${settings.xmrAddress}`} size={140} /></div>
                {settings.xmrNote && <p className="text-sm text-slate">{settings.xmrNote}</p>}
              </div>
            )}
            {choice?.type === "giftcard" && (
              <div className="space-y-5 border-t border-ink/20 pt-5">
                <p>Buy a gift card worth at least <strong>{money(total)}</strong>, then upload clear photos of the front and back with the code visible.</p>
                <div className="grid gap-6 sm:grid-cols-2">
                  <Field id="gc-type" text="Gift card type"><select id="gc-type" value={gift.type} onChange={(e) => setGift({ ...gift, type: e.target.value })} className={field}>{settings.giftCardTypes.map((t) => <option key={t}>{t}</option>)}</select></Field>
                  <Field id="gc-val" text="Card value (USD)"><input id="gc-val" type="number" min={total} step="1" value={gift.value} onChange={(e) => setGift({ ...gift, value: e.target.value })} className={field} /></Field>
                </div>
                <Field id="gc-note" text="Note (optional)"><input id="gc-note" maxLength={300} value={gift.note} onChange={(e) => setGift({ ...gift, note: e.target.value })} className={field} /></Field>
              </div>
            )}

            {choice && (
              <div className="border-t border-ink/20 pt-5">
                <label className="inline-block cursor-pointer border border-ink px-4 py-2 font-medium hover:bg-ink hover:text-white">
                  <input type="file" accept="image/*,application/pdf" multiple hidden onChange={onFiles} disabled={uploading || proofs.length >= 6} />
                  {uploading ? "Uploading…" : choice.type === "giftcard" ? "Upload gift card photos" : "Upload receipt screenshot"}
                </label>
                {proofs.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-3">
                    {proofs.map((u) => (
                      <li key={u} className="relative">
                        {/\.pdf$/i.test(u) ? <span className="grid size-20 place-items-center bg-white text-sm">PDF</span> : <img src={u} alt="Uploaded proof of payment" className="size-20 object-cover" />}
                        <button type="button" aria-label="Remove file" onClick={() => setProofs(proofs.filter((p) => p !== u))} className="absolute -right-2 -top-2 grid size-6 place-items-center bg-ink text-white">×</button>
                      </li>
                    ))}
                  </ul>
                )}
                <button type="button" onClick={submit} disabled={busy || uploading} className="mt-6 block bg-crimson px-8 py-3 font-semibold text-white hover:bg-ink disabled:cursor-wait disabled:opacity-70">{busy ? "Submitting…" : "Submit order"}</button>
              </div>
            )}
          </div>
        )}

        {step === "done" && (
          <div className="mt-8 space-y-5" role="status">
            <p className="font-serif text-3xl italic">Order received.</p>
            <p>Your reference code is</p>
            <p className="font-display text-4xl font-black tracking-wide">{ref}</p>
            <button type="button" className="border border-ink px-4 py-2 text-sm" onClick={() => navigator.clipboard?.writeText(ref)}>Copy code</button>
            <p className="text-slate">Save this code. The team will check your payment and email you at {f.email}. {kind === "video" ? site.book.videoDelivery : kind === "merch" ? site.book.merchDelivery : site.book.bookingDelivery}</p>
            <button type="button" onClick={onClose} className="bg-ink px-6 py-3 font-medium text-white">Close</button>
          </div>
        )}
        {error && <p role="alert" className="mt-6 text-crimson">{error}</p>}
      </div>
    </div>
  );
}

/* ---------- Order status lookup ---------- */
function Lookup() {
  const [f, setF] = useState({ ref: "", email: "" });
  const [res, setRes] = useState(null);
  const [err, setErr] = useState("");
  const go = async (e) => {
    e.preventDefault(); setErr(""); setRes(null);
    try { setRes(await api.status(f)); } catch (x) { setErr(x.message); }
  };
  const text = {
    pending: "Waiting for the team to check your payment.",
    approved: "Payment confirmed. The team is working on your order.",
    delivered: "Delivered. Check your email, including spam.",
    rejected: `We could not confirm this order. Email the team at ${site.teamEmail}.`,
  };
  const inp = "w-full border-b border-white/40 bg-transparent py-3 text-white placeholder:text-white/40 focus:border-marker focus:outline-none";
  return (
    <div className="mt-20 border-t border-white/25 pt-10">
      <h3 className="font-display text-2xl font-black">{site.book.lookupHeading}</h3>
      <form onSubmit={go} className="mt-4 grid max-w-2xl items-end gap-6 sm:grid-cols-[1fr_1fr_auto]">
        <div><label htmlFor="lk-ref" className="block text-sm text-white/70">Reference code</label><input id="lk-ref" required value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} placeholder="CY-A1B2C3" className={inp} /></div>
        <div><label htmlFor="lk-email" className="block text-sm text-white/70">Email</label><input id="lk-email" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} className={inp} /></div>
        <button className="bg-marker px-6 py-3 font-semibold text-ink hover:bg-white">Check status</button>
      </form>
      {res && <p role="status" className="mt-5 text-lg"><strong>{res.title}</strong> ({res.ref}): {text[res.status]}</p>}
      {err && <p role="alert" className="mt-5 text-red-200">{err}</p>}
    </div>
  );
}

/* ---------- Section ---------- */
export default function Booking() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [active, setActive] = useState(null);
  useEffect(() => { api.offerings().then(setData).catch((e) => setErr(e.message)); }, []);
  const { book } = site;
  const [before, after] = book.heading.split(book.highlight);

  return (
    <section id="book" className={`${pad} bg-navy py-24 text-white`}>
      <h2 className="max-w-3xl font-display text-5xl font-black leading-[1.02] tracking-tight md:text-6xl">
        {before}<mark className="bg-marker px-1 text-ink">{book.highlight}</mark>{after}
      </h2>
      <div className="mt-6 grid items-center gap-10 lg:grid-cols-12">
        <p className="max-w-xl text-lg leading-relaxed text-white/80 lg:col-span-6">{book.body}</p>
        <Video video={site.videos.order} className="aspect-video w-full lg:col-span-6" />
      </div>

      {!data && !err && <p className="mt-12 text-white/70">Loading…</p>}
      {err && <p role="alert" className="mt-12 text-red-200">{err}</p>}
      {data && !data.offerings.length && <p className="mt-12 text-white/70">Nothing is open for orders right now. Check back soon.</p>}

      {data && GROUPS.map(([kind, name], groupIndex) => {
        const items = data.offerings.filter((o) => o.kind === kind);
        if (!items.length) return null;
        const priceGroups = groupByPrice(items);
        const wk = data.weekly[kind];
        return (
          <div key={kind} className="mt-16 border-t border-white/15 pt-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex items-start gap-4">
                <span aria-hidden="true" className="pt-2 font-mono text-sm tracking-widest text-marker">0{groupIndex + 1}</span>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-white/50">Choose an experience</p>
                  <h3 className="mt-1 font-serif text-4xl italic">{name}</h3>
                </div>
              </div>
              {wk && <p className="rounded-full border border-marker/30 bg-marker/10 px-4 py-2 text-sm text-marker">{wk.left > 0 ? `${wk.left} of ${wk.limit} left this week` : "Sold out this week. New spots open Monday."}</p>}
            </div>
            <ul className="mt-5 space-y-4">
              {priceGroups.map((group) => {
                const price = group[0];
                return (
                  <li key={price.id} className="grid overflow-hidden border border-white/15 bg-white/5 md:grid-cols-[minmax(0,1fr)_15rem]">
                    <aside className="order-first flex items-center justify-between gap-5 border-b border-white/10 bg-white/5 px-5 py-5 sm:px-7 md:order-last md:flex-col md:items-start md:justify-center md:border-b-0 md:border-l">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/50">{group.length > 1 ? "One price for every choice" : "Price"}</p>
                        <p className="mt-1 font-serif text-4xl leading-none text-marker md:text-5xl">{money(price.priceUsd)}</p>
                      </div>
                      {price.collectShipping && price.shippingFeeUsd > 0 && <p className="text-sm text-white/60">+ {money(price.shippingFeeUsd)} shipping</p>}
                    </aside>
                    <ul className="divide-y divide-white/10">
                      {group.map((o, optionIndex) => {
                        const soldOut = o.slotsLeft === 0 || (wk && wk.left === 0);
                        return (
                          <li key={o.id} className="flex flex-col gap-5 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                            <div className="flex items-start gap-4">
                              <span aria-hidden="true" className="pt-0.5 font-mono text-xs text-white/35">{String(optionIndex + 1).padStart(2, "0")}</span>
                              <div>
                                <p className="font-display text-xl font-bold">{o.title}</p>
                              <p className="mt-1 max-w-xl text-white/70">{o.description}</p>
                              {o.includesText && <p className="mt-2 text-sm font-medium text-marker">{o.includesText}</p>}
                              {o.slotsLeft !== null && o.slotsLeft > 0 && <p className="mt-1 text-sm text-white/60">{o.slotsLeft} {o.slotsLeft === 1 ? "spot" : "spots"} left</p>}
                              </div>
                            </div>
                            <button type="button" aria-label={soldOut ? `${o.title} is sold out` : `Order ${o.title}`} disabled={soldOut} onClick={() => setActive(o)} className="inline-flex shrink-0 items-center justify-center gap-3 border border-marker px-5 py-3 font-semibold text-marker transition-colors hover:bg-marker hover:text-ink disabled:cursor-not-allowed disabled:border-white/15 disabled:bg-white/5 disabled:text-white/40">
                              {soldOut ? "Sold out" : <>Order <span aria-hidden="true">→</span></>}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

      <Lookup />
      <p className="mt-10 text-sm text-white/60">Questions? <a href={`mailto:${site.teamEmail}`} className="text-white underline decoration-marker underline-offset-4 hover:text-marker">Email the team</a></p>
      {active && <Checkout offering={active} onClose={() => { setActive(null); api.offerings().then(setData).catch(() => {}); }} />}
    </section>
  );
}
