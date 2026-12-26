import { BarChart3, Code2, Globe2, MapPin, Megaphone, Search, type LucideIcon } from "lucide-react";

export type PublicService = {
  icon: LucideIcon;
  number: string;
  title: string;
  description: string;
  details: string[];
  tone: "blue" | "green" | "amber" | "violet" | "sky";
};

export const publicServices: PublicService[] = [
  {
    icon: Code2,
    number: "01",
    title: "Custom web applications",
    description: "Purpose-built software for the workflows that make your business unique.",
    details: ["Product discovery and planning", "Responsive user interfaces", "Secure application workflows"],
    tone: "blue",
  },
  {
    icon: Globe2,
    number: "02",
    title: "Website design & development",
    description: "Fast, accessible websites that explain your offer and guide visitors to a clear next step.",
    details: ["Brand-led page design", "Mobile-first development", "Content and conversion structure"],
    tone: "green",
  },
  {
    icon: Search,
    number: "03",
    title: "Search engine optimization",
    description: "A practical search foundation that helps relevant audiences discover your business.",
    details: ["Technical and on-page review", "Search intent and content planning", "Measurement and ongoing improvements"],
    tone: "amber",
  },
  {
    icon: MapPin,
    number: "04",
    title: "Local SEO",
    description: "Help nearby customers understand your services, locations, and how to reach you.",
    details: ["Local presence review", "Location and service page planning", "Business information consistency"],
    tone: "violet",
  },
  {
    icon: BarChart3,
    number: "05",
    title: "Digital marketing",
    description: "Thoughtful campaigns and useful content built around your goals and audience.",
    details: ["Campaign planning", "Landing page and content support", "Performance review and next steps"],
    tone: "sky",
  },
  {
    icon: Megaphone,
    number: "06",
    title: "Social Media Marketing",
    description: "Build a consistent presence and connect with your audience across social channels.",
    details: ["Social channel planning", "Campaign and content support", "Performance review and next steps"],
    tone: "blue",
  },
];
