// ─────────────────────────────────────────────────────────────
// EDIT EVERYTHING HERE. No other file needs touching for content.
// Images: put files in client/public/images and keep or change the src paths.
// If a file is missing, a placeholder is shown automatically.
// Each `alt` describes the photo that SHOULD go there – update it
// to describe your replacement image.
// ─────────────────────────────────────────────────────────────

export const site = {
  name: "Cornell Young IV",
  teamEmail: "team.cornell@proton.me", // ← Cornell’s team email. Meet & greet requests go here.

  nav: [
    { label: "About", href: "#about" },
    { label: "Career", href: "#career" },
    { label: "Reviews", href: "#reviews" },
    { label: "Order", href: "#book" },
    { label: "FAQ", href: "#faq" },
  ],

  hero: {
    role: "Actor",
    lines: ["Cornell", "Young", "IV"],
    intro:
      "From Kirkwood, Missouri to Hillman College. Former college wide receiver, now Shaquille Johnson in Netflix’s A Different World.",
    cta: "Order from Cornell",
    stats: [
      { value: "No. 1", label: "on Netflix’s US chart at launch" },
      { value: "Season 2", label: "already confirmed" },
      { value: "6′3″", label: "and a former wide receiver" },
    ],
  },

  images: {
    hero1: {
      src: "/images/hero-1.jpg",
      label: "Hero portrait",
      alt: "Black-and-white style portrait of Cornell Young IV looking toward the camera. Replace with your main hero portrait.",
    },
    hero2: {
      src: "/images/hero-2.jpg",
      label: "Second portrait",
      alt: "Close, candid photo of Cornell Young IV smiling. Replace with a second, tighter portrait.",
    },
    about: {
      src: "/images/about.jpg",
      label: "About photo",
      alt: "Cornell Young IV in casual clothing at a public event in New York. Replace with a relaxed lifestyle photo.",
    },
    gallery: [
      {
        src: "/images/gallery-1.jpg",
        label: "Gallery 1",
        alt: "Cornell Young IV on the red carpet at the A Different World premiere. Replace with a premiere photo.",
      },
      {
        src: "/images/gallery-2.jpg",
        label: "Gallery 2",
        alt: "Cornell Young IV in character as Shaquille Johnson in a campus scene. Replace with an official still.",
      },
    ],
    meet: {
      src: "/images/meet.jpg",
      label: "Meet & greet photo",
      alt: "Cornell Young IV posing with a group of fans at a meet and greet. Replace with a photo from the last session.",
    },
  },

  // ─── VIDEOS (Cornell meeting fans) ───────────────────────────
  // Replace each `src` with your link. Accepts a YouTube link, a Vimeo link,
  // or a direct .mp4 / .webm file link. `poster` (optional) is the cover
  // image for direct files only. Leave `src` empty to show a placeholder.
  videos: {
    gallery: {
      src: "/vids/corn1.mp4", // ← link #1 (shown in "On set and on the road")
      poster: "",
      label: "Fan video 1",
      alt: "Short clip of Cornell Young IV greeting fans at a meet and greet. Replace with a clip from your last event.",
    },
    reviews: {
      src: "/vids/corn2.mp4", // ← link #2 (shown next to the fan reviews)
      poster: "",
      label: "Fan video 2",
      alt: "Clip of fans meeting Cornell Young IV and reacting. Replace with a fan moment from your last session.",
    },
    order: {
      src: "/vids/corn3.mp4", // ← link #3 (shown at the top of the order section)
      poster: "",
      label: "Fan video 3",
      alt: "Clip of Cornell Young IV talking with a fan, showing what an order feels like. Replace with your own clip.",
    },
  },

  about: {
    heading: "Football first. Then the stage.",
    paragraphs: [
      "Cornell Young IV was born on February 14, 2000, and grew up in Kirkwood, Missouri, one of seven children. At Kirkwood High School he played running back, wide receiver and cornerback on the team that won the 2016 Missouri Class 6 state title.",
      "He went on to play wide receiver in college, first at McKendree University in Illinois and later at Westminster College in Missouri, where he studied business marketing. A theatre class taken to break up the routine changed his plans. He has joked that he was a real-life Troy Bolton, running from football practice straight to rehearsal, with teammates turning up in the front row.",
      "After his playing days he committed to acting full time. Small TV roles in 2024 and 2025 led to the part that made him a name: Shaquille Johnson, a five-star football recruit and the son of Ron Johnson (Darryl M. Bell) in Netflix’s A Different World, which premiered on September 24, 2026.",
    ],
    note: "Born in 2000, Cornell is 26 and has a fraternal twin brother, David.",
  },

  facts: [
    { label: "Born", value: "February 14, 2000" },
    { label: "Hometown", value: "Kirkwood, Missouri" },
    { label: "Height", value: "6′3″ (191 cm)" },
    {
      label: "College football",
      value: "McKendree University, Westminster College",
    },
    { label: "Best known for", value: "Shaquille Johnson, A Different World" },
    { label: "Also works as", value: "Singer and rapper" },
    {
      label: "Instagram",
      value: "@cytheiv",
      href: "https://www.instagram.com/cytheiv/",
    },
  ],

  career: [
    {
      year: "2024",
      title: "Mind Your Business",
      role: "Jameel",
      note: "Guest role. His first screen credit.",
    },
    {
      year: "2025",
      title: "Beyond the Gates",
      role: "Guest appearance",
      note: "One episode.",
    },
    {
      year: "2025",
      title: "Forever (Netflix)",
      role: "Todd",
      note: "Two episodes, and his first step into Netflix.",
    },
    {
      year: "2026",
      title: "A Different World (Netflix)",
      role: "Shaquille Johnson",
      note: "Lead role. Premiered September 24, 2026, hit No. 1 in the US and was renewed for a second season.",
    },
    {
      year: "2026",
      title: "Doing Life (Netflix)",
      role: "Donovan",
      note: "Tyler Perry film.",
    },
  ],

  gallery: { heading: "On set and on the road" },

  // ⚠ SAMPLE TEXT. Replace with real feedback from your last meet & greet.
  // Only the first 4 are shown. Add `date` if you want it displayed.
  reviews: {
    heading: "What fans said about the last meet & greet",
    items: [
      {
        name: "Sarah J.",
        detail: "Attended the Los Angeles Meet & Greet",
        rating: 5,
        text: "Best investment I’ve made in years. The whole process was smooth—from booking to the actual meet-up. No crowds, no waiting in long lines. Just me and him talking and taking photos. He’s even more charming in person than on camera. If you get a chance to go, DO IT.",
      },
      {
        name: "Emily R.",
        detail: "Attended the New York Meet & Greet",
        rating: 5,
        text: "I’ve been following him since his early days, and this experience exceeded all my expectations. The team was super organized and professional. Cornell took the time to ask about my life and actually listened. It felt like meeting a friend, not just a celebrity. 10/10 experience.",
      },
      {
        name: "Ashley T.",
        detail: "Attended the Atlanta Meet & Greet",
        rating: 5,
        text: "Wow. Just wow. I saved up for this trip and it was worth every cent. The photo op was perfect—he gave me such a warm hug and smile. You can tell he truly loves his fans. Already looking forward to the next city stop!",
      },
    ],
  },

  book: {
    heading: "Order from Cornell",
    highlight: "from Cornell",
    body: "Personal videos, a live video call, or a meet & greet. Pick one, pay with your preferred method, and upload your receipt. The team checks it and emails you.",
    videoNote: "Videos are short and personal. The team may decline requests that are explicit, harmful or promote a business or product.",
    callNote: "The team emails you to confirm the exact time after your payment is checked.",
    meetNote: "The team emails you with the date and place after your payment is checked.",
    videoDelivery: "Your video arrives by email within 2 days of approval.",
    bookingDelivery: "The team will email you to arrange the details.",
    merchDelivery: "The team will email you when it ships.",
    lookupHeading: "Already ordered? Check your order",
  },

  faq: [
    {
      q: "How does ordering work?",
      a: "Pick an option, fill in the details, pay with the method you prefer and upload your receipt. You get a reference code right away.",
    },
    {
      q: "When do I get my video?",
      a: "By email within 2 days of the team approving your payment. Check spam if you do not see it.",
    },
    {
      q: "What is the custom video?",
      a: "Describe exactly what you want. It costs the same as any video. If the team needs to adjust the idea, they email you.",
    },
    {
      q: "What does the meet & greet include?",
      a: "Time with Cornell and a signed item. The team emails you the date and place once your payment is confirmed.",
    },
    {
      q: "How can I check my order?",
      a: "Use your reference code and email in “Check your order” above.",
    },
  ],

  footer: {
    note: "Site. Not affiliated with Netflix.",
    socials: [
      { label: "Instagram", href: "https://www.instagram.com/cytheiv/" },
    ],
  },
};
