import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };
const rawConnectionString = process.env.DATABASE_URL;

if (!rawConnectionString?.startsWith("postgres")) {
  throw new Error("DATABASE_URL must be a PostgreSQL/Neon connection string.");
}

// pg currently treats sslmode=require as full certificate verification, but that
// behavior is changing. Make the secure intent explicit for hosted databases.
const connectionString = rawConnectionString.replace(
  /([?&])sslmode=(?:require|prefer|verify-ca)(?=&|$)/,
  "$1sslmode=verify-full"
);

const adapter = new PrismaPg({ connectionString });

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
