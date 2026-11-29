# Visionary Network Project Notes

## Working-copy workflow

This workspace is a duplicate of the user's main project. Make source-code and necessary project-manifest changes here for the user to review and copy into the main project. Do not install packages or treat this duplicate as the runtime target. When a code change needs a new dependency or a main-project command, give the user the exact instruction to run in the main project. Do not run the app or tests here unless the user asks.

## What we do

Visionary Network is a digital service agency and project/work-progress platform for international clients. Its five core public services are:

- Custom Web Application
- Website Development
- SEO
- Local SEO
- Digital Marketing

Ecommerce and content platform work can be delivered through the relevant website, application, or marketing engagement. Ongoing planning, delivery, and improvement support the client workflow.

All public-facing website and dashboard copy should be in English.

## Platform showcase

The transparent logos in `public/platforms` represent platforms and tools the team uses to deliver client work. They are shown on the public homepage grouped by use: websites and applications, ecommerce and content, SEO/marketing/analytics, data/infrastructure, and design/creative. Do not present these as partner endorsements.

The public landing page should make the brand and service highlights easy to understand, show portfolio-style examples without presenting illustrative concepts as real client case studies, and guide visitors to the project requirement form.

## Public pages and navigation

- Keep the main header focused on Services, Case Studies, Products, and Insights. Sign in and Start a project remain separate account and primary actions.
- Put Tools and secondary pages in the footer, grouped under Explore, Company, Connect, and Policies. Do not show links until their routes are available.
- Planned pages: About, Team, Case Studies, Service Areas, Contact, FAQ, Privacy Policy, Terms and Conditions, Payment Policy, and Cookie Policy when tracking cookies are used.
- Team profiles, case studies, and Local SEO service-area content should be managed from the database/CMS. Publish only approved, factual client results and locations actually served.
- Current public route scaffolds use honest empty states for team, case studies, and service areas. Database/CMS models and live data wiring are still pending; do not insert invented people, locations, or client outcomes.
- Homepage and general public page layout/copy stay hard-coded. The Admin Manage menu links directly to separate Services, Products, Tools, Blogs, Case Studies, Service Areas, Team Profiles, Categories, and Site Settings pages; there is no extra Site Management overview page. Each content type can have its own form/integration. Site Settings is planned to store the site title, tagline, default SEO metadata, and public contact/social links in the database.
- Privacy, Terms, and Payment pages are review drafts. Confirm the legal entity, jurisdictions, and real data/payment workflows before publication. Add Cookie Policy and consent controls only if non-essential analytics or advertising cookies are introduced.

## Homepage design direction

- Keep the experience simple, attractive, responsive, and easy to scan.
- Use the existing blue/teal palette, clear typography, and modest corner radii.
- Keep the main service and platform sections calm so the content stays easy to understand.
- Use GSAP ScrollTrigger selectively in the project examples and workflow sections to reveal a few items in sequence as visitors scroll. Avoid animating every section, scroll-jacking, and unnecessary pinned sections.
- Respect `prefers-reduced-motion`; content must remain visible when JavaScript or animation is unavailable.
