# Content management

Manage service, product, tool, blog, case study, team profile, service-area, and category content through separate admin routes. Each content type can have a dedicated form and save/publish integration while reusing shared controls such as `RichContentEditor`.

The Blog and Service editors are the first form experiences. The blog editor supports visual rich text, a filtered HTML source view, inline images, two-column blocks, thumbnail alt text, SEO fields, tags, slug preview, and a local article preview. The service editor supports service details, three pricing packages, a thumbnail and gallery, FAQs, client requirements, SEO fields, tags, and a public-page preview. Database persistence and actual file uploads are not connected yet.

When upload handling is implemented, blog media belongs under `public/uploads/blogs/{slug}/`, and service media under `public/uploads/services/{slug}/`, with final paths saved in their related database records. Keep other uploaded media in entity-specific folders rather than mixing them with shared brand assets.
