import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Migrations need a direct (non-pooled) connection — use Supabase's port
// 5432 connection string here, not the port 6543 pooler URL.
const databaseUrl =
  process.env.DIRECT_DATABASE_URL ??
  process.env.DATABASE_URL ??
  "postgresql://postgres:postgres@127.0.0.1:5432/app_db";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  dbCredentials: {
    url: databaseUrl,
  },
});
