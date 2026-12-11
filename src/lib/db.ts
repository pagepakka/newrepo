import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

function getDatabaseUrl(): string | undefined {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) return undefined;

  try {
    const url = new URL(connectionString);

    // Supabase's transaction pooler (port 6543) does not support prepared
    // statements. Prisma's pgbouncer flag disables them for this connection.
    if (url.port === "6543") {
      url.searchParams.set("pgbouncer", "true");
    }

    return url.toString();
  } catch {
    // Let Prisma report malformed connection strings with its normal error.
    return connectionString;
  }
}

const databaseUrl = getDatabaseUrl();

// Driver adapter (pg) instead of the native query engine: same SQL, but no
// binary download at build time and pooler-friendly connections.
const adapter = new PrismaPg(
  databaseUrl ? { connectionString: databaseUrl } : {}
);

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
