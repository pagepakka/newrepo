import type { BlocksContent, TemplateDefinition, TemplateKey } from "@/types/blocks";

const baseTheme = {
  primaryColor: "#16a34a",
  backgroundColor: "#ffffff",
  textColor: "#111827",
  fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
};

function makeContent(
  templateKey: TemplateKey,
  overrides: Partial<BlocksContent["sections"]> & { theme?: Partial<BlocksContent["theme"]> }
): BlocksContent {
  const { theme, ...sectionOverrides } = overrides;
  return {
    version: 1,
    templateKey,
    theme: { ...baseTheme, ...(theme || {}) },
    sections: {
      hero: {
        badge: "Join Free Telegram Channel",
        headline: "Your headline here",
        subheadline: "Explain the value clearly in one or two lines.",
        imageUrl: "",
        buttonText: "Join Telegram",
        buttonUrl: "https://t.me/yourchannel",
        note: "Free to join • Instant access",
      },
      benefits: {
        title: "What you get",
        items: [
          { title: "Benefit 1", text: "Short benefit description." },
          { title: "Benefit 2", text: "Short benefit description." },
          { title: "Benefit 3", text: "Short benefit description." },
        ],
      },
      about: {
        title: "Why join?",
        text: "Write a short paragraph about your channel/community and why people should trust it.",
      },
      cta: {
        title: "Ready to get started?",
        text: "Join now and don't miss the next update.",
        buttonText: "Join Telegram Now",
        buttonUrl: "https://t.me/yourchannel",
      },
      faq: {
        title: "Frequently asked questions",
        items: [
          { q: "Is this free?", a: "Yes, joining is free." },
          { q: "How do I join?", a: "Click the Telegram button and request to join." },
          { q: "Will I get updates?", a: "Yes, you will get updates in the Telegram channel." },
        ],
      },
      footer: {
        text: "© 2026 PagePakka. All rights reserved.",
      },
      ...sectionOverrides,
    },
  };
}

