import { hash } from "bcryptjs";
import { Prisma } from "../src/generated/prisma/client";
import { getPrismaClient } from "../src/lib/database/prisma";

type UserRole = "ADMIN" | "EMPLOYEE" | "SALESPERSON" | "CLIENT";

const prisma = getPrismaClient();
const demoPassword = "1234";
const fixedDate = new Date("2026-11-30T00:00:00.000Z");

const ids = {
  admin: "00000000-0000-4000-8000-000000000001",
  employee: "00000000-0000-4000-8000-000000000002",
  salesperson: "00000000-0000-4000-8000-000000000003",
  clientUser: "00000000-0000-4000-8000-000000000004",
  client: "10000000-0000-4000-8000-000000000001",
  unregisteredClient: "10000000-0000-4000-8000-000000000002",
  lead: "20000000-0000-4000-8000-000000000001",
  opportunity: "30000000-0000-4000-8000-000000000001",
  project: "40000000-0000-4000-8000-000000000001",
  projectAssignment: "41000000-0000-4000-8000-000000000001",
  workSessionNov30: "42000000-0000-4000-8000-000000000001",
  workSessionDec2: "42000000-0000-4000-8000-000000000002",
  workSessionDec3: "42000000-0000-4000-8000-000000000003",
  task: "50000000-0000-4000-8000-000000000001",
  todoAdmin: "60000000-0000-4000-8000-000000000001",
  todoEmployee: "60000000-0000-4000-8000-000000000002",
  todoSales: "60000000-0000-4000-8000-000000000003",
  todoClient: "60000000-0000-4000-8000-000000000004",
  followUp: "70000000-0000-4000-8000-000000000001",
} as const;

const userProfiles: Array<{
  id: string;
  name: string;
  email: string;
  username: string;
  businessEmail: string;
  role: UserRole;
  title: string;
  employmentType?: "FULL_TIME";
  invitedById?: string;
  canManageSite?: boolean;
  publicVisible?: boolean;
  skills?: string[];
  image?: string;
  publicIntroduction?: string;
  bio?: string;
}> = [
  {
    id: ids.admin,
    name: "Alex Morgan",
    email: "admin@visionary.test",
    username: "admin",
    businessEmail: "alex@visionary.test",
    role: "ADMIN",
    title: "Founder & CEO",
    canManageSite: true,
    publicVisible: false,
    image: "https://images.unsplash.com/photo-1769636929261-e913ed023c83?auto=format&fit=crop&w=1200&h=1500&q=85",
    publicIntroduction: "Alex connects the studio’s web, application, search, and marketing work to practical business goals.",
    bio: "Alex sets the direction for Visionary Network and helps shape digital projects from the first conversation through delivery. He focuses on clear priorities, useful technology, and steady collaboration so each piece of work supports a real business need.",
    skills: ["Digital strategy", "Web development", "Product planning", "Search visibility", "Digital growth"],
  },
  {
    id: ids.employee,
    name: "Sam Taylor",
    email: "employee@visionary.test",
    username: "employee",
    businessEmail: "sam@visionary.test",
    role: "EMPLOYEE",
    title: "Frontend Developer",
    employmentType: "FULL_TIME",
    invitedById: ids.admin,
    canManageSite: true,
    publicVisible: false,
    image: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=1200&h=1500&q=85",
    publicIntroduction: "Sam builds accessible, responsive interfaces and web applications with a focus on usability and performance.",
    bio: "Sam turns product requirements into clear, dependable digital experiences. Their work spans interface development, responsive layouts, and the details that make a website or application easier to use and maintain.",
    skills: ["Frontend engineering", "React", "Next.js", "TypeScript", "Accessibility", "Performance"],
  },
  {
    id: ids.salesperson,
    name: "Casey Jordan",
    email: "sales@visionary.test",
    username: "salesperson",
    businessEmail: "casey@visionary.test",
    role: "SALESPERSON",
    title: "Business Development",
    employmentType: "FULL_TIME",
    invitedById: ids.admin,
    publicVisible: false,
    image: "https://images.unsplash.com/photo-1652471943570-f3590a4e52ed?auto=format&fit=crop&w=1200&h=1500&q=85",
    publicIntroduction: "Casey helps businesses clarify priorities and turn them into well-scoped digital projects.",
    bio: "Casey works with clients to understand the challenge behind a request, identify the most useful next step, and bring the right people into the conversation. Their approach keeps discovery practical and project expectations clear.",
    skills: ["Client discovery", "Project scoping", "Client relationships", "Digital strategy", "Business development"],
  },
  {
    id: ids.clientUser,
    name: "Jordan Lee",
    email: "client@visionary.test",
    username: "client",
    businessEmail: "jordan@sampleclient.test",
    role: "CLIENT",
    title: "Client",
    invitedById: ids.admin,
  },
];

