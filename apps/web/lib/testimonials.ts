export interface Testimonial {
  id: string;
  url: string;
  author: {
    name: string;
    handle: string;
    avatar: string;
    company: string;
    badge: string;
    verified?: boolean;
  };
  content: string;
}

// The featured post spans two cells, so 11 posts fill three desktop rows.
export const testimonialCollapsedCount = 11;

// In reading order. Company marks reflect X affiliations or roles in public bios.
export const testimonials: Testimonial[] = [
  {
    id: "2032217721484537956",
    url: "https://x.com/shadcn/status/2032217721484537956",
    author: {
      name: "shadcn",
      handle: "@shadcn",
      verified: true,
      avatar: "/img/testimonials/shadcn.webp",
      company: "Vercel",
      badge: "/img/testimonials/vercel.webp",
    },
    content: "Amazing Matt.",
  },
  {
    id: "2119120201400877414",
    url: "https://x.com/mannupaaji/status/2119120201400877414",
    author: {
      name: "Manu Arora",
      handle: "@mannupaaji",
      verified: true,
      avatar: "/img/testimonials/mannupaaji.webp",
      company: "Aceternity",
      badge: "/img/testimonials/aceternity.webp",
    },
    content: "beautiful!",
  },
  {
    id: "2119101702255137238",
    url: "https://x.com/tcosta/status/2119101702255137238",
    author: {
      name: "T. Costa",
      handle: "@tcosta",
      verified: true,
      avatar: "/img/testimonials/tcosta.webp",
      company: "Wealthsimple",
      badge: "/img/testimonials/wealthsimple.webp",
    },
    content: "Sick!",
  },
  {
    id: "2008431659713007666",
    url: "https://x.com/FrancescoCiull4/status/2008431659713007666",
    author: {
      name: "Francesco Ciulla",
      handle: "@FrancescoCiull4",
      verified: true,
      avatar: "/img/testimonials/FrancescoCiull4.webp",
      company: "Docker Captain",
      badge: "/img/testimonials/dockercaptain.webp",
    },
    content: "amazing",
  },
  {
    id: "2056717453816729751",
    url: "https://x.com/jordienr/status/2056717453816729751",
    author: {
      name: "jordi",
      handle: "@jordienr",
      verified: true,
      avatar: "/img/testimonials/jordienr.webp",
      company: "Supabase",
      badge: "/img/testimonials/supabase.webp",
    },
    content: "bklit saved my marriage",
  },
  {
    id: "2069051257428320379",
    url: "https://x.com/mattgperry/status/2069051257428320379",
    author: {
      name: "Matt Perry",
      handle: "@mattgperry",
      verified: true,
      avatar: "/img/testimonials/mattgperry.webp",
      company: "Motion",
      badge: "/img/testimonials/motion.webp",
    },
    content: "Using it on my internal site analytics tool!",
  },
  {
    id: "2054963612469657838",
    url: "https://x.com/designerdada/status/2054963612469657838",
    author: {
      name: "Akash Bhadange",
      handle: "@designerdada",
      verified: true,
      avatar: "/img/testimonials/designerdada.webp",
      company: "AutoSend",
      badge: "/img/testimonials/autosend.webp",
    },
    content: "this is soo good 👌",
  },
  {
    id: "2025682783222247907",
    url: "https://x.com/CarlLindesvard/status/2025682783222247907",
    author: {
      name: "Carl Lindesvärd",
      handle: "@CarlLindesvard",
      verified: true,
      avatar: "/img/testimonials/CarlLindesvard.webp",
      company: "OpenPanel",
      badge: "/img/testimonials/openpanel.webp",
    },
    content: "should i just pay you to implement all your charts in op?",
  },
  {
    id: "2116653090573009242",
    url: "https://x.com/orcdev/status/2116653090573009242",
    author: {
      name: "OrcDev",
      handle: "@orcdev",
      verified: true,
      avatar: "/img/testimonials/orcdev.webp",
      company: "Neon",
      badge: "/img/testimonials/neon.webp",
    },
    content:
      "oh I love it!\nBklit one of my favorite chart libs, @uixmat killed it",
  },
  {
    id: "2056717181338149036",
    url: "https://x.com/ausrobdev/status/2056717181338149036",
    author: {
      name: "Rob Austin",
      handle: "@ausrobdev",
      verified: true,
      avatar: "/img/testimonials/ausrobdev.webp",
      company: "Shadcnblocks",
      badge: "/img/testimonials/shadcnblocks.webp",
    },
    content: "Makes me want to replace Recharts and Tremor charts with Bklit",
  },
  {
    id: "2057059340113387607",
    url: "https://x.com/shabanhr/status/2057059340113387607",
    author: {
      name: "Shaban",
      handle: "@shabanhr",
      verified: true,
      avatar: "/img/testimonials/shabanhr.webp",
      company: "Efferd",
      badge: "/img/testimonials/efferd.webp",
    },
    content:
      "Congrats on the launch, Matt!\nIt looks incredibly clean. Glad we finally have a solid chart builder, but that video export feature is elite. 🔥",
  },
  {
    id: "2059617006983491834",
    url: "https://x.com/catalinmpit/status/2059617006983491834",
    author: {
      name: "Catalin",
      handle: "@catalinmpit",
      verified: true,
      avatar: "/img/testimonials/catalinmpit.webp",
      company: "Documenso",
      badge: "/img/testimonials/documenso.webp",
    },
    content:
      "If you're looking for an open-source UI & charts library, check out bklit-ui.\nBklit UI is a collection of charts and utility components that you can customize and extend.\nMatt @uixmat is doing fantastic work!",
  },
  {
    id: "2013554134624940348",
    url: "https://x.com/SaidAitmbarek/status/2013554134624940348",
    author: {
      name: "Saïd Aitmbarek",
      handle: "@SaidAitmbarek",
      verified: true,
      avatar: "/img/testimonials/SaidAitmbarek.webp",
      company: "Microlaunch",
      badge: "/img/testimonials/microlaunch.webp",
    },
    content:
      "brilliant work & slick design\nfinally better alternatives to rechart\nintegrating @bklitai in my next app (marketing analytics)",
  },
  {
    id: "2056814419057717752",
    url: "https://x.com/barryroodt/status/2056814419057717752",
    author: {
      name: "Barry Roodt",
      handle: "@barryroodt",
      verified: false,
      avatar: "/img/testimonials/barryroodt.webp",
      company: "Supabase",
      badge: "/img/testimonials/supabase.webp",
    },
    content: "you’re absolutely killing it!",
  },
  {
    id: "2056700468051484698",
    url: "https://x.com/alibey_10/status/2056700468051484698",
    author: {
      name: "Ali Bey",
      handle: "@alibey_10",
      verified: true,
      avatar: "/img/testimonials/alibey_10.webp",
      company: "Shoogle",
      badge: "/img/testimonials/shoogle.webp",
    },
    content: "huge 🔥",
  },
];