export const TEMPLATES: TemplateDefinition[] = [
  {
    key: "telegram-community",
    name: "Telegram Community",
    category: "Community",
    description: "Simple page for a Telegram channel or community.",
    emoji: "📢",
    content: makeContent("telegram-community", {
      hero: {
        badge: "Free Telegram Community",
        headline: "Join Our Telegram Community",
        subheadline: "Get daily updates, tips, and exclusive content directly on Telegram.",
        imageUrl: "",
        buttonText: "Join Telegram Channel",
        buttonUrl: "https://t.me/yourchannel",
        note: "Free to join • No spam",
      },
      benefits: {
        title: "Why join this channel?",
        items: [
          { title: "Daily Updates", text: "Get useful updates every day." },
          { title: "Real Community", text: "Be part of people with the same goal." },
          { title: "Free Access", text: "Join for free and start learning." },
        ],
      },
    }),
  },
  {
    key: "trading-channel",
    name: "Stock / Trading Channel",
    category: "Trading",
    description: "For stock market, trading, or investment Telegram channels.",
    emoji: "📈",
    content: makeContent("trading-channel", {
      theme: { primaryColor: "#0f766e" },
      hero: {
        badge: "Live Market Updates",
        headline: "Get Smart Trading Updates on Telegram",
        subheadline: "Join our Telegram channel for market insights, levels, and daily updates.",
        imageUrl: "",
        buttonText: "Join Trading Channel",
        buttonUrl: "https://t.me/yourchannel",
        note: "Educational updates • Join free",
      },
      benefits: {
        title: "What you'll get",
        items: [
          { title: "Market Levels", text: "Important levels and market view." },
          { title: "Daily Updates", text: "Regular updates so you stay prepared." },
          { title: "Simple Explanations", text: "Easy-to-understand insights." },
        ],
      },
      about: {
        title: "Built for serious learners",
        text: "This channel is for people who want clear market updates and disciplined learning. Always do your own research before taking any trade.",
      },
      faq: {
        title: "FAQ",
        items: [
          { q: "Is this free?", a: "Yes, joining the channel is free." },
          { q: "Is this financial advice?", a: "No. Content is for educational purposes only. Do your own research." },
          { q: "How do I join?", a: "Click the Join button and request access on Telegram." },
        ],
      },
    }),
  },
  {
    key: "course-coaching",
    name: "Course / Coaching",
    category: "Education",
    description: "For courses, coaching, webinars, or mentorship offers.",
    emoji: "🎓",
    content: makeContent("course-coaching", {
      theme: { primaryColor: "#2563eb" },
      hero: {
        badge: "Free Training / Community",
        headline: "Learn Skills That Actually Help You Grow",
        subheadline: "Join our Telegram community for lessons, tips, and course updates.",
        imageUrl: "",
        buttonText: "Join Free Community",
        buttonUrl: "https://t.me/yourchannel",
        note: "Free access • Limited spots",
      },
      benefits: {
        title: "What you'll learn",
        items: [
          { title: "Practical Lessons", text: "Simple lessons you can apply." },
          { title: "Live Updates", text: "Get course and session updates on Telegram." },
          { title: "Community Support", text: "Learn with others on the same path." },
        ],
      },
      about: {
        title: "About the mentor",
        text: "Write a short intro about yourself, your experience, and who this is for.",
      },
    }),
  },
  {
    key: "webinar-event",
    name: "Webinar / Event",
    category: "Event",
    description: "For webinars, workshops, or live event registrations.",
    emoji: "🗓️",
    content: makeContent("webinar-event", {
      theme: { primaryColor: "#7c3aed" },
      hero: {
        badge: "Free Live Webinar",
        headline: "Join the Free Live Webinar",
        subheadline: "Register and get webinar details, reminders, and joining link on Telegram.",
        imageUrl: "",
        buttonText: "Save My Seat",
        buttonUrl: "https://t.me/yourchannel",
        note: "Limited seats • Join now",
      },
      benefits: {
        title: "What you'll get in this session",
        items: [
          { title: "Live Training", text: "Learn directly in the live session." },
          { title: "Practical Tips", text: "Actionable tips you can use immediately." },
          { title: "Updates on Telegram", text: "Get reminders and joining details." },
        ],
      },
      cta: {
        title: "Don't miss the session",
        text: "Join the Telegram channel to get the webinar link and reminders.",
        buttonText: "Get Webinar Access",
        buttonUrl: "https://t.me/yourchannel",
      },
    }),
  },
  {
    key: "lead-magnet",
    name: "Lead Magnet / Free Guide",
    category: "Lead Gen",
    description: "For free guides, ebooks, checklists, or offers.",
    emoji: "🎁",
    content: makeContent("lead-magnet", {
      theme: { primaryColor: "#ea580c" },
      hero: {
        badge: "Free Guide",
        headline: "Get Your Free Guide on Telegram",
        subheadline: "Join our Telegram channel to access the free guide and future updates.",
        imageUrl: "",
        buttonText: "Get Free Access",
        buttonUrl: "https://t.me/yourchannel",
        note: "Instant access after joining",
      },
      benefits: {
        title: "Inside you'll get",
        items: [
          { title: "Free Resource", text: "A useful guide/checklist/resource." },
          { title: "Quick Tips", text: "Simple tips you can apply today." },
          { title: "Bonus Updates", text: "Extra updates shared on Telegram." },
        ],
      },
      cta: {
        title: "Claim your free access",
        text: "Tap the button and join Telegram to get the resource.",
        buttonText: "Claim Free Access",
        buttonUrl: "https://t.me/yourchannel",
      },
    }),
  },
];

export function getTemplateByKey(key: string): TemplateDefinition | undefined {
  return TEMPLATES.find((t) => t.key === key);
}

export function listTemplates(): TemplateDefinition[] {
  return TEMPLATES;
}
