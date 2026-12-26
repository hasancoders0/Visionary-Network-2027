# Visionary Network

## Project Requirements and Working Guide

এই README-তে প্রজেক্টের মূল উদ্দেশ্য, সেবা, ওয়েবসাইট, চারটি role-ভিত্তিক dashboard, নিরাপত্তা, প্রযুক্তি, roadmap এবং পরে দেওয়া সিদ্ধান্ত এক জায়গায় রাখা হয়েছে। এটি requirements document, সম্পন্ন কাজের তালিকা নয়। কোনো feature বাস্তবে তৈরি হয়েছে বলে ধরে নেওয়ার আগে কোডে যাচাই করতে হবে।

## 1. প্রজেক্টের পরিচয়

Visionary Network একটি digital service agency এবং agency management/work-progress platform। একই প্রজেক্টে থাকবে:

1. বিদেশি ও আন্তর্জাতিক client-দের জন্য English-only public website।
2. চারটি role-ভিত্তিক internal dashboard: Admin, Employee, Salesperson এবং Client।
3. Agency-র project request, sales, project delivery, client communication, billing এবং team operations পরিচালনার workflow।

প্রধান লক্ষ্য হলো সম্ভাব্য client যেন অল্প কথায় বুঝতে পারেন কী সেবা পাওয়া যায়, কাজ শুরু করার উপায় কী, এবং পরে নিজের project-এর অগ্রগতি কোথায় দেখবেন। টিমের জন্য লক্ষ্য হলো দায়িত্ব, কাজ, সময় এবং client updates এক জায়গায় রাখা।

## 2. মূল সেবা

Requirements-এ উল্লেখ করা পাঁচটি মূল public service:

1. **Custom Web Application** - ব্যবসার নিজস্ব workflow বা customer need অনুযায়ী web application তৈরি।
2. **Website Development** - ব্যবসার পরিচিতি, service, content এবং conversion-এর জন্য website তৈরি ও উন্নত করা।
3. **SEO** - search engine-এ website ও content খুঁজে পাওয়ার উপযোগী করা।
4. **Local SEO** - নির্দিষ্ট শহর, এলাকা বা service area-র কাছাকাছি customer-দের কাছে business discoverable করা।
5. **Digital Marketing** - campaign, content, advertising এবং measurement দিয়ে audience-এ পৌঁছানো ও business growth-এ সহায়তা করা।

Ecommerce, CMS, content, advertising, email marketing, analytics এবং automation-সংক্রান্ত কাজ উপরের service-গুলোর অংশ হিসেবে project অনুযায়ী নেওয়া যাবে। এগুলোকে আপাতত আলাদা core service হিসেবে প্রচার করা হবে না।

## 3. ভাষা, ব্র্যান্ড ও visual direction

- Public website, sign-in page, dashboard, navigation, buttons, helper text এবং system messages সব English-এ হবে।
- এই README একটি internal project guide; internal ব্যাখ্যার জন্য এতে বাংলা ও প্রচলিত English technical term ব্যবহার করা হয়েছে।
- Public site হবে সহজ, সরল, আকর্ষণীয়, responsive এবং দ্রুত বোঝা যায় এমন। অপ্রয়োজনীয় card, decoration, text বা animation দিয়ে page ভরানো যাবে না।
- Existing blue/teal palette, Plus Jakarta Sans heading/UI font এবং Inter body/data font ব্যবহার করতে হবে।
- Card ও button-এর corner radius সংযত রাখতে হবে; অতিরিক্ত গোলাকার box ব্যবহার করা যাবে না।
- Logo-র transparent light/dark version ব্যবহার করতে হবে; logo-র পেছনে জোর করে সাদা background বসানো যাবে না।
- ছবি ও icon-এ সঠিক alt text দিতে হবে; decorative image screen reader থেকে বাদ থাকবে।
- Scroll animation শুধু নির্বাচিত section-এ ব্যবহার হবে। পুরো website-এ animation, scroll-jacking বা অপ্রয়োজনীয় pinned section থাকবে না। Reduced-motion preference থাকলে animation বন্ধ থাকবে এবং content দৃশ্যমান থাকবে।

## 4. Public website

### 4.1 Page structure

প্রধান public route ও page:

- `/` - Home: brand introduction, service highlights, work examples/portfolio direction, platform/tool logos এবং project-start CTA।
- `/services` - পাঁচটি service-এর বিস্তারিত বিবরণ ও package information।
- `/products` - কোম্পানির নিজস্ব digital product, theme বা SaaS product showcase।
- `/tools` - visitor/client-দের জন্য free বা utility tool; সম্ভাব্য উদাহরণ SEO Checker ও Cost Estimator।
- `/blogs` - Technology, SEO এবং Digital Marketing বিষয়ে article; CMS থেকে পরিচালনা করা যাবে।
- `/project-request` - project requirement, budget ও supporting file জমা দেওয়ার form route।
- `/about` - agency পরিচিতি, কাজের পদ্ধতি ও client-দের সঙ্গে collaboration-এর সংক্ষিপ্ত বিবরণ।
- `/team` - public-এ দেখানোর জন্য অনুমোদিত team member card ও profile; প্রকাশের অনুমতি Team Management থেকে নিয়ন্ত্রিত হবে।
- `/case-studies` - বাস্তব project-এর challenge, approach, delivered work ও অনুমোদিত outcome; content database/CMS থেকে আসবে। অনুমতি ছাড়া client name, logo বা confidential তথ্য প্রকাশ করা যাবে না। বাস্তব case study তৈরি না হওয়া পর্যন্ত illustrative concept-কে client result হিসেবে দেখানো যাবে না।
- `/service-areas` - Local SEO-র জন্য বাস্তবে service দেওয়া location-এর overview; location-specific content database/CMS থেকে আসবে। বাস্তব service coverage নিশ্চিত না করে location page প্রকাশ করা যাবে না।
- `/contact` - সাধারণ প্রশ্ন ও যোগাযোগের জন্য; project-specific inquiry `/project-request`-এ যাবে।
- `/faq` - service, project process, timeline, communication, maintenance ও payment-সংক্রান্ত সাধারণ প্রশ্ন।
- `/privacy-policy` - visitor ও client data সংগ্রহ, ব্যবহার, সংরক্ষণ এবং অধিকার সম্পর্কে policy।
- `/terms-and-conditions` - website ও service ব্যবহারের শর্ত।
- `/payment-policy` - invoice, deposit, milestone, due date, cancellation ও refund policy।
- `/cookie-policy` - analytics/advertising cookie ব্যবহার হলে cookie সম্পর্কে তথ্য ও preference controls।
- `/login` - চারটি role-এর demo login; demo username/password page-এ স্পষ্টভাবে দেখাতে হবে এবং live credential কখনো public copy-তে রাখা যাবে না।

