import { config as loadEnv } from "dotenv";
import { defineConfig, env } from "prisma/config";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Reuse the existing Neon setting; switch this value to a direct URL only
    // while running Prisma CLI migrations if the pooled endpoint rejects them.
    url: env("DATABASE_URL"),
  },
});
