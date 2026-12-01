// One video slot. Paste a link in config.js and it just works:
//  - YouTube link (watch, youtu.be or shorts)  -> embedded player
//  - Vimeo link                                -> embedded player
//  - Direct file link (.mp4 / .webm / .mov)    -> native player
// Empty src shows a placeholder, same as the image slots.
function embedUrl(src) {
  try {
    const u = new URL(src);
    const host = u.hostname.replace(/^www\./, "");
    let id = "";
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (host.endsWith("youtube.com")) {
      if (u.pathname === "/watch") id = u.searchParams.get("v") || "";
      else if (/^\/(shorts|embed|live)\//.test(u.pathname)) id = u.pathname.split("/")[2];
    }
    if (id) return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
    if (host === "vimeo.com") {
      const vid = u.pathname.split("/").filter(Boolean)[0];
      if (vid) return `https://player.vimeo.com/video/${vid}`;
    }
  } catch { /* not a valid URL, fall through */ }
  return "";
}

export default function Video({ video, className = "" }) {
  const { src, poster, label, alt } = video;

  if (!src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`grid place-items-center bg-slate/15 p-4 text-center text-sm text-slate ${className}`}
        style={{ backgroundImage: "repeating-linear-gradient(135deg, transparent 0 14px, rgb(0 0 0 / 0.04) 14px 15px)" }}
      >
        <span>
          <span aria-hidden="true" className="mb-2 block text-3xl">▶</span>
          {label}<br />add a video link in config.js
        </span>
      </div>
    );
  }

  const embed = embedUrl(src);
  if (embed) {
    return (
      <iframe
        src={embed}
        title={alt}
        loading="lazy"
        allow="accelerometer; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        className={`border-0 bg-ink ${className}`}
      />
    );
  }

  return (
    <video
      preload="metadata"
      aria-label={alt}
      className={`bg-ink object-cover ${className}`}
      autoPlay
      muted
      loop
    >
      <source src={src} />
      Your browser can’t play this video.
    </video>
  );
}
