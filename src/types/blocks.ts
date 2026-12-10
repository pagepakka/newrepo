export type PageMode = "HTML" | "BLOCKS";

export type TemplateKey =
  | "telegram-community"
  | "trading-channel"
  | "course-coaching"
  | "webinar-event"
  | "lead-magnet";

export type BlocksTheme = {
  primaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
};

export type HeroSection = {
  badge: string;
  headline: string;
  subheadline: string;
  imageUrl: string;
  buttonText: string;
  buttonUrl: string;
  note: string;
};

export type BenefitItem = { title: string; text: string };
export type FaqItem = { q: string; a: string };

export type BlocksContent = {
  version: 1;
  templateKey: TemplateKey;
  theme: BlocksTheme;
  sections: {
    hero: HeroSection;
    benefits: { title: string; items: BenefitItem[] };
    about: { title: string; text: string };
    cta: { title: string; text: string; buttonText: string; buttonUrl: string };
    faq: { title: string; items: FaqItem[] };
    footer: { text: string };
  };
};

export type TemplateDefinition = {
  key: TemplateKey;
  name: string;
  category: string;
  description: string;
  emoji: string;
  content: BlocksContent;
};