Header navigation ইচ্ছাকৃতভাবে সংক্ষিপ্ত থাকবে: **Services, Case Studies, Products, Insights**। Sign in এবং Start a project থাকবে আলাদা account/primary action হিসেবে। Tools, About, Team, Service Areas, Contact, FAQ এবং policy page-এর link footer-এ থাকবে; route তৈরি হওয়ার আগে কোনো broken link দেখানো যাবে না। Footer-এ link-গুলো Explore, Company, Connect ও Policies group-এ সাজানো যাবে। Mobile navigation হবে accessible off-canvas drawer; open/close, scroll, overlay এবং CTA একে অপরের ওপর পড়বে না।

বর্তমান duplicate-এ About, Team, Case Studies, Service Areas, Contact, FAQ, Privacy Policy, Terms এবং Payment Policy-এর public page scaffold যোগ হয়েছে। Team, Case Studies ও Service Areas এখন honest empty state দেখায়; CMS/database schema ও live connection তৈরি না হওয়া পর্যন্ত sample people, locations বা client results যোগ করা যাবে না। Policy page-গুলো review draft; business entity, jurisdiction এবং বাস্তব payment/data handling অনুযায়ী final review ছাড়া এগুলোকে approved legal policy বলা যাবে না। Analytics/advertising cookie যোগ হলে Cookie Policy ও consent controls যোগ করতে হবে।

### 4.2 Homepage content order

Homepage-এর visitor flow:

1. **Hero:** Visionary Network কী করে, কার জন্য করে এবং পরের action কী - এক headline ও ছোট paragraph-এ স্পষ্ট করা। Primary CTA হবে project request; secondary CTA service page-এ যাবে।
2. **Services:** Custom Web Application, Website Development, SEO, Local SEO ও Digital Marketing আলাদা করে সংক্ষেপে বোঝানো।
3. **Work examples:** website, web application এবং search/marketing কাজের উদাহরণ দেখানো। প্রকৃত client case study না থাকলে এগুলোকে illustrative concept বলতে হবে; বাস্তব client result বা testimonial বলে উপস্থাপন করা যাবে না।
4. **Platforms and tools:** `public/platforms`-এর ৪০টি transparent logo কাজের ধরন অনুযায়ী দেখানো। এগুলো team যে tool ব্যবহার করে তা বোঝাবে; partnership বা endorsement দাবি করবে না।
5. **How we work:** Understand, Plan, Build & Improve-এর মতো সহজ ধাপে workflow বোঝানো। নির্বাচিত ধাপ scroll করলে একে একে আসতে পারে।
6. **Insights:** সাম্প্রতিক blog-এর অল্প কয়েকটি preview।
7. **Closing CTA:** visitor-কে project request শুরু করতে বলা।

Homepage এবং service/product pages থেকে `/project-request`-এ CTA থাকবে; service/product CTA নির্বাচিত item-টি query parameter দিয়ে form-এ prefill করবে।

### 4.3 Static ও uploaded media

- Shared/default website image, brand asset ও reusable static illustration এক common public asset area-তে থাকবে।
- Approved platform/technology logos বর্তমানে `public/platforms`-এ আছে। এগুলো static brand/tool assets; product, project, service বা blog upload-এর বিকল্প নয়।
- CMS থেকে upload হওয়া image আলাদা entity/folder structure-এ রাখতে হবে, যেমন product, project, service ও blog অনুযায়ী। Upload-এর metadata database-এ থাকবে; file access role ও record access অনুযায়ী নিয়ন্ত্রিত হবে।
- Blog thumbnail ও inline image-এর storage location হবে `public/uploads/blogs/{slug}/`; editor upload workflow চালু হলে slug অনুযায়ী path তৈরি হবে। শুধু browser preview দেখানোকে actual upload ধরা যাবে না।
- User interface থেকে upload করা file-কে repository-র static asset ধরে hard-code করা যাবে না।

## 5. User roles ও access boundary

সিস্টেমে চারটি আলাদা role থাকবে। Role-based access server/API level-এ enforce করতে হবে; শুধু sidebar item লুকিয়ে security নিশ্চিত হয়েছে ধরে নেওয়া যাবে না।

### 5.1 Admin

- পুরো agency workspace ও system settings পরিচালনা।
- Public project request review; প্রয়োজন হলে request-কে Lead বা Project-এ convert করা।
- Project, employee/team assignment, task, client, invoice, CMS content এবং agency KPI পরিচালনা।
- সকল employee/salesperson time ও attendance audit করার access।
- Employee, Client, service/package, product, tool, blog content, team settings এবং reports পরিচালনা।

### 5.2 Employee

