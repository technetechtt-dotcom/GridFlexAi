import dns from "node:dns";

import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

import { connectionStringForNodePg } from "../../scripts/pin-postgres-ipv4.mjs";

dns.setDefaultResultOrder("ipv4first");

function adapterFor(connectionString: string): PrismaPg {
  return new PrismaPg({
    connectionString: connectionStringForNodePg(connectionString)
  });
}

export function createPrismaClient(): PrismaClient {
  const connectionString = process.env.DATABASE_URL?.trim();
  if (!connectionString) {
    throw new Error("DATABASE_URL is required");
  }
  return new PrismaClient({
    adapter: adapterFor(connectionString),
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
  });
}

export const prisma = createPrismaClient();
