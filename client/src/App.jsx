import { useState } from "react";
import { site } from "./config";
import { apiUrl } from "./api";

const pad = "px-6 md:px-12 lg:px-20";

function Img({ img, className = "" }) {
  const [missing, setMissing] = useState(!img.src);
  if (missing) {
    return (
      <div
        role="img"
        aria-label={img.alt}
        className={`grid place-items-center bg-slate/15 p-4 text-center text-sm text-slate ${className}`}
        style={{ backgroundImage: "repeating-linear-gradient(135deg, transparent 0 14px, rgb(0 0 0 / 0.04) 14px 15px)" }}
      >
        <span>{img.label}<br />replace in client/public/images</span>
      </div>
    );
  }
  return <img src={img.src} alt={img.alt} loading="lazy" onError={() => setMissing(true)} className={`object-cover ${className}`} />;
}

function Nav() {
  return (
    <nav aria-label="Main" className="flex items-center justify-between gap-6">
      <a href="#top" className="font-display text-lg font-black tracking-tight">CY<span className="font-serif italic font-normal">IV</span></a>
      <ul className="hidden gap-8 text-sm font-medium md:flex">
        {site.nav.map((n) => (
          <li key={n.href}><a href={n.href} className="hover:text-crimson">{n.label}</a></li>
        ))}
      </ul>
      <a href="#meet" className="bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-crimson">Request a meet & greet</a>
    </nav>
  );
}

function Hero() {
  const { hero, images } = site;
  const d = (n) => ({ animationDelay: `${n}ms` });
  return (
    <header id="top" className={`${pad} overflow-hidden pt-6 pb-20`}>
      <Nav />
      <div className="mt-14 grid items-center gap-10 lg:grid-cols-12">
        <div className="relative z-10 lg:col-span-7">
          <p className="hero-in font-serif text-3xl italic" style={d(0)}>{hero.role}</p>
          <h1 className="font-display font-black uppercase leading-[0.8] tracking-tighter text-[clamp(4.5rem,16vw,13rem)]">
            {hero.lines.map((l, i) => (
              <span key={l} className={`hero-in block ${i === hero.lines.length - 1 ? "font-serif font-normal normal-case italic tracking-normal" : ""} ${i === 1 ? "lg:ml-24" : ""}`} style={d(120 + i * 140)}>{l}</span>
            ))}
          </h1>
          <p className="hero-in mt-8 max-w-md text-lg leading-relaxed text-slate" style={d(650)}>{hero.intro}</p>
          <a href="#meet" className="hero-in mt-8 inline-block bg-crimson px-6 py-3 font-medium text-white hover:bg-ink" style={d(750)}>{hero.cta}</a>
        </div>
        <div className="hero-in relative h-[30rem] lg:col-span-5 lg:h-[36rem]" style={d(300)}>
          <Img img={images.hero1} className="absolute right-0 top-0 h-[84%] w-[76%] grayscale" />
          <Img img={images.hero2} className="absolute bottom-0 left-0 h-[44%] w-[50%] border-8 border-paper grayscale" />
        </div>
      </div>
      <dl className="mt-16 grid gap-6 border-t-2 border-ink pt-6 sm:grid-cols-3">
        {hero.stats.map((s) => (
          <div key={s.value}>
            <dt className="font-display text-4xl font-black">{s.value}</dt>
            <dd className="mt-1 text-slate">{s.label}</dd>
          </div>
        ))}
      </dl>
    </header>
  );
}

function About() {
  const { about, images } = site;
  return (
    <section id="about" className={`${pad} grid gap-12 py-24 lg:grid-cols-12`}>
      <Img img={images.about} className="aspect-[4/5] w-full lg:col-span-5" />
      <div className="lg:col-span-7">
        <h2 className="font-serif text-5xl italic leading-tight md:text-6xl">{about.heading}</h2>
        <div className="mt-8 max-w-prose space-y-5 text-lg leading-relaxed">
          {about.paragraphs.map((p) => <p key={p.slice(0, 24)}>{p}</p>)}
        </div>
        <p className="mt-8 font-serif text-2xl italic text-crimson">{about.note}</p>
      </div>
    </section>
  );
}

