/**
 * Create or update the pilot admin when SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are set.
 * The password is never written to the log. A later in-app password change is replaced
 * on the next boot while SEED_ADMIN_PASSWORD remains set.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

import { connectionStringForNodePg } from "./pin-postgres-ipv4.mjs";

const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase() ?? "";
const password = process.env.SEED_ADMIN_PASSWORD ?? "";

if (!email || !password.trim()) {
  console.log("[ensure-admin] SEED_ADMIN_PASSWORD is unset; existing accounts were left unchanged.");
  process.exit(0);
}

if (password.length < 8) {
  console.error("[ensure-admin] SEED_ADMIN_PASSWORD must be at least 8 characters.");
  process.exit(1);
}

const connectionString = process.env.DATABASE_URL?.trim();
if (!connectionString) {
  console.error("[ensure-admin] DATABASE_URL is required.");
  process.exit(1);
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: connectionStringForNodePg(connectionString)
  })
});

try {
  const existing = await prisma.user.findFirst({
    where: {
      email: {
        equals: email,
        mode: "insensitive"
      }
    }
  });

  const hashedPassword = await bcrypt.hash(password, 12);
  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        password: hashedPassword,
        status: "active",
        role: "admin"
      }
    });
    console.log(`[ensure-admin] Reset the password for ${existing.email}.`);
  } else {
    await prisma.user.create({
      data: {
        email,
        name: "GridFlex Admin",
        password: hashedPassword,
        role: "admin",
        status: "active"
      }
    });
    console.log(`[ensure-admin] Created admin account for ${email}.`);
  }
} catch (error) {
  const code = error && typeof error === "object" && "code" in error ? String(error.code) : "unknown";
  console.error(`[ensure-admin] Could not prepare the admin account (${code}).`);
  process.exit(1);
} finally {
  await prisma.$disconnect();
}