async function seedUsers(demoPasswordHash: string) {
  const users = new Map<string, { id: string }>();

  for (const profile of userProfiles) {
    const { id, name, email, username, businessEmail, role, title, ...extras } = profile;
    const user = await prisma.user.upsert({
      where: { email },
      update: {
        username,
        passwordHash: demoPasswordHash,
        role,
        status: "ACTIVE",
        invitationStatus: "ACCEPTED",
        invitationAcceptedAt: fixedDate,
        updatedAt: fixedDate,
      },
      create: {
        id,
        email,
        username,
        passwordHash: demoPasswordHash,
        role,
        status: "ACTIVE",
        invitationStatus: "ACCEPTED",
        invitationAcceptedAt: fixedDate,
        ...(extras.invitedById ? { invitedById: extras.invitedById } : {}),
      },
    });

    const profileFields = {
      name,
      businessEmail,
      title,
      image: extras.image ?? null,
      phone: null,
      location: null,
      bio: extras.bio ?? null,
      website: null,
      linkedinUrl: null,
      facebookUrl: null,
      githubUrl: null,
      portfolioUrl: null,
      skills: extras.skills ?? [],
      publicIntroduction: extras.publicIntroduction ?? null,
      publicVisible: extras.publicVisible ?? false,
      publicSortOrder: 0,
      updatedAt: fixedDate,
    };
    if (role === "ADMIN") {
      await prisma.employeeProfile.deleteMany({ where: { userId: user.id } });
      await prisma.salespersonProfile.deleteMany({ where: { userId: user.id } });
      await prisma.adminProfile.upsert({ where: { userId: user.id }, update: { ...profileFields, canManageSite: extras.canManageSite ?? true }, create: { userId: user.id, ...profileFields, canManageSite: extras.canManageSite ?? true, createdAt: fixedDate } });
    } else if (role === "EMPLOYEE") {
      await prisma.adminProfile.deleteMany({ where: { userId: user.id } });
      await prisma.salespersonProfile.deleteMany({ where: { userId: user.id } });
      await prisma.employeeProfile.upsert({ where: { userId: user.id }, update: { ...profileFields, employmentType: extras.employmentType, canManageSite: extras.canManageSite ?? false }, create: { userId: user.id, ...profileFields, employmentType: extras.employmentType, canManageSite: extras.canManageSite ?? false, createdAt: fixedDate } });
    } else if (role === "SALESPERSON") {
      await prisma.adminProfile.deleteMany({ where: { userId: user.id } });
      await prisma.employeeProfile.deleteMany({ where: { userId: user.id } });
      await prisma.salespersonProfile.upsert({ where: { userId: user.id }, update: { ...profileFields, employmentType: extras.employmentType, followUpChannel: "EMAIL" }, create: { userId: user.id, ...profileFields, employmentType: extras.employmentType, followUpChannel: "EMAIL", createdAt: fixedDate } });
    } else {
      await prisma.adminProfile.deleteMany({ where: { userId: user.id } });
      await prisma.employeeProfile.deleteMany({ where: { userId: user.id } });
      await prisma.salespersonProfile.deleteMany({ where: { userId: user.id } });
    }

    users.set(role, user);
  }

  return users;
}

