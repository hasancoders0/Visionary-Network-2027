import { getPrismaClient } from "@/lib/database/prisma";

export type PublicTeamProfile = {
  id: string;
  slug: string;
  name: string;
  title: string;
  image: string | null;
  introduction: string;
  bio: string;
  skills: string[];
};

function profileSlug(name: string) {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function getPublicTeamProfiles(): Promise<PublicTeamProfile[]> {
  const prisma = getPrismaClient();
  const where = { publicVisible: true, user: { status: "ACTIVE" as const } };
  const select = { userId: true, name: true, image: true, title: true, publicIntroduction: true, bio: true, skills: true } as const;
  const [admins, employees, salespeople] = await Promise.all([
    prisma.adminProfile.findMany({ where, orderBy: [{ publicSortOrder: "asc" }, { name: "asc" }], select }),
    prisma.employeeProfile.findMany({ where, orderBy: [{ publicSortOrder: "asc" }, { name: "asc" }], select }),
    prisma.salespersonProfile.findMany({ where, orderBy: [{ publicSortOrder: "asc" }, { name: "asc" }], select }),
  ]);

  return [...admins, ...employees, ...salespeople]
    .filter((profile): profile is typeof profile & { name: string; title: string } => Boolean(profile.name?.trim() && profile.title?.trim()))
    .map((profile) => ({
      id: profile.userId,
      slug: profileSlug(profile.name),
      name: profile.name,
      title: profile.title,
      image: profile.image,
      introduction: profile.publicIntroduction?.trim() || profile.bio?.trim() || "",
      bio: profile.bio?.trim() || profile.publicIntroduction?.trim() || "",
      skills: profile.skills,
    }));
}