function Career() {
  return (
    <section id="career" className={`${pad} grid gap-16 border-t border-ink/15 py-24 lg:grid-cols-2`}>
      <div>
        <h2 className="font-serif text-5xl italic">Career</h2>
        <ol className="mt-10 border-l-2 border-ink">
          {site.career.map((c) => (
            <li key={c.year + c.title} className="relative pb-10 pl-8 last:pb-0">
              <span className="absolute -left-[7px] top-2 size-3 bg-crimson" aria-hidden="true" />
              <p className="font-display text-sm font-bold text-crimson">{c.year}</p>
              <h3 className="font-display text-2xl font-black">{c.title}</h3>
              <p className="font-medium">{c.role}</p>
              <p className="mt-1 max-w-md text-slate">{c.note}</p>
            </li>
          ))}
        </ol>
      </div>
      <div>
        <h2 className="font-serif text-5xl italic">At a glance</h2>
        <dl className="mt-10">
          {site.facts.map((f) => (
            <div key={f.label} className="flex justify-between gap-6 border-b border-ink/15 py-4">
              <dt className="text-slate">{f.label}</dt>
              <dd className="text-right font-serif text-xl">
                {f.href ? <a href={f.href} className="underline decoration-crimson underline-offset-4 hover:text-crimson">{f.value}</a> : f.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Gallery() {
  const g = site.images.gallery;
  return (
    <section className={`${pad} pb-24`} aria-label={site.gallery.heading}>
      <h2 className="mb-8 font-serif text-4xl italic">{site.gallery.heading}</h2>
      <div className="grid gap-4 md:grid-cols-3 md:grid-rows-2">
        <Img img={g[0]} className="h-80 w-full md:row-span-2 md:h-full md:min-h-[32rem]" />
        <Img img={g[1]} className="h-64 w-full" />
        <Img img={g[2]} className="h-64 w-full" />
      </div>
    </section>
  );
}

function Stars({ n }) {
  return (
    <p aria-label={`${n} out of 5 stars`} className="text-xl tracking-widest text-crimson">
      <span aria-hidden="true">{"★".repeat(n)}{"☆".repeat(5 - n)}</span>
    </p>
  );
}

function Reviews() {
  const items = site.reviews.items.slice(0, 4);
  return (
    <section id="reviews" className={`${pad} bg-white py-24`}>
      <h2 className="max-w-3xl font-serif text-5xl italic leading-tight md:text-6xl">{site.reviews.heading}</h2>
      <div className="mt-14 grid gap-x-16 gap-y-12 md:grid-cols-2">
        {items.map((r, i) => (
          <figure key={i} className="border-t-2 border-ink pt-6">
            <Stars n={r.rating} />
            <blockquote className={`mt-4 font-serif leading-snug ${i === 0 ? "text-3xl md:text-4xl" : "text-2xl"}`}>“{r.text}”</blockquote>
            <figcaption className="mt-5 text-sm">
              <span className="font-semibold">{r.name}</span>
              <span className="text-slate"> · {r.detail}{r.date ? `, ${r.date}` : ""}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function Meet() {
  const { meet, teamEmail, images } = site;
  const [f, setF] = useState({ name: "", email: "", city: "", type: meet.types[0], message: "" });
  const [sent, setSent] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSent(false);
    setError("");

    try {
      const response = await fetch(apiUrl("/api/requests"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(f),
      });

      if (!response.ok) {
        const result = await response.json();
        throw new Error(result.error || "Unable to send your request.");
      }

      setSent(true);
      setF({ name: "", email: "", city: "", type: meet.types[0], message: "" });
    } catch (requestError) {
      setError(requestError.message || "Unable to send your request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const [before, after] = site.meet.heading.split(meet.highlight);
  const field = "w-full border-b border-white/40 bg-transparent py-3 text-white placeholder:text-white/40 focus:border-marker focus:outline-none";
  const label = "block text-sm text-white/70";

  return (
    <section id="meet" className={`${pad} bg-navy py-24 text-white`}>
      <div className="grid gap-16 lg:grid-cols-2">
        <div>
          <h2 className="font-display text-5xl font-black leading-[1.02] tracking-tight md:text-6xl">
            {before}<mark className="bg-marker px-1 text-ink">{meet.highlight}</mark>{after}
          </h2>
          <p className="mt-6 max-w-md text-lg leading-relaxed text-white/80">{meet.body}</p>
          <Img img={images.meet} className="mt-10 aspect-[4/3] w-full max-w-md" />
        </div>
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div><label htmlFor="name" className={label}>Full name</label><input id="name" required value={f.name} onChange={set("name")} className={field} autoComplete="name" /></div>
            <div><label htmlFor="email" className={label}>Email</label><input id="email" type="email" required value={f.email} onChange={set("email")} className={field} autoComplete="email" /></div>
            <div><label htmlFor="city" className={label}>City and country</label><input id="city" required value={f.city} onChange={set("city")} className={field} autoComplete="address-level2" /></div>
            <div>
              <label htmlFor="type" className={label}>Request type</label>
              <select id="type" value={f.type} onChange={set("type")} className={`${field} [&>option]:text-ink`}>
                {meet.types.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
          <div><label htmlFor="message" className={label}>Message</label><textarea id="message" rows={4} required value={f.message} onChange={set("message")} className={field} /></div>
          <button type="submit" disabled={submitting} className="bg-marker px-8 py-3 font-semibold text-ink hover:bg-white disabled:cursor-wait disabled:opacity-70">{submitting ? "Sending..." : meet.button}</button>
          {sent && <p role="status" className="text-white/80">{meet.sent}</p>}
          {error && <p role="alert" className="text-red-200">{error}</p>}
          <p className="text-sm text-white/60">Or email the team directly: <a href={`mailto:${teamEmail}`} className="underline underline-offset-4">{teamEmail}</a></p>
        </form>
      </div>
    </section>
  );
}

function Faq() {
  return (
    <section id="faq" className={`${pad} grid gap-12 py-24 lg:grid-cols-12`}>
      <h2 className="font-display text-5xl font-black leading-none tracking-tight lg:col-span-5 md:text-6xl">
        Before you <span className="bg-marker px-1">write in.</span>
      </h2>
      <div className="lg:col-span-7">
        {site.faq.map((x) => (
          <details key={x.q} className="group border-t border-ink/25 py-5 last:border-b">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-lg font-bold [&::-webkit-details-marker]:hidden">
              {x.q}
              <span aria-hidden="true" className="text-2xl text-crimson transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 max-w-prose text-slate">{x.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className={`${pad} flex flex-wrap items-center justify-between gap-4 border-t border-ink/15 py-10 text-sm text-slate`}>
      <p>© {new Date().getFullYear()} {site.name}. {site.footer.note}</p>
      <ul className="flex gap-6">
        {site.footer.socials.map((s) => <li key={s.href}><a href={s.href} className="underline underline-offset-4 hover:text-crimson">{s.label}</a></li>)}
      </ul>
    </footer>
  );
}

export default function App() {
  return (
    <>
      <Hero />
      <main>
        <About />
        <Career />
        <Gallery />
        <Reviews />
        <Meet />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
