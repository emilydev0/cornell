import { useEffect, useRef, useState } from "react";
import { COUNTRIES, DEFAULT_ISO } from "./countries";

const flag = (iso) => `https://flagcdn.com/w40/${iso.toLowerCase()}.png`;
const find = (iso) => COUNTRIES.find((c) => c[0] === iso) || COUNTRIES[0];

export const emptyPhone = { iso: DEFAULT_ISO, number: "" };

// "+1 5551234567", or "" when the number is empty (phone is optional)
export function buildPhone({ iso, number }) {
  const digits = number.replace(/\D/g, "");
  return digits ? `+${find(iso)[2]} ${digits}` : "";
}

export default function PhoneInput({ value, onChange, id, inputClass = "" }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const box = useRef(null);
  const current = find(value.iso);

  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  const term = q.trim().toLowerCase();
  const list = COUNTRIES.filter(([iso, name, dial]) => !term || name.toLowerCase().includes(term) || dial.startsWith(term.replace("+", "")) || iso.toLowerCase() === term);

  return (
    <div ref={box} className="relative flex items-end gap-3">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Country code, ${current[1]} +${current[2]}`}
        onClick={() => setOpen(!open)}
        className="flex shrink-0 items-center gap-2 border-b border-ink/40 py-3 text-ink"
      >
        <img src={flag(current[0])} alt="" width="24" height="16" className="h-4 w-6 object-cover" />
        <span>+{current[2]}</span>
        <span aria-hidden="true" className="text-xs">▾</span>
      </button>
      <input
        id={id}
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="Phone (optional)"
        value={value.number}
        onChange={(e) => onChange({ ...value, number: e.target.value.replace(/[^\d\s()-]/g, "") })}
        className={inputClass}
      />
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 w-72 max-w-[85vw] border border-ink bg-white text-ink shadow-lg">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search country or code"
            aria-label="Search countries"
            className="w-full border-b border-ink/20 px-3 py-2 focus:outline-none"
          />
          <ul role="listbox" aria-label="Countries" className="max-h-60 overflow-y-auto">
            {list.map(([iso, name, dial]) => (
              <li key={iso} role="option" aria-selected={iso === value.iso}>
                <button
                  type="button"
                  onClick={() => { onChange({ ...value, iso }); setOpen(false); setQ(""); }}
                  className={`flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-marker/40 ${iso === value.iso ? "bg-marker/30" : ""}`}
                >
                  <img src={flag(iso)} alt="" width="24" height="16" loading="lazy" className="h-4 w-6 object-cover" />
                  <span className="flex-1">{name}</span>
                  <span className="text-slate">+{dial}</span>
                </button>
              </li>
            ))}
            {!list.length && <li className="px-3 py-3 text-slate">No match.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
