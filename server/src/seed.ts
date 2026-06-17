import bcrypt from "bcryptjs";
import { prisma } from "./lib/prisma.js";

const BCRYPT_ROUNDS = 10;

async function main() {
  console.log("[seed] starting...");

  const adminPassword = await bcrypt.hash("Admin@12345", BCRYPT_ROUNDS);
  const userPassword = await bcrypt.hash("User@12345", BCRYPT_ROUNDS);
  const pendingPassword = await bcrypt.hash("Pending@12345", BCRYPT_ROUNDS);

  const admin = await prisma.user.upsert({
    where: { email: "admin@acme.local" },
    update: {},
    create: {
      email: "admin@acme.local",
      name: "Site Admin",
      passwordHash: adminPassword,
      emailVerified: true,
      role: "ADMIN",
    },
  });

  const user = await prisma.user.upsert({
    where: { email: "user@acme.local" },
    update: {},
    create: {
      email: "user@acme.local",
      name: "Demo User",
      passwordHash: userPassword,
      emailVerified: true,
      role: "USER",
    },
  });

  const pending = await prisma.user.upsert({
    where: { email: "pending@acme.local" },
    update: {},
    create: {
      email: "pending@acme.local",
      name: "Unverified User",
      passwordHash: pendingPassword,
      emailVerified: false,
      role: "USER",
    },
  });

  console.log("[seed] done");
  console.log("  ADMIN   : admin@acme.local   / Admin@12345");
  console.log("  USER    : user@acme.local    / User@12345");
  console.log("  PENDING : pending@acme.local / Pending@12345  (email not verified)");
  console.log("  IDs ->", { admin: admin.id, user: user.id, pending: pending.id });
}

main()
  .catch((err) => {
    console.error("[seed] failed", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