Designation হতে পারে Developer, Designer, SEO specialist, Marketer ইত্যাদি; designation role-কে replace করবে না।

- Assigned project ও task-গুলো দেখা/আপডেট করা।
- GitHub issue/task sync workflow-এ assigned scope-এর মধ্যে কাজ করা।
- Private Todo, Calendar, Chat, Email, profile এবং নিজের time/attendance দেখা।
- Assigned project-সংক্রান্ত client ও work diary তথ্য দেখা।

### 5.3 Salesperson

Salesperson একজন in-house business developer; commission-based role নয়।

- নিজের Lead ও Opportunity pipeline পরিচালনা, follow-up Todo ও Calendar ব্যবহার।
- নিজের client list এবং referred/converted project read-only scope-এ দেখা।
- Calendar, Chat, Email এবং নিজের daily/monthly work-hours দেখা।
- Lead Generation, Outreach ও Follow-up sales work category হিসেবে time tracking করা।

### 5.4 Client

- শুধু নিজের account, own projects, project progress, milestones, project tasks, personal Todo, work diary এবং invoices দেখা।
- নিজের invoice payment/status দেখা; অন্য client বা internal-only information access না পাওয়া।
- নিজের project-এ task তৈরি করতে, task-এর status বদলাতে এবং project updates দেখতে পারবে। নতুন task project team-এর employee-দের মধ্যেই assign হবে।
- Client-কে assignee করে task তৈরি করার অধিকার শুধু Admin-এর; যেমন access বা project information চাওয়ার জন্য। Employee/Salesperson client-এর নামে task তৈরি বা assign করতে পারবে না।
- Project chat/calendar-এ নিজস্ব project-এর scope-এ অংশ নেওয়া।
- Project onboarding-এ profile, company details, brand assets, domain/hosting access এবং project brief জমা দেওয়া।
- Milestone preview/file review করে Approve Milestone অথবা note-সহ Request Revision দেওয়া।

### 5.5 Dashboard navigation ও profile controls

Latest user direction অনুযায়ী:

- Dashboard থেকে “Back to public website” CTA দেখানো হবে না।
- Avatar dropdown-এ per-user Profile, Messages, Taskboard, My Follow-ups, Ask team এবং Logout থাকবে। My Follow-ups sidebar item নয়; কেবল avatar menu থেকে খোলা যাবে। Site Settings avatar dropdown-এ নয়; অনুমোদিত Manage sidebar-এ থাকবে। Client role-এর Taskboard shortcut Tasks-এ যাবে, এবং role-allowed routes-ই খোলা যাবে।
- “Switch mode” action button দেখানো হবে না। SRS-এ Admin dual-role/employee mode-এর কথা আছে; UI-তে mode switch না দেখানোর latest direction-ই আপাতত অনুসরণ করতে হবে। underlying dual-role behaviour প্রয়োজন কি না তা final করার আগে নিশ্চিত করতে হবে।
- Support tickets page ও navigation item আপাতত বাদ; user এই feature প্রয়োজন নেই বলেছেন। নিচের SRS-based module list-এ পুরনো support ticket requirement থাকলেও এই সিদ্ধান্ত সেটিকে supersede করে।
- Dashboard role navigation-এ কেবল সেই role-এর অনুমোদিত page দেখাতে হবে।

প্রস্তাবিত sidebar grouping:

- **Admin:** Dashboard, Project Requests, Projects, Tasks, Personal Todo; Apps-এর মধ্যে Calendar, Chat, Email, Follow-ups; Leads, Opportunities, Clients, Invoices, Time & Attendance; আলাদা Services, Products, Tools, Blogs, Case Studies, Service Areas ও Categories pages; Team operations এবং Site Settings। My Follow-ups avatar menu-তে।
- **Employee:** Dashboard, My Projects, Assigned Tasks, My Todo; Apps-এর মধ্যে Calendar, Chat, Email, Follow-ups; Time & Attendance; My Profile। Admin চাইলে invite-এর সময় Employee-কে আলাদা public-site content management access দিতে পারবেন। My Follow-ups avatar menu-তে।
- **Salesperson:** Dashboard, Leads, Opportunities, Clients, Projects (read-only), Todo; Apps-এর মধ্যে Calendar, Chat, Email, Follow-ups; Time & Attendance; My Profile। My Follow-ups avatar menu-তে।
- **Client:** Dashboard, My Projects, Tasks, My Todo, Invoices, Work Diary; Project Chat ও Calendar; My Profile। Team-wide Follow-ups ও Email-এ access নেই; ব্যক্তিগত My Follow-ups শুধু avatar menu থেকে খুলবে।

Support Tickets এই proposed navigation-এ নেই। User পরে প্রয়োজন বললে আলাদা change হিসেবে scope-এ ফিরবে।

### 5.6 Dashboard responsive behaviour ও navigation tools

- Desktop-এ collapsible sidebar এবং multi-column content layout।
- Tablet/mobile-এ slide-over drawer; দ্রুত access-এর জন্য bottom navigation-এ Dashboard, Tasks, Chat, Todo এবং Profile রাখা SRS-এর লক্ষ্য। Actual role অনুযায়ী অনুপস্থিত page লুকাতে হবে।
- বড় table mobile-এ card view অথবা horizontal scroll-এ ব্যবহারযোগ্য হবে। Kanban touch drag-and-drop সমর্থন করবে; তা সম্ভব না হলে quick status-change control থাকবে।
- Admin, Employee ও Salesperson-এর জন্য `Ctrl + K` / `Cmd + K` command palette দিয়ে page, project বা client খোঁজার প্রস্তাব আছে।
- SRS-এ Light / Dark / System theme-এর requirement আছে। এটি role/mode switch button থেকে আলাদা; final UI-তে রাখার আগে সিদ্ধান্ত দরকার।

