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
    { label: "Meet & greet", href: "#meet" },
    { label: "FAQ", href: "#faq" },
  ],

  hero: {
    role: "Actor",
    lines: ["Cornell", "Young", "IV"],
    intro:
      "From Kirkwood, Missouri to Hillman College. Former college wide receiver, now Shaquille Johnson in Netflix’s A Different World.",
    cta: "Request a meet & greet",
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
      {
        src: "/images/gallery-3.jpg",
        label: "Gallery 3",
        alt: "Cornell Young IV greeting fans at a meet and greet. Replace with a photo from your last event.",
      },
    ],
    meet: {
      src: "/images/meet.jpg",
      label: "Meet & greet photo",
      alt: "Cornell Young IV posing with a group of fans at a meet and greet. Replace with a photo from the last session.",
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

  meet: {
    heading: "Interested in the next meet & greet?",
    highlight: "next meet & greet",
    body: "Tell Cornell’s team a little about yourself and what you have in mind. They will reply by email with dates, location and how to reserve a place.",
    types: [
      "Fan meet & greet",
      "Private or group session",
      "Event or brand appearance",
    ],
    button: "Send request",
    sent: "Your request has been sent to the team.",
  },

  faq: [
    {
      q: "How do I take part in the next meet & greet?",
      a: "Send a request with the form above. The team replies with dates, location and booking steps.",
    },
    {
      q: "How long will I wait for a reply?",
      a: "within three business days.",
    },
    // {
    //   q: "Can I bring friends or family?",
    //   a: "Replace with your group policy. Mention the group size in your request so the team can plan.",
    // },
    // {
    //   q: "Is there a cost to attend?",
    //   a: "Replace with pricing or say that details are included in the team’s reply.",
    // },
    {
      q: "Can Cornell appear at my event?",
      a: "Choose “Event or brand appearance” in the form and include the date, city and audience.",
    },
  ],

  footer: {
    note: "Site. Not affiliated with Netflix.",
    socials: [
      { label: "Instagram", href: "https://www.instagram.com/cytheiv/" },
    ],
  },
};
