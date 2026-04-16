// Prisma config for OptiBiz
import { defineConfig } from "prisma/config";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import path from "path";

// Load .env.local synchronously
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const require = createRequire(import.meta.url);
const { config } = require("dotenv");

config({ path: path.resolve(process.cwd(), ".env.local") });

const databaseUrl = process.env["DATABASE_URL"];

if (!databaseUrl) {
  throw new Error(
    "DATABASE_URL environment variable is not set.\n" +
    "Please check your .env.local file and ensure it contains:\n" +
    'DATABASE_URL="postgresql://..."'
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: databaseUrl,
  },
});