## 6. Main workflows ও modules

### 6.1 Project request

- Public service/product page-এর CTA দিয়ে common `/project-request` form-এ আসবে; selected type, item name ও slug prefill হবে।
- Form-এ contact details, selected service/product, brief, optional budget/timeline, preferred follow-up method (Email default / WhatsApp), WhatsApp number when needed, এবং contact consent থাকবে। Payment নয়, enquiry জমা হবে।
- Current preview record-গুলো একই browser-এর local storage-এ রাখা হয় এবং Admin-এর Project Requests page-এ review/status update ও email/WhatsApp contact links দেখা যায়। এটি cross-device/live intake নয়; database, authenticated submission, email notifications এবং retention controls পরে যুক্ত করতে হবে।
- Planned statuses: New, Reviewing, Contacted, Qualified, Closed. পরে Admin request-কে Lead বা Project-এ convert করতে পারবেন।

### 6.2 Project delivery

- Project-এ service type, budget type, status, team member, milestone, connected GitHub repository ও logged time থাকবে।
- Project list service category/status filter করতে পারবে।
- Client কেবল নিজের project ও অনুমোদিত milestone preview দেখতে পারবেন।
- Client approval/revision request note-সহ সংরক্ষণ করতে হবে।

### 6.3 Tasks, GitHub ও private Todo

- Task Kanban status: `To Do`, `In Progress`, `Code Review`, `Done`; পাশাপাশি list view থাকবে।
- Task-এ project, creator, assignee, assignee type, status, due date ও status history যুক্ত থাকবে। GitHub Issues API/Webhooks দিয়ে প্রয়োজনীয় two-way sync করা হবে।
- Client কেবল তার নিজের project-এ task তৈরি করতে এবং status বদলাতে পারবে। Client-created task project-এ যুক্ত employee/team-এর কাছে assign হবে; project-এর বাইরের employee assign করা যাবে না।
- Client-কে assignee করে task তৈরি/assign করতে পারবে শুধু Admin। Employee বা Salesperson client-এর নামে task তৈরি করতে পারবে না। Admin-এর তৈরি client task-এ access, credentials নয় এমন required materials, বা information request-এর মতো client action থাকবে।
- Employee নিজের assigned task update করতে পারবে। Admin সব project task manage করতে পারবে। API এবং database query-তে creator/project/assignee role check বাধ্যতামূলক।
- User-এর personal Todo private থাকবে; title, priority, completion ও reminder support করবে।

### 6.4 Leads ও opportunities

- Lead collection এবং salesperson-owned opportunity pipeline থাকবে।
- Pipeline stage: `Discovery` -> `Proposal Sent` -> `Negotiation` -> `Closed Won` / `Closed Lost`।
- `Closed Won` হলে Client record তৈরির workflow থাকবে।
- Lead, Opportunity, follow-up date, estimated value এবং owner সংরক্ষণ করতে হবে।

### 6.5 Client, invoice ও billing

- Client directory-তে contact details এবং project history থাকবে।
- Invoice milestone বা approved hourly timesheet থেকে তৈরি হতে পারবে।
- Invoice PDF export এবং status: `Draft`, `Unpaid`, `Paid`, `Overdue`।
- Client শুধু নিজের invoice ও payment status দেখতে পারবেন।

### 6.6 Time, attendance ও work diary

- Employee ও Salesperson-এর timer, daily work hours, monthly working days এবং monthly total hours।
- Client work diary-তে তার project-এর অনুমোদিত time/activity record দেখবেন।
- Original SRS-এ Chrome Extension Manifest V3 প্রতি প্রায় ১০ মিনিটে random work screenshot capture, compressed upload এবং activity score উল্লেখ আছে।
- Idle alert, manual time addition request এবং Admin approval workflow-ও SRS-এ আছে।
- Screenshot retention, visibility, consent/notice, access, deletion policy এবং activity score কীভাবে গণনা হবে - এগুলো SRS-এ পূর্ণভাবে নির্ধারিত নয়; implementation-এর আগে সিদ্ধান্ত দরকার।

### 6.7 Calendar, chat, email ও notifications

- Calendar-এ project deadline, client meeting এবং sales follow-up থাকবে।
- Chat-এ project group conversation, direct messages, typing indicator, unread count এবং file sharing থাকবে।
- In-app email hub-এ proposal template ও client email log থাকবে।
- Calendar, Chat ও Email-এর আলাদা dashboard pages থাকবে।
- Apps group-এর `/apps/follow-ups` page-এ Client ছাড়া Admin, Employee ও Salesperson আসন্ন scheduled reminders দেখতে পারবেন। `/my-follow-ups` প্রত্যেক role-এর avatar menu থেকে খোলে এবং কেবল নিজের reminder দেখবে; sidebar item থাকবে না।
- Follow-up record-এ owner, related project/lead/opportunity, due date/time, notification channel (Email/WhatsApp), consent, status, এবং delivery result থাকবে। Client-রা team-wide follow-up list দেখতে পারবেন না।
- Email/WhatsApp reminder delivery এবং scheduled jobs/cron database ও messaging integration-এর পরে যুক্ত হবে। Current pages শুধু preview; তারা schedule বা message তৈরি/পাঠায় না।
- Notifications: project request, task assignment, invoice update এবং (পরে বাদ দেওয়া না হলে) ticket reply। Latest scope-এ ticket notification বাদ।
- Real-time update chat, notifications, active timer status এবং Kanban/GitHub issue update-এ প্রযোজ্য।

### 6.8 CMS, products, tools ও blogs

