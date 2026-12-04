# Database schema ও migration

`schema.prisma`-তে আপাতত ঠিক ১৬টি model রাখা হয়েছে: `User`, `ClientProfile`, `Lead`, `Opportunity`, `FollowUp`, `Todo`, `Task`, `Project`, `Service`, `Product`, `Tool`, `BlogPost`, `CaseStudy`, `ServiceArea`, `Category`, `SiteSettings`।

`User`-এ Admin, Employee, Salesperson এবং Client role আছে। Invite-এর pending/accepted/revoked অবস্থা ও token hash, এবং public team profile-এর visibility-ও `User`-এ রাখা হয়েছে। Client-এর login record থাকলে `ClientProfile.userId` দিয়ে `User`-এর সঙ্গে যুক্ত হবে। Website-এর project enquiry নির্বাচিত service/product ও brief-সহ `Lead` record হিসেবে যাবে।

Table কম রাখার জন্য Project-এর team member ID ও labeled asset link, এবং Service Area-র service ID list array/JSON field-এ রাখা হয়েছে—এগুলোতে আলাদা join table নেই। এগুলোর ID ও task-এর single-assignee নিয়ম API/service layer-এ যাচাই করতে হবে।

Invoice, calendar, chat, email, attendance, notifications, audit, media library, auth session/provider, password-reset, task status history, support ticket, screenshot tracking এবং credential vault table আপাতত নেই। পরবর্তীতে নতুন migration-এ যোগ করা যাবে।

## Neon connection

App ও Prisma CLI দুটোই বর্তমান `.env.local`-এর `DATABASE_URL` ব্যবহার করে। আলাদা environment variable দরকার নেই। Pooled URL দিয়ে migration-এ সমস্যা হলে একই `DATABASE_URL`-এ সাময়িকভাবে Neon-এর direct/unpooled URL বসিয়ে migration চালিয়ে পরে আগের মান ফেরত দিন। Connection string commit/share করবেন না।

## Neon-এ ১৬-table schema-তে পরিবর্তন

Main project-এ শুধু `prisma/schema.prisma`, `prisma.config.ts`, `package.json` এবং `.gitignore` কপি করুন। আগে তৈরি করা `prisma/migrations/0_init/` ফোল্ডার ও migration history replace, মুছবেন বা বদলাবেন না। এই পরিবর্তনে বাদ পড়া table ও তাদের data drop হবে—তাই testing branch নিশ্চিত করে, migration SQL review করে তারপরই apply করুন।

Command Prompt (CMD) থেকে:

```cmd
npm install
npm run db:validate
npm run db:migrate:dev -- --create-only --name keep_core_workflow_tables
```

নতুন `prisma/migrations/.../migration.sql` খুলে দেখুন—বাদ দেওয়া table-গুলোর `DROP TABLE` statement থাকবে। এটি review করার পর এবং সঠিক testing Neon branch নির্বাচিত নিশ্চিত হলে apply করুন:

```cmd
npm run db:migrate:deploy
npm run db:generate
npm run db:migrate:status
npm run db:seed
```

Seed কেবল testing Neon branch-এ চালান। এটি ১৬টি model-এ sample records upsert করে, existing records/table মুছে না। চারটি demo account-এর password `1234`; database-এ bcrypt hash রাখা হয়। Demo login browser preview-তেও একই email/password ব্যবহার করে, কিন্তু সেটি এখনো database authentication নয়।

### `Unknown argument invitationStatus` হলে

এটি সাধারণত পুরোনো Prisma Client তৈরি থাকার লক্ষণ। Seed চালানোর আগে main project-এ বর্তমান `prisma/schema.prisma` কপি করে চালান:

```cmd
npm run db:validate
npm run db:generate
```

`prisma generate` schema থেকে Prisma Client পুনরায় তৈরি করে। Database-এ ১৬-table migration এখনো apply না হলে, migration SQL review করে deploy করুন; তারপর client generate করে seed চালান। পুরোনো ৪২-model client-কে মানাতে seed-এর field বাদ দেবেন না—তাহলে seed ও বর্তমান schema আলাদা হয়ে যাবে।

এই duplicate থেকে Neon database-এ কোনো migration বা seed চালানো হয়নি। `migrate reset` ব্যবহার করবেন না; এতে database-এর data মুছে যায়।
