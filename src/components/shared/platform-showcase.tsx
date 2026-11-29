import Image from "next/image";
import { SectionHeading } from "@/components/shared/public-page";

const platformGroups = [
  {
    title: "Websites & applications",
    description: "For websites, web apps, and custom digital products.",
    platforms: [
      ["Angular", "Angular.png"],
      ["Astro", "Astro.png"],
      ["Django", "Django.png"],
      ["Express.js", "Express js.png"],
      ["FastAPI", "FastAPI.png"],
      ["Laravel", "laravel.png"],
      ["NestJS", "NestJS.png"],
      ["Next.js", "nextjs.png"],
      ["Node.js", "nodejs.png"],
      ["React", "reactjs.png"],
      ["Remix", "Remix.png"],
      ["Ruby on Rails", "Ruby on Rails..png"],
      ["SvelteKit", "Svelte & SvelteKit.png"],
      ["Vue.js", "Vue.png"],
    ],
  },
  {
    title: "Ecommerce & content",
    description: "For online stores and content platforms.",
    platforms: [
      ["Magento", "Magento.png"],
      ["Shopify", "shopify.png"],
      ["Webflow", "Webflow.png"],
      ["WooCommerce", "WooCommerce.png"],
      ["WordPress", "wordpress.png"],
    ],
  },
  {
    title: "SEO, marketing & analytics",
    description: "For search visibility, campaigns, and measurement.",
    platforms: [
      ["Ahrefs", "Ahrefs.png"],
      ["Brevo", "brevo email marketing .png"],
      ["Google Ads", "Google Ads.png"],
      ["Google Tag Manager", "Google Analytics.png"],
      ["Google Search Console", "Google Search Console.png"],
      ["HubSpot", "HubSpot Email.png"],
      ["Klaviyo", "Klaviyo.png"],
      ["LinkedIn Campaign Manager", "LinkedIn Campaign Manager.png"],
      ["Mailchimp", "Mailchimp.png"],
      ["Meta Ads Manager", "Meta Ads Manager.png"],
      ["Screaming Frog", "Screaming Frog.png"],
      ["Semrush", "Semrush.png"],
      ["Surfer SEO", "Surfer SEO.png"],
      ["TikTok Ads Manager", "TikTok Ads Manager.png"],
    ],
  },
  {
    title: "Data & infrastructure",
    description: "For the data and services behind digital products.",
    platforms: [
      ["Firebase", "Firebase.png"],
      ["MongoDB", "mongodb.png"],
      ["MySQL", "MySQL.png"],
      ["Redis", "Redis.png"],
      ["Supabase", "Supabase.png"],
    ],
  },
  {
    title: "Design & creative",
    description: "For designing and preparing digital content.",
    platforms: [
      ["Canva", "Canva.png"],
      ["Figma", "Figma.png"],
    ],
  },
] as const;

export function PlatformShowcase() {
  return (
    <section className="border-y border-border bg-[#F8FAFC] px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="Our toolkit"
            title="The platforms behind the work."
            description="We choose tools to fit the website, application, search, and marketing goals of each project."
          />
          <p className="shrink-0 text-sm font-semibold text-slate-500">40 platforms and tools</p>
        </div>

        <div className="mt-7 divide-y divide-border border-y border-border">
          {platformGroups.map((group) => (
            <div key={group.title} className="grid gap-4 py-5 md:grid-cols-[13rem_1fr] md:items-start md:gap-8 md:py-6">
              <div>
                <h3 className="font-heading text-sm font-bold text-slate-900">{group.title}</h3>
                <p className="mt-1 text-xs leading-5 text-foreground-muted">{group.description}</p>
              </div>

              <ul className="grid grid-cols-2 gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {group.platforms.map(([name, file]) => (
                  <li key={file} className="group flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 text-center transition-transform duration-300 hover:-translate-y-0.5">
                    <Image
                      src={`/platforms/${encodeURIComponent(file)}`}
                      alt=""
                      aria-hidden="true"
                      width={170}
                      height={51}
                      className="h-7 w-auto max-w-[132px] object-contain transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="max-w-full truncate text-[10px] leading-4 text-slate-500">{name}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