- Homepage ও সাধারণ public page-এর layout/content code-এ থাকবে; এগুলো edit করার CMS menu থাকবে না। Admin Services, Products, Tools, Blogs, Case Studies, Service Areas এবং Categories পরিচালনা করবেন।
- Admin Manage menu-তে প্রতিটি CMS content type-এর আলাদা route থাকবে। Service, Product, Tool, Blog, Case Study, Service Area, Category ও Site Settings-এর form/integration আলাদা হবে; save/publish workflow type অনুযায়ী তৈরি হবে। Team Profiles route-টি form নয়—এটি সব workspace member, admin-সহ, দেখাবে এবং public website visibility নিয়ন্ত্রণ করবে। আলাদা overview/landing page থাকবে না।
- Database-backed `SiteSettings`-এ site title, tagline, default SEO title/description এবং public contact/social links নিয়ন্ত্রণ করা যাবে।
- Shared category management প্রথমে Blogs, Services ও Products-এর জন্য থাকবে। Category-তে name, URL-safe slug, description, content type, visibility এবং display order থাকবে; slug/content-type combination unique হবে।
- Blog, Service ও Product editor থেকে category assign করা যাবে। Draft, published এবং archived content-এর public visibility আলাদা থাকবে।
- Blog editor-এ reusable visual rich-text control, safe HTML source mode, inline image, two-column content block, thumbnail alt text, SEO slug/title/description/keyword, tags এবং search preview থাকবে। Rich editor component অন্যান্য content form-এও reuse করতে হবে।
- Case Studies-এ client-approved project story, challenge, approach, delivered work, approved outcome, media এবং publish status রাখতে হবে। অনুমোদন record না থাকলে client identifying detail প্রকাশ করা যাবে না।
- Public Team page-এর profile employee account থেকে আসবে: Admin Team Management থেকে invite পাঠাবেন; member account তৈরি করে নিজের public profile তথ্য ও ছবি যোগ/আপডেট করবে; Admin Team Profiles তালিকা থেকে public visibility allow বা revoke করবেন। Admin-সহ সব workspace member তালিকায় থাকবে, তবে public toggle আলাদা থাকবে। শুধুমাত্র অনুমোদিত ও visible member-রাই `/team`-এ দেখাবেন। এখানে profile creation form থাকবে না। Service-area content CMS/database থেকে আসবে এবং শুধু বাস্তবে নিশ্চিত করা coverage-এর জন্য publish হবে।
- Team Management-এর আলাদা invitation page-এ Full Name, Personal Email, Business Email, `Employee`/`Salesperson` role ও Title থাকবে; invite form-এ profile image থাকবে না। Employee হলে optional `canManageSite` permission checkbox থাকবে। Invitee Personal Email-এ invitation পাবে, username/password দিয়ে account তৈরি করবে এবং পরে My Profile থেকে image ও personal information দেবে। Personal Email পরিবর্তনযোগ্য; Business Email, role ও title member edit করতে পারবে না। Browser-only preview-তে password সংরক্ষণ হবে না; secure auth, database, one-time invite token এবং email delivery পরে সংযুক্ত হবে।
- About, Contact, FAQ ও policy page-এর layout/copy code-এ থাকবে; site-wide title/tagline ও SEO/contact defaults আলাদা `SiteSettings` record থেকে আসবে। Legal draft final review ছাড়া approved policy হিসেবে publish করা যাবে না।
- Public visitor published content দেখতে পারবেন; draft/internal metadata দেখা যাবে না।
- CMS uploaded files entity-specific storage-এ থাকবে এবং metadata/relationships database-এ সংরক্ষিত হবে।

### 6.9 Client onboarding ও credential vault

- Onboarding wizard-এ client profile, company information, brand asset, domain/hosting access ও project brief সংগ্রহ করা।
- Original SRS-এ website/cPanel/WordPress/Shopify/Search Console access-এর জন্য encrypted credential vault নির্দিষ্ট আছে; access কেবল Admin ও assigned Employee-দের।
- Credential encryption, key management, audit ও recovery policy বাস্তবায়নের আগে security design-এ নির্ধারিত হবে। Password কখনো সাধারণ text হিসেবে database বা README-তে রাখা যাবে না।

### 6.10 Team operations ও audit

- Employee/Salesperson Sick Leave ও Casual Leave আবেদন; Admin approval; monthly attendance-এ approved leave সমন্বয়।
- Manual time request ও system activity audit log; login, invoice edit এবং project status change-এর মতো action record করা।
- Email OTP বা authenticator-based 2FA এবং session revoke/control SRS-এ আছে।
- Daily database backup, overdue invoice reminder, attendance summary এবং old screenshot cleanup-এর cron workflows পরিকল্পনায় আছে।

## 7. Database schema ও table group

এখনকার schema-তে কেবল ১৬টি প্রয়োজনীয় model রাখা হয়েছে:

- **Public CMS:** `Service`, `Product`, `Tool`, `BlogPost`, `CaseStudy`, `ServiceArea`, `Category`.
- **Workspace ও sales:** `User`, `ClientProfile`, `Lead`, `Opportunity`, `FollowUp`, `Todo`, `Task`, `Project`.
- **Site identity:** `SiteSettings`.

Invite-এর প্রাথমিক অবস্থা `User` record-এ থাকে; public team পরিচিতিও `User`-এ রাখা হয়েছে। Public project enquiry আলাদা table নয়—নির্বাচিত service/product ও enquiry brief-সহ `Lead`-এ রাখা হবে। Project-এর team member ID এবং labeled asset link JSON/array field-এ থাকবে; আলাদা join table আপাতত নেই।

### Sales contact lifecycle ও duplicate data policy

