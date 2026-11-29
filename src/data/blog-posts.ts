export type BlogPost = {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  readingTime: string;
  theme: "blue" | "green" | "amber";
  introduction: string;
  sections: { heading: string; paragraphs: string[] }[];
};

export const blogPosts: BlogPost[] = [
  {
    slug: "plan-a-website-that-can-grow",
    category: "Web strategy",
    title: "Plan a website that can grow with your business",
    excerpt: "A useful website starts with clear goals, a simple structure, and room for the next stage.",
    readingTime: "5 min read",
    theme: "blue",
    introduction: "A website is easier to improve when its structure reflects how your business actually works. A little planning before design begins can save time and make future updates simpler.",
    sections: [
      { heading: "Start with the job the website should do", paragraphs: ["Write down the actions visitors should be able to take: understand a service, compare options, ask a question, or begin a project. These actions help shape the pages and calls to action.", "Keep the first version focused. A small set of clear pages is easier to launch and learn from than a large site full of unfinished sections."] },
      { heading: "Build a structure that is easy to change", paragraphs: ["Separate the main navigation from supporting content. Give each page one clear purpose, and use shared components for repeated elements such as cards, forms, and calls to action.", "If products, articles, or services will change often, plan to manage that content separately from the page layout."] },
      { heading: "Treat launch as the beginning", paragraphs: ["Before launch, check the site on phones, confirm that forms are understandable, and make sure the important pages are easy to find. After launch, use real visitor questions and business needs to choose the next improvement."] },
    ],
  },
  {
    slug: "local-seo-foundations",
    category: "SEO",
    title: "A practical starting point for local SEO",
    excerpt: "Make it easier for nearby customers to understand what you do and where you work.",
    readingTime: "4 min read",
    theme: "green",
    introduction: "Local search works best when the information about a business is accurate and consistent. Begin with the basics before investing time in more advanced tactics.",
    sections: [
      { heading: "Make your service and location clear", paragraphs: ["Use plain language to explain the services you provide and the areas you serve. A dedicated page for an important service area should answer real customer questions rather than repeat the same text with a place name changed.", "Keep your business name, address, phone number, opening hours, and service details current wherever customers find them."] },
      { heading: "Give useful answers on your website", paragraphs: ["Create service pages that describe who a service is for, what the work includes, and how someone can get started. Add clear contact details and make sure the page works well on a mobile device.", "Reviews can help people make decisions. Ask customers for honest feedback and respond in a professional way."] },
      { heading: "Review progress regularly", paragraphs: ["Check that key business information remains accurate and look for the questions customers ask most often. Use those questions to improve the pages and support the next steps in your SEO work."] },
    ],
  },
  {
    slug: "turn-a-project-brief-into-a-clear-workflow",
    category: "Project workflow",
    title: "Turn a project brief into a clear client workflow",
    excerpt: "A shared plan helps clients and delivery teams stay aligned from request to launch.",
    readingTime: "6 min read",
    theme: "amber",
    introduction: "A project brief is the start of a conversation. Turning it into a shared workflow gives everyone a clearer view of decisions, responsibilities, and progress.",
    sections: [
      { heading: "Capture the essentials first", paragraphs: ["Ask about the business goal, audience, current tools, constraints, and what a successful result would look like. Let clients share links or files that help explain the work.", "If an answer is uncertain, record it as an open question instead of treating it as a settled requirement."] },
      { heading: "Break the work into visible milestones", paragraphs: ["Group related work into stages such as discovery, design, implementation, review, and launch. Give each milestone an owner and a clear review point.", "A simple task board helps the team see what is waiting, what is in progress, and what needs client input."] },
      { heading: "Keep communication connected to the work", paragraphs: ["Store decisions and feedback near the relevant project or task. Share concise progress updates and make the next action clear for both the team and the client.", "A consistent workflow reduces repeated questions and makes it easier to identify risks early."] },
    ],
  },
];
