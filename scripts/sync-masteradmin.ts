/**
 * Makes the masteradmin account match MASTERADMIN_MAIL / MASTERADMIN_PASSWORD.
 *
 * Login checks the admin saved in the database, never the env, so changing the
 * env alone changes nothing. Run this after changing either value.
 *
 * The env is read with Next.js's own loader, so the password checked here is
 * exactly the one the app would see ($ expansion and quoting included).
 * The password is never printed.
 *
 *   pnpm exec tsx scripts/sync-masteradmin.ts --check   # only report
 *   pnpm exec tsx scripts/sync-masteradmin.ts           # create / update
 */
import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";

const checkOnly = process.argv.includes("--check");

// Production mode: .env.production.local, .env.local, .env.production, .env
loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });

const email = process.env.MASTERADMIN_MAIL?.trim().toLowerCase() ?? "";
const password = process.env.MASTERADMIN_PASSWORD ?? "";

function passwordProblems(value: string): string[] {
  const problems: string[] = [];
  if (value.length < 8) problems.push("shorter than 8 characters (login rejects it)");
  if (/^["'“”‘’]|["'“”‘’]$/.test(value)) {
    problems.push(
      "starts or ends with a quote character: the quotes in the env file do not match " +
        "(a curly ” instead of a straight quote?). Wrap the value in straight double quotes",
    );
  }
  if (/[“”‘’]/.test(value)) problems.push("contains a curly quote character");
  if (value !== value.trim()) problems.push("starts or ends with a space");
  return problems;
}

async function main() {
  if (!email || !password) {
    throw new Error("MASTERADMIN_MAIL and MASTERADMIN_PASSWORD must both be set");
  }

  console.log(`Email:    ${email}`);
  console.log(`Password: ${password.length} characters (as the app reads it)`);
  console.log(
    "          If that is fewer characters than you typed, a $ was expanded " +
      "(even inside quotes): write each $ as \\$ in the env file",
  );

  const problems = passwordProblems(password);
  if (problems.length) {
    problems.forEach((p) => console.error(`Problem:  ${p}`));
    throw new Error("Fix MASTERADMIN_PASSWORD in the env file, then run again");
  }

  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });

  // After env is loaded: the schema module reads nothing from env, but keep
  // imports after connect like the other scripts
  const { AdminModel } = await import("../src/features/admin/admins/schema/admin.schema");

  const others = await AdminModel.find({ role: "masteradmin", email: { $ne: email } })
    .select("email isActive")
    .lean<Array<{ email: string; isActive: boolean }>>();
  for (const other of others) {
    console.log(`Note:     another masteradmin exists: ${other.email} (isActive: ${other.isActive}); left unchanged`);
  }

  const existing = await AdminModel.findOne({ email }).select("+password");
  console.log(
    existing
      ? `Account:  found (role: ${existing.role}, isActive: ${existing.isActive})`
      : "Account:  not found, will be created",
  );

  if (existing) {
    const matches = await existing.comparePassword(password);
    console.log(`Current password matches env: ${matches ? "yes" : "no"}`);
  }

  if (checkOnly) {
    console.log("--check: nothing changed");
    return;
  }

  const admin = existing ?? new AdminModel({ email, name: "Master Admin" });
  admin.password = password; // hashed by the schema's pre-save hook
  admin.role = "masteradmin";
  admin.isActive = true;
  if (!admin.name) admin.name = "Master Admin";
  await admin.save();

  const saved = await AdminModel.findOne({ email }).select("+password");
  const ok = !!saved && (await saved.comparePassword(password));
  if (!ok) throw new Error("Saved, but the password check failed");
  console.log(`Done:     masteradmin ${existing ? "updated" : "created"}; login with this email and the env password`);
}

main()
  .catch((error) => {
    console.error(`Failed:   ${error?.message || error}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
