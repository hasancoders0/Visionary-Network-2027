import { config } from "dotenv";
import { getPrismaClient } from "../src/lib/database/prisma";

config({ path: ".env.local" });
config({ path: ".env" });

const prisma = getPrismaClient();

const demoProfiles = [
  {
    model: "adminProfile" as const,
    name: "Alex Morgan",
    title: "Founder & CEO",
    image: "https://images.unsplash.com/photo-1769636929261-e913ed023c83?auto=format&fit=crop&w=1200&h=1500&q=85",
    introduction: "Alex connects the studio’s web, application, search, and marketing work to practical business goals.",
    bio: "Alex sets the direction for Visionary Network and helps shape digital projects from the first conversation through delivery. He focuses on clear priorities, useful technology, and steady collaboration so each piece of work supports a real business need.",
    skills: ["Digital strategy", "Web development", "Product planning", "Search visibility", "Digital growth"],
  },
  {
    model: "employeeProfile" as const,
    name: "Sam Taylor",
    title: "Frontend Developer",
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1200&h=1500&q=85",
    introduction: "Sam builds accessible, responsive interfaces and web applications with a focus on usability and performance.",
    bio: "Sam turns product requirements into clear, dependable digital experiences. Their work spans interface development, responsive layouts, and the details that make a website or application easier to use and maintain.",
    skills: ["Frontend engineering", "React", "Next.js", "TypeScript", "Accessibility", "Performance"],
  },
  {
    model: "salespersonProfile" as const,
    name: "Casey Jordan",
    title: "Business Development",
    image: "https://images.unsplash.com/photo-1652471943570-f3590a4e52ed?auto=format&fit=crop&w=1200&h=1500&q=85",
    introduction: "Casey helps businesses clarify priorities and turn them into well-scoped digital projects.",
    bio: "Casey works with clients to understand the challenge behind a request, identify the most useful next step, and bring the right people into the conversation. Their approach keeps discovery practical and project expectations clear.",
    skills: ["Client discovery", "Project scoping", "Client relationships", "Digital strategy", "Business development"],
  },
];

async function findProfile(profile: (typeof demoProfiles)[number]) {
  const args = { where: { name: profile.name }, select: { userId: true } } as const;
  switch (profile.model) {
    case "adminProfile": return prisma.adminProfile.findFirst(args);
    case "employeeProfile": return prisma.employeeProfile.findFirst(args);
    case "salespersonProfile": return prisma.salespersonProfile.findFirst(args);
  }
}

async function main() {
  const records = await Promise.all(demoProfiles.map(findProfile));
  if (records.some((record) => !record)) throw new Error("A demo profile was not found. No profiles were updated.");
  for (const [index, profile] of demoProfiles.entries()) {
    const record = records[index];
    if (!record) throw new Error("Missing demo profile.");
    const args = {
      where: { userId: record.userId },
      data: {
        title: profile.title,
        image: profile.image,
        publicIntroduction: profile.introduction,
        bio: profile.bio,
        skills: profile.skills,
      },
    };
    switch (profile.model) {
      case "adminProfile": await prisma.adminProfile.update(args); break;
      case "employeeProfile": await prisma.employeeProfile.update(args); break;
      case "salespersonProfile": await prisma.salespersonProfile.update(args); break;
    }
    console.log(`Updated demo profile: ${profile.name}`);
  }
}

main().finally(async () => prisma.$disconnect());