- **Lead** হলো এখনও client না হওয়া prospect-এর একমাত্র contact record। Name, company, email/phone, location, source এবং sales notes এখানেই থাকে। একই email-এর জন্য আরেকটি ClientProfile তৈরি করা হবে না যতক্ষণ না deal জেতে।
- **Opportunity** কেবল `leadId` অথবা `clientId` দিয়ে contact-কে নির্দেশ করবে। Contact name/email/phone opportunity-তে নতুন করে কপি করা হবে না; তালিকায় Lead/Client relation থেকে দেখানো হবে। Service-এর নাম `serviceId` থেকে আসবে; পুরোনো snapshot field শুধু legacy fallback হিসেবে থাকবে।
- Opportunity `Closed Won` হলে একটি database transaction-এ একই email-এর ClientProfile খোঁজা/তৈরি হবে, prospect-এর প্রয়োজনীয় তথ্য সেখানে নেওয়া হবে, ওই Lead-এর সব Opportunity ও Follow-up ClientProfile-এ re-link হবে, এরপর Lead record মুছে যাবে। তাই won deal-এর পরে একই ব্যক্তি Lead ও Client দুই জায়গায় থাকবে না। Opportunity-র sales history থাকবে।
- **ClientProfile**-এ business/client contact-এর canonical information এবং invitation/registration status থাকবে। Client invitation গ্রহণ না করা পর্যন্ত তার authentication User account তৈরি হবে না। Accept করলে User তৈরি হবে এবং ClientProfile-এর সঙ্গে link হবে; profile-এ থাকা client identity-কে User-এ আবার কপি করা হবে না।
- `ClientProfile.email` phone-only Lead convert করার জন্য optional। Email না থাকলে invite পাঠানোর আগে ClientProfile-এ email দিতে হবে। Existing records-এর পুরোনো Opportunity snapshot columns nullable/legacy রাখা হয়েছে; conversion সেগুলো clear করে relation-কে authoritative করে।
- Database record-এর `Closed Won` status update-এ conversion API atomic transaction ব্যবহার করে। তবে Lead/Opportunity create form-এ browser-preview storage এখনো আছে; database create/edit এবং client invitation acceptance আলাদা backend task। তাই বর্তমান preview form-কে database save হিসেবে ধরে নেওয়া যাবে না।

Invoice, attendance, calendar, chat, email, notification, audit, session/auth-provider, password-reset, media library, task history, support ticket, screenshot capture এবং credential vault-এর table ইচ্ছাকৃতভাবে বাদ। পরে প্রয়োজন হলে নতুন migration-এ যোগ হবে। Rich text sanitize করা, role/client access enforce করা, task-এর একটিমাত্র assignee নিশ্চিত করা এবং array-তে থাকা ID-গুলোর বৈধতা server/service layer-এ যাচাই করতে হবে।

## 8. Technology ও architecture direction

### 8.1 Current project direction

- Next.js App Router, React, TypeScript, Tailwind CSS.
- Existing project direction includes Auth.js/NextAuth, Prisma 7, the Neon PostgreSQL adapter, TanStack Query, Zustand, React Hook Form, Zod, Framer Motion, Lucide icons এবং GSAP/ScrollTrigger।
- GSAP ScrollTrigger কেবল Homepage-এর work examples এবং workflow-এর নির্বাচিত item-এ। Reduced-motion preference মানতে হবে।
- Public/static page data Server Component থেকে render করা যাবে; interactive feature-এ প্রয়োজন অনুযায়ী Client Component।

### 8.2 Target architecture

- `src/app/(public)/`: Home, Services, Products, Tools, Blogs, project request.
- `src/app/(dashboard)/`: protected role-based dashboard routes.
- `src/app/api/`: authenticated/validated API route handlers.
- `src/components/ui/`: reusable action controls such as LiquidButton/ShimmerButton and compact visual primitives.
- `src/components/shared/`: global dashboard/site shells and genuinely cross-feature controls only (DashboardShell, SiteHeader/Footer, ImageSourceField).
- `src/components/public/`: reusable public page sections and editorial layouts.
- `src/components/<feature>/`: feature-grouped components for authentication, CMS, dashboard, homepage, project requests, and team management. Avoid nested `components/` folders.
- `src/services/`: centralized project/task/attendance API service layer.
- `src/hooks/`: shared hooks যেমন useDebounce, usePagination, useRoleAccess, useRealtimeEvents.
- `src/lib/`: Prisma, auth, validation ও utility configuration.
- `src/config/constants.ts`: shared constants; secret/config values `.env` থেকে।

Feature-specific component কেন্দ্রীয় `src/components/<feature>/`-এ থাকবে; feature-এর logic ও data `src/features/<feature>/`-এ থাকবে। কোনো component folder-এর ভেতরে আরেকটি `components/` folder তৈরি করা হবে না। App route শুধু page composition ও metadata রাখবে; `components/shared/` feature form বা page রাখার জায়গা নয়।

### 8.3 Database, hosting ও integrations

- Initial database/testing target: Neon PostgreSQL. The current Prisma schema uses PostgreSQL, so the hosting database must also support PostgreSQL unless the schema is deliberately migrated to another provider.
- Production target: Namecheap cPanel-এ Node.js application; Neon বা অন্য PostgreSQL host ব্যবহার করা যাবে যদি hosting থেকে outbound database connection অনুমোদিত হয়। Production deployment-এর আগে provider/network compatibility যাচাই করতে হবে।
- GitHub Issues API/Webhooks: project task sync।
- Chrome Extension Manifest V3: timer, task/sales category selection এবং approved work-logging flow।
- Real-time provider: Socket.io বা Pusher - SRS-এ alternative, এখনো final নয়।
- Screenshot/file storage: Cloudflare R2, Cloudinary অথবা Supabase Storage-র মধ্যে নির্বাচন করতে হবে। Free-tier limit ও user-uploaded CMS asset-এর storage একসঙ্গে যাচাই করা দরকার।
- Cron: attendance summary, invoice reminder, cleanup ও database backup-এর মতো scheduled job।