async function main() {
  const demoPasswordHash = await hash(demoPassword, 12);
  const users = await seedUsers(demoPasswordHash);
  const admin = users.get("ADMIN")!;
  const employee = users.get("EMPLOYEE")!;
  const salesperson = users.get("SALESPERSON")!;
  const clientUser = users.get("CLIENT")!;

  // Keep linked demo records useful in the local seed while disabling the
  // placeholder logins and keeping their sample profiles off the public site.
  await prisma.user.updateMany({
    where: { id: { in: [admin.id, employee.id, salesperson.id, clientUser.id] } },
    data: { status: "DISABLED" },
  });

  await prisma.siteSettings.upsert({
    where: { id: "default" },
    update: {
      siteTitle: "Visionary Network",
      logoUrl: "/assets/logo.svg",
      faviconUrl: "/assets/favicon.svg",
      tagline: "Digital services that help ambitious businesses build, connect, and grow.",
      defaultSeoTitle: "Visionary Network | Digital Services",
      defaultSeoDescription: "Websites, applications, SEO, and digital marketing for growing businesses.",
      publicContact: { email: "hello@visionary.test", phone: "+1 555 010 2026" },
      socialLinks: { linkedin: "https://www.linkedin.com/", facebook: "https://www.facebook.com/" },
      updatedAt: fixedDate,
    },
    create: {
      id: "default",
      siteTitle: "Visionary Network",
      logoUrl: "/assets/logo.svg",
      faviconUrl: "/assets/favicon.svg",
      tagline: "Digital services that help ambitious businesses build, connect, and grow.",
      defaultSeoTitle: "Visionary Network | Digital Services",
      defaultSeoDescription: "Websites, applications, SEO, and digital marketing for growing businesses.",
      publicContact: { email: "hello@visionary.test", phone: "+1 555 010 2026" },
      socialLinks: { linkedin: "https://www.linkedin.com/", facebook: "https://www.facebook.com/" },
      updatedAt: fixedDate,
    },
  });

  const categoryData = [
    { contentType: "SERVICE", name: "Web Development", slug: "web-development" },
    { contentType: "PRODUCT", name: "Business Products", slug: "business-products" },
    { contentType: "TOOL", name: "Image Tools", slug: "image-tools" },
    { contentType: "BLOG", name: "Digital Strategy", slug: "digital-strategy" },
    { contentType: "CASE_STUDY", name: "Web Projects", slug: "web-projects" },
    { contentType: "SERVICE_AREA", name: "North America", slug: "north-america" },
  ] as const;
  const categoryIds = new Map<string, string>();

  for (const category of categoryData) {
    const record = await prisma.category.upsert({
      where: { contentType_slug: { contentType: category.contentType, slug: category.slug } },
      update: { name: category.name, isVisible: true, sortOrder: 1 },
      create: { ...category, isVisible: true, sortOrder: 1 },
    });
    categoryIds.set(category.contentType, record.id);
  }

  const service = await prisma.service.upsert({
    where: { slug: "business-website-development" },
    update: { title: "Business Website Development", updatedAt: fixedDate },
    create: {
      categoryId: categoryIds.get("SERVICE"),
      title: "Business Website Development",
      slug: "business-website-development",
      summary: "A clear, responsive website foundation for a growing business.",
      descriptionHtml: "<p>Plan, design, and build a useful business website.</p>",
      thumbnailUrl: "https://images.unsplash.com/photo-1460925895917-afdab827c52f",
      thumbnailAlt: "Website analytics on a laptop screen",
      packages: [
        { name: "Starter", price: 750, currency: "USD", deliveryDays: 14 },
        { name: "Growth", price: 1450, currency: "USD", deliveryDays: 28 },
        { name: "Scale", price: 2600, currency: "USD", deliveryDays: 42 },
      ] as Prisma.InputJsonValue,
      faqs: [{ question: "Can the project scope be adjusted?", answer: "Yes, after a short discovery discussion." }] as Prisma.InputJsonValue,
      requirements: ["Business details", "Brand assets", "Project goals"] as Prisma.InputJsonValue,
      tags: ["web design", "development"],
      metaTitle: "Business Website Development",
      metaDescription: "Responsive business website planning and development.",
      primaryKeyword: "business website development",
      status: "DRAFT",
      publishedAt: null,
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  await prisma.product.upsert({
    where: { slug: "growth-planning-kit" },
    update: { title: "Growth Planning Kit", updatedAt: fixedDate },
    create: {
      categoryId: categoryIds.get("PRODUCT"),
      serviceId: service.id,
      title: "Growth Planning Kit",
      slug: "growth-planning-kit",
      summary: "A practical digital planning resource for small teams.",
      descriptionHtml: "<p>Organize goals, actions, and review points in one place.</p>",
      thumbnailUrl: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40",
      thumbnailAlt: "Notebook and planning materials on a desk",
      price: new Prisma.Decimal("49.00"),
      currency: "USD",
      tags: ["planning", "business"],
      metaTitle: "Growth Planning Kit",
      metaDescription: "A digital planning kit for business growth.",
      primaryKeyword: "business growth planning kit",
      status: "DRAFT",
      publishedAt: null,
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  await prisma.tool.upsert({
    where: { slug: "image-compressor" },
    update: { title: "Image Compressor", updatedAt: fixedDate },
    create: {
      categoryId: categoryIds.get("TOOL"),
      title: "Image Compressor",
      slug: "image-compressor",
      summary: "Compress images in the separate Visionary Network tools app.",
      thumbnailUrl: "https://images.unsplash.com/photo-1545235617-9465d2a55698",
      thumbnailAlt: "Digital design preview",
      externalUrl: "https://tools.example.com/image-compressor",
      metaTitle: "Image Compressor Tool",
      metaDescription: "A browser-based image compression tool.",
      status: "DRAFT",
      publishedAt: null,
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  await prisma.blogPost.upsert({
    where: { slug: "a-clearer-website-brief" },
    update: { title: "A Clearer Website Brief", updatedAt: fixedDate },
    create: {
      categoryId: categoryIds.get("BLOG"),
      authorId: admin.id,
      title: "A Clearer Website Brief",
      slug: "a-clearer-website-brief",
      excerpt: "A few clear decisions can make a website project easier to plan.",
      thumbnailUrl: "https://images.unsplash.com/photo-1497366754035-f200968a6e72",
      thumbnailAlt: "A bright collaborative workspace",
      contentHtml: "<h2>Start with the outcome</h2><p>Describe what your audience needs to do and what success looks like.</p>",
      contentBlocks: [{ type: "paragraph", text: "A useful brief connects business goals to customer needs." }] as Prisma.InputJsonValue,
      tags: ["websites", "planning"],
      featured: true,
      metaTitle: "How to Write a Clear Website Brief",
      metaDescription: "Simple steps for preparing a useful website brief.",
      primaryKeyword: "website project brief",
      status: "DRAFT",
      publishedAt: null,
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  await prisma.caseStudy.upsert({
    where: { slug: "sample-retail-website-refresh" },
    update: { title: "Sample Retail Website Refresh", updatedAt: fixedDate },
    create: {
      categoryId: categoryIds.get("CASE_STUDY"),
      title: "Sample Retail Website Refresh",
      slug: "sample-retail-website-refresh",
      clientDisplayName: "Sample Retail Co.",
      clientApproved: false,
      challenge: "The sample storefront needed a clearer product discovery flow.",
      approach: "We mapped key journeys and simplified the page structure.",
      deliveredWork: "A responsive storefront concept with improved navigation.",
      approvedOutcome: "Demo content only; replace with an approved client result before publishing.",
      thumbnailUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8",
      thumbnailAlt: "A modern retail storefront",
      gallery: [{ url: "https://images.unsplash.com/photo-1441986300917-64674bd600d8", alt: "Retail storefront" }] as Prisma.InputJsonValue,
      tags: ["retail", "website"],
      metaTitle: "Sample Retail Website Refresh",
      metaDescription: "A non-public sample case study record.",
      status: "DRAFT",
      publishedAt: null,
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  const serviceArea = await prisma.serviceArea.upsert({
    where: { slug: "sample-new-york-area" },
    update: { name: "Sample New York Service Area", updatedAt: fixedDate },
    create: {
      categoryId: categoryIds.get("SERVICE_AREA"),
      name: "Sample New York Service Area",
      slug: "sample-new-york-area",
      country: "United States",
      region: "New York",
      city: "New York City",
      introduction: "Draft local service-area content for internal testing.",
      contentHtml: "<p>Replace this with verified local coverage information before publishing.</p>",
      thumbnailUrl: "https://images.unsplash.com/photo-1518391846015-55a9cc003b25",
      thumbnailAlt: "New York City skyline",
      metaTitle: "Sample New York Service Area",
      metaDescription: "Draft service-area page for testing only.",
      primaryKeyword: "digital services New York",
      status: "DRAFT",
      coverageVerified: false,
      serviceIds: [service.id],
      publishedAt: null,
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  const client = await prisma.clientProfile.upsert({
    where: { email: "client@visionary.test" },
    update: { userId: clientUser.id, fullName: "Jordan Lee", updatedAt: fixedDate },
    create: {
      id: ids.client,
      userId: clientUser.id,
      fullName: "Jordan Lee",
      email: "client@visionary.test",
      companyName: "Northstar Studio",
      phone: "+1 555 010 2040",
      location: "New York, United States",
      source: "Website",
      registrationStatus: "REGISTERED",
      whatsappNumber: "+15550102040",
      whatsappConsentAt: null,
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  await prisma.clientProfile.upsert({
    where: { email: "unregistered@sampleclient.test" },
    update: { fullName: "Morgan Reed", updatedAt: fixedDate },
    create: {
      id: ids.unregisteredClient,
      fullName: "Morgan Reed",
      email: "unregistered@sampleclient.test",
      companyName: "Harborline Goods",
      phone: "+1 555 010 2077",
      location: "Boston, United States",
      source: "Referral",
      registrationStatus: "UNREGISTERED",
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  const lead = await prisma.lead.upsert({
    where: { id: ids.lead },
    update: { status: "QUALIFIED", updatedAt: fixedDate },
    create: {
      id: ids.lead,
      ownerId: salesperson.id,
      requestedServiceId: service.id,
      contactName: "Morgan Reed",
      companyName: "Harborline Goods",
      email: "unregistered@sampleclient.test",
      phone: "+1 555 010 2077",
      location: "Boston, United States",
      source: "Website enquiry",
      inquiryBrief: "Looking for a clearer ecommerce website and a product content plan.",
      notesHtml: "<p>Demo lead record for the sales pipeline.</p>",
      status: "QUALIFIED",
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  const opportunity = await prisma.opportunity.upsert({
    where: { id: ids.opportunity },
    update: { stage: "PROPOSAL_SENT", updatedAt: fixedDate },
    create: {
      id: ids.opportunity,
      leadId: lead.id,
      serviceId: service.id,
      createdById: salesperson.id,
      ownerId: salesperson.id,
      contactNameSnapshot: "Morgan Reed",
      companySnapshot: "Harborline Goods",
      contactEmailSnapshot: "unregistered@sampleclient.test",
      contactPhoneSnapshot: "+1 555 010 2077",
      serviceTypeSnapshot: service.title,
      estimatedValue: new Prisma.Decimal("2800.00"),
      currency: "USD",
      stage: "PROPOSAL_SENT",
      notesHtml: "<p>Demo opportunity with a proposed website scope.</p>",
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  const project = await prisma.project.upsert({
    where: { id: ids.project },
    update: { status: "IN_PROGRESS", teamMemberIds: ["00000000-0000-4000-8000-000000000002"], updatedAt: fixedDate },
    create: {
      id: ids.project,
      clientId: client.id,
      serviceId: service.id,
      createdById: admin.id,
      name: "Northstar Website Refresh",
      serviceTypeSnapshot: service.title,
      status: "IN_PROGRESS",
      budgetType: "FIXED_PRICE",
      budgetAmount: new Prisma.Decimal("4200.00"),
      currency: "USD",
      startDate: new Date("2026-11-15T00:00:00.000Z"),
      completionDate: new Date("2027-01-15T00:00:00.000Z"),
      gitRepoUrl: "https://github.com/example/northstar-website",
      briefHtml: "<p>Demo project brief. Replace with the approved client scope.</p>",
      teamMemberIds: [employee.id],
      taskCounter: 1,
      assets: [
        { label: "Brand assets", url: "https://example.com/demo-brand-assets" },
        { label: "Project brief", url: "https://example.com/demo-project-brief" },
      ] as Prisma.InputJsonValue,
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  const projectAssignment = await prisma.projectAssignment.upsert({
    where: { id: ids.projectAssignment },
    update: { projectId: project.id, userId: employee.id, assignedById: admin.id, assignedAt: new Date("2026-11-15T00:00:00.000Z"), endedAt: null, endedById: null, removalReason: null },
    create: { id: ids.projectAssignment, projectId: project.id, userId: employee.id, assignedById: admin.id, assignedAt: new Date("2026-11-15T00:00:00.000Z") },
  });

  const workSessions = [
    { id: ids.workSessionNov30, startedAt: new Date("2026-11-30T04:39:00.000Z"), endedAt: new Date("2026-11-30T07:30:00.000Z"), durationSeconds: 10_260, note: "Homepage structure and responsive layout work." },
    { id: ids.workSessionDec2, startedAt: new Date("2026-12-02T03:30:00.000Z"), endedAt: new Date("2026-12-02T09:00:00.000Z"), durationSeconds: 19_800, note: "Homepage component implementation and review." },
    { id: ids.workSessionDec3, startedAt: new Date("2026-12-03T04:30:00.000Z"), endedAt: new Date("2026-12-03T07:00:00.000Z"), durationSeconds: 9_000, note: "Responsive navigation implementation." },
  ];
  for (const session of workSessions) {
    await prisma.workSession.upsert({
      where: { id: session.id },
      update: { projectId: project.id, userId: employee.id, assignmentId: projectAssignment.id, source: "TRACKED", ...session },
      create: { projectId: project.id, userId: employee.id, assignmentId: projectAssignment.id, source: "TRACKED", ...session },
    });
  }

  const task = await prisma.task.upsert({
    where: { id: ids.task },
    update: { status: "IN_PROGRESS", priority: "HIGH", labels: ["Enhancement"], projectTaskNumber: 1, updatedAt: fixedDate },
    create: {
      id: ids.task,
      projectId: project.id,
      projectTaskNumber: 1,
      createdById: admin.id,
      assigneeUserId: employee.id,
      title: "Prepare the homepage layout",
      descriptionHtml: "<p>Build the responsive layout and review the mobile navigation.</p>",
      priority: "HIGH",
      status: "IN_PROGRESS",
      labels: ["Enhancement"],
      createdAt: fixedDate,
      updatedAt: fixedDate,
    },
  });

  await prisma.project.updateMany({ where: { id: project.id, taskCounter: { lt: 1 } }, data: { taskCounter: 1 } });

  await prisma.taskAssignment.upsert({
    where: { taskId_userId: { taskId: task.id, userId: employee.id } },
    update: {},
    create: { taskId: task.id, userId: employee.id },
  });

  const todos = [
    { id: ids.todoAdmin, ownerId: admin.id, title: "Review the weekly project overview" },
    { id: ids.todoEmployee, ownerId: employee.id, title: "Check responsive layout states" },
    { id: ids.todoSales, ownerId: salesperson.id, title: "Follow up on the draft proposal" },
    { id: ids.todoClient, ownerId: clientUser.id, title: "Gather feedback for the next review" },
  ];
  for (const todo of todos) {
    await prisma.todo.upsert({
      where: { id: todo.id },
      update: { title: todo.title, updatedAt: fixedDate },
      create: { ...todo, priority: "NORMAL", status: "OPEN", createdAt: fixedDate, updatedAt: fixedDate },
    });
  }

  const followUpDates = [2, 5, 8, 12, 16];
  for (const [index, dayOffset] of followUpDates.entries()) {
    const dueAt = new Date();
    dueAt.setDate(dueAt.getDate() + dayOffset);
    dueAt.setHours(10, 0, 0, 0);
    const id = `70000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`;

    await prisma.followUp.upsert({
      where: { id },
      update: { dueAt, updatedAt: fixedDate },
      create: {
        id,
        ownerId: salesperson.id,
        createdById: salesperson.id,
        opportunityId: opportunity.id,
        leadId: lead.id,
        contactName: "Morgan Reed",
        contactEmail: "unregistered@sampleclient.test",
        contactPhone: "+1 555 010 2077",
        title: `Proposal follow-up ${index + 1}`,
        dueAt,
        channel: "EMAIL",
        status: "SCHEDULED",
        deliveryEligible: false,
        createdAt: fixedDate,
        updatedAt: fixedDate,
      },
    });
  }

  console.info("Demo seed complete: linked records and sample project work sessions populated.");
  console.info("Placeholder demo accounts are disabled; use active team member accounts for sign-in.");
  console.info(`Prepared local content categories and service area: ${serviceArea.name}.`);
}

main()
  .catch((error: unknown) => {
    console.error("Demo seed failed.", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