## 9. Security, code quality ও performance

- Strict RBAC: UI, API, database query - সব layer-এ role/access verify করা। Client record/project boundary enforce করা।
- Central API client/error handling; automatic auth header, global error handling, token/session refresh policy.
- Frontend/backend request validation-এ shared Zod schema; API handler-এ authentication ও validation middleware.
- TypeScript strict mode; `any` এড়িয়ে generated Prisma/shared DTO type ব্যবহার।
- Reusable table-এ search/filter/sort/pagination; form-এ shared validated inputs; modal/drawer একই UI system follow করবে।
- ErrorBoundary ব্যবহার; API error wrapper; log-এ secret বা credential রাখা যাবে না।
- API key, database URL, auth secret hard-code নয়; `.env` ও central config ব্যবহার।
- ESLint, Prettier এবং production build-এর আগে type check `tsc --noEmit`।
- Data-fetching section-এ component-level loading/skeleton; পুরো page-কে অপ্রয়োজনীয় loading state-এ আটকে রাখা যাবে না।
- Next.js cache/streaming, `next/image`, `next/font`, dynamic import, query caching, debounced search (প্রায় 300-500ms), Prisma `select`, indexes এবং বড় list-এ server-side pagination বিবেচনা করতে হবে।
- Responsive public site ও dashboard; keyboard/focus support, readable contrast, accessible drawer/form এবং mobile-friendly tables/Kanban।
- SRS-এর Dark/Light/System theme requirement আছে। User-এর “Switch mode বাদ” সিদ্ধান্তটি dashboard-এর Admin/Employee mode action button নিয়ে; color-theme requirement আলাদা এবং সেটি এখনো confirm করা হয়নি।

## 10. Roadmap

SRS-এর পাঁচ ধাপের পরিকল্পনা:

1. **Foundation:** Next.js/Tailwind/Prisma/Auth/RBAC setup এবং public pages, project request, services/products/tools/blogs.
2. **Sales operations:** role-based dashboard, Leads, Opportunities, Clients ও private Todo.
3. **Delivery:** Projects, Kanban Tasks এবং GitHub Issues API sync. Support Tickets original SRS-এ ছিল, কিন্তু latest user decision-এ বাদ।
4. **Work tracking:** Chrome Extension, screenshot storage এবং daily/monthly attendance report. Monitoring/privacy details আগে resolve করতে হবে।
5. **Operations & launch:** real-time chat/notifications, calendar, email, invoices, cPanel deployment ও cron setup.

## 11. সিদ্ধান্ত ও খোলা প্রশ্ন

### User-এর পরের নির্দেশনায় স্থির হওয়া সিদ্ধান্ত

- Website/dashboard copy English-only.
- Design simple, attractive, user-friendly; অতিরিক্ত rounded card, box বা decoration নয়।
- Homepage-এ পাঁচটি মূল service স্পষ্টভাবে দেখাতে হবে; platform logos tool usage বোঝাবে, partner claim নয়।
- Homepage scroll animation নির্বাচিত অংশে; সব section-এ নয়।
- Dashboard-এ “Back to public website”, আলাদা Sign out, এবং Admin/Employee “Switch mode” action button দেখানো হবে না। Account action profile dropdown-এ থাকবে।
- Support Tickets page/navigation আপাতত বাদ।
- এই shared folder main project নয়; এটি review/copy করার duplicate। এখানে package install বা app/test চালানো যাবে না। Source/config update করতে হবে, আর main project-এ লাগা command user-কে দিতে হবে।

### সিদ্ধান্ত দরকার, scope অনুমান করা যাবে না

- Admin-এর dual-role capability UI switch ছাড়া দরকার কি না?
- MySQL, MariaDB না PostgreSQL - কোন database production-এ ব্যবহার হবে?
- Socket.io না Pusher; Cloudflare R2, Cloudinary না Supabase Storage?
- Screenshot tracking কতদিন রাখা হবে, কারা দেখতে পারবে, user notice/consent ও deletion flow কী হবে?
- Credential vault-এর key management, recovery এবং audit implementation কীভাবে হবে?
- Dark/Light/System theme switcher দরকার কি না?
- প্রকৃত portfolio/client testimonial পাওয়া গেলে illustrative concept-এর জায়গায় কোন content ব্যবহার হবে?
- Support ticket বাদ থাকলেও client revision request বা general project communication-এর জন্য কোন workflow যথেষ্ট হবে?

## 12. Duplicate project-এ কাজ ও main project-এ নেওয়া

এই workspace হলো main project-এর duplicate। এখানে code ও manifest review-এর জন্য তৈরি হবে। এই database প্রস্তুতির সময় package install, app run বা tests করা হয়নি; `package-lock.json`-ও এখানে sync করা হয়নি। Main project-এ updated `package.json` কপি করার পর `npm install` চালালে সেখানে lockfile আপডেট হবে।

এই project-এর current code GSAP/ScrollTrigger ব্যবহার করে; `package.json` ও `package-lock.json`-এ dependency declaration রাখতে হবে। Updated files main project-এ কপি করার পর main project root-এ:

```bash
npm install
npm run dev
```

যদি package manifest/lockfile কপি না করা হয়, main project root-এ `npm install gsap` চালাতে হবে।

## 13. Neon database পরীক্ষা ও table তৈরি

এই duplicate-এ দুটি প্রস্তুতি আছে:

- `GET /api/database-check` development-only connection check চালায়; এটি table বা record তৈরি করে না।
- `/database-records` admin-only dashboard view-তে ১৬টি schema table-এর সব row দেখায়; `User` table-এ password hash ও invitation token বাদ থাকে। Projects, Tasks, Todo, Leads, এবং Opportunities-এর list-ও role অনুযায়ী database থেকে load হয়।
- `prisma/schema.prisma` হলো PostgreSQL-এর canonical schema। App ও Prisma CLI—দুটিই `.env.local`-এর বিদ্যমান `DATABASE_URL` ব্যবহার করে; আলাদা `DIRECT_DATABASE_URL` লাগবে না।
- `prisma/seed.ts` ১৬টি table-এর জন্য idempotent demo data যোগ করে; চারটি demo user-এর password hash করে সংরক্ষণ করে।

প্রথমে main project-এ এই পরিবর্তনের ফাইলগুলো কপি করুন: `package.json`, `.gitignore`, শুধু `prisma/schema.prisma`, `prisma.config.ts`, `src/lib/database/prisma.ts`, `src/lib/database/neon.ts`, এবং database-check route। Main project-এর `prisma/migrations/0_init/` কপি করে replace বা delete করবেন না। এরপর main project root-এ Command Prompt খুলুন।

### Neon connection string

Neon Console-এ আলাদা testing project/branch নিন। আপনার বর্তমান `.env.local`-এ থাকা `DATABASE_URL`-ই ব্যবহার হবে; নতুন কোনো environment variable যোগ করতে হবে না:

```env
DATABASE_URL="আপনার_pooled_Neon_connection_string"
```

Connection string শুধু `.env.local`-এ রাখবেন; chat, Git বা browser code-এ দেবেন না। এই project-এর `.gitignore` `.env*` উপেক্ষা করে। Migration চালানোর সময় pooled URL-এ সমস্যা হলে একই `DATABASE_URL`-কে সাময়িকভাবে Neon-এর direct/unpooled URL দিয়ে বদলে migration command চালান, তারপর আগের pooled URL ফিরিয়ে দিন। এতে নতুন variable লাগে না।

### বিদ্যমান table-গুলো কমানো

আপনি আগের schema migration ইতিমধ্যে Neon-এ চালিয়েছেন। Main project-এ শুধু নতুন `prisma/schema.prisma` কপি করুন; আগে তৈরি করা `prisma/migrations/0_init/` এবং migration history মুছবেন না। Command Prompt-এ:

```cmd
npm install
npm run db:validate
npm run db:migrate:dev -- --create-only --name keep_core_workflow_tables
```

নতুন migration SQL খুলে দেখুন। বাদ দেওয়া table-গুলোর `DROP TABLE` থাকবে এবং সেই table-গুলোর data মুছে যাবে। সঠিক testing branch নিশ্চিত করে, SQL review ও দরকারি data backup করার পরেই apply করুন:

```cmd
npm run db:migrate:deploy
npm run db:generate
npm run db:migrate:status
npm run db:seed
```

Seed কেবল testing branch-এ চালান। Placeholder demo users-এর sample linked records থাকতে পারে, তবে seed তাদের login disabled রাখে এবং public profile আড়াল করে। Workspace sign-in active team member accounts দিয়ে username বা email ব্যবহার করে করা যায়।

পরের schema পরিবর্তনেও আলাদা migration তৈরি ও review করে deploy করুন। `prisma migrate reset` চালাবেন না; এতে সব table/data মুছে যায়। `db push`-এর বদলে migration history বজায় রাখুন।

Prisma 7-এ migration URL `prisma.config.ts` থেকে আসে; `migrate diff` schema থেকে SQL তৈরি করে এবং `migrate deploy` সেই versioned migration apply করে. [Prisma `migrate diff`](https://www.prisma.io/docs/cli/v7/migrate/diff), [Prisma `migrate deploy`](https://www.prisma.io/docs/cli/v7/migrate/deploy), [Prisma PostgreSQL/Neon](https://www.prisma.io/docs/orm/v7/core-concepts/supported-databases/postgresql)। Neon connection API-টি শুধু connectivity check; এটি schema create করে না. [Neon Next.js guide](https://neon.com/docs/guides/nextjs)।

### Server-backed login

Login uses `User` records from PostgreSQL and sets a signed, `HttpOnly` cookie. Add an `AUTH_SECRET` to `.env.local`; this is a session-signing secret, not another Neon connection string. Generate one in Command Prompt with:

```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Then add the generated value as `AUTH_SECRET="..."`. Set the same environment variable through the hosting provider's secret settings before production. Never commit the secret. The seed credentials are for the private testing database only.

### Opportunity lifecycle and scheduled reopening

Closing an opportunity removes its pending sales follow-ups. Completed and cancelled follow-ups remain as history. A lost opportunity can be reopened immediately or scheduled with new follow-up dates. A won opportunity enters the project review flow. An administrator can request revisions, which creates a follow-up for the opportunity owner. Resubmission completes that reminder.

For automatic scheduled reopening, configure a server cron job to run the following command from the application directory every five minutes. The job requires APP_BASE_URL and CRON_WORK_DIARY_SECRET in the server environment or .env.local. The endpoint uses the existing cron secret and performs an indexed lookup for due schedules. Opening the opportunities or follow-ups directory also processes due schedules.

    node scripts/process-opportunity-reopens.mjs

Deploy the Prisma migration before starting the updated application with npm run db:migrate:deploy. The cron job must be configured in the hosting control panel for unattended execution.
### Public website SEO

Set `SITE_URL` to the full HTTPS origin of the public website in the hosting environment, for example `https://example.com`. Use the actual production domain. Canonical links, social previews, structured data, robots.txt and sitemap.xml use this origin. Production indexing is disabled until a valid HTTPS origin is configured.

Published content is included in `/sitemap.xml`. Case studies require client approval and service areas require verified coverage. Drafts and private workspace pages are excluded. CMS SEO titles and descriptions take precedence on detail pages. Site settings supply the default social image and homepage SEO metadata.
