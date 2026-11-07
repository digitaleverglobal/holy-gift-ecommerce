/**
 * Creates or updates the masteradmin account, then checks everything the
 * login checks, so you know the login will work before you try it.
 *
 * Login checks the admin saved in the DATABASE, never the env: changing the
 * env alone changes nothing. Run this ON THE SERVER, so it uses the
 * production database (on your PC it would update your local one).
 *
 *   pnpm exec tsx scripts/sync-masteradmin.ts --prompt          # type email + password (recommended)
 *   pnpm exec tsx scripts/sync-masteradmin.ts                   # use MASTERADMIN_MAIL / MASTERADMIN_PASSWORD
 *   pnpm exec tsx scripts/sync-masteradmin.ts --check           # only report, change nothing
 *
 * With --prompt nothing is read from the env file except MONGODB_URI, so
 * quoting and $ in the env file do not matter. The password is never printed.
 */
import { loadEnvConfig } from "@next/env";
import mongoose from "mongoose";
import readline from "node:readline";

const checkOnly = process.argv.includes("--check");
const usePrompt = process.argv.includes("--prompt");

// Production mode: .env.production.local, .env.local, .env.production, .env
loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });

// One reader for every question: separate readers can drop typed input
let rl: readline.Interface | null = null;
let hideInput = false;
let currentQuestion = "";

function reader(): readline.Interface {
  if (rl) return rl;
  rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: !!process.stdin.isTTY,
  });
  const out = rl as unknown as { _writeToOutput: (s: string) => void };
  out._writeToOutput = (s) => {
    // While a password is typed, echo * instead of the characters
    if (!hideInput || s.startsWith(currentQuestion)) process.stdout.write(s);
    else process.stdout.write(s.replace(/[^\r\n]/g, "*"));
  };
  return rl;
}

// Lines can arrive before the question that wants them (pasted or piped
// input), so they wait in a queue instead of being lost
const lines: string[] = [];
let waiting: ((line: string) => void) | null = null;

function ask(question: string, hidden = false): Promise<string> {
  const input = reader();
  if (input.listenerCount("line") === 0) {
    input.on("line", (line) => {
      if (waiting) {
        const resolve = waiting;
        waiting = null;
        resolve(line);
      } else {
        lines.push(line);
      }
    });
    input.on("close", () => waiting?.(""));
  }
  hideInput = hidden;
  currentQuestion = question;
  process.stdout.write(question);
  return new Promise<string>((resolve) => {
    const done = (line: string) => {
      hideInput = false;
      if (hidden || !process.stdin.isTTY) process.stdout.write("\n");
      resolve(line);
    };
    const queued = lines.shift();
    if (queued !== undefined) done(queued);
    else waiting = done;
  });
}

function passwordProblems(value: string): string[] {
  const problems: string[] = [];
  if (value.length < 8) problems.push("shorter than 8 characters (login rejects it)");
  if (/^["'“”‘’]|["'“”‘’]$/.test(value)) {
    problems.push(
      "starts or ends with a quote character: the quotes in the env file do not match " +
        "(a curly ” instead of a straight quote?). Use --prompt instead",
    );
  }
  if (/[“”‘’]/.test(value)) problems.push("contains a curly quote character");
  if (value !== value.trim()) problems.push("starts or ends with a space");
  return problems;
}

/** host/dbname of a MongoDB URI, without the username or password */
function describeDatabase(uri: string, dbName: string): string {
  const hosts = uri.replace(/^mongodb(\+srv)?:\/\//, "").replace(/^[^@]*@/, "").split(/[/?]/)[0];
  return `${hosts} / database "${dbName}"`;
}

async function readCredentials(): Promise<{ email: string; password: string }> {
  if (usePrompt) {
    const email = (await ask("Masteradmin email: ")).trim().toLowerCase();
    const password = await ask("Password (hidden): ", true);
    const again = await ask("Password again: ", true);
    rl?.close();
    if (password !== again) throw new Error("The two passwords are different");
    return { email, password };
  }
  return {
    email: process.env.MASTERADMIN_MAIL?.trim().toLowerCase() ?? "",
    password: process.env.MASTERADMIN_PASSWORD ?? "",
  };
}

async function main() {
  const { email, password } = await readCredentials();
  if (!email || !password) {
    throw new Error(
      usePrompt
        ? "Email and password are required"
        : "MASTERADMIN_MAIL and MASTERADMIN_PASSWORD must both be set (or use --prompt)",
    );
  }

  console.log(`\nEmail:    ${email}`);
  console.log(`Password: ${password.length} characters${usePrompt ? "" : " (as the app reads the env)"}`);

  const problems = passwordProblems(password);
  if (problems.length) {
    problems.forEach((p) => console.error(`Problem:  ${p}`));
    throw new Error("Fix the password, then run again");
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is required");
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  const dbName = mongoose.connection.db?.databaseName ?? "?";
  console.log(`Database: ${describeDatabase(uri, dbName)}`);
  if (/localhost|127\.0\.0\.1/.test(uri)) {
    console.log(
      "WARNING:  this is a LOCAL database. Production login will not change. " +
        "Run this on the server instead.",
    );
  }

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
    console.log(`Password: ${(await existing.comparePassword(password)) ? "already matches" : "does NOT match yet"}`);
  }

  if (!checkOnly) {
    const admin = existing ?? new AdminModel({ email, name: "Master Admin" });
    admin.password = password; // hashed by the schema's pre-save hook
    admin.role = "masteradmin";
    admin.isActive = true;
    if (!admin.name) admin.name = "Master Admin";
    await admin.save();
  }

  // The same checks the login route makes, in the same order
  console.log("\nLogin checks:");
  const saved = await AdminModel.findOne({ email }).select("+password");
  const passwordOk = !!saved && (await saved.comparePassword(password));
  console.log(`  account exists ............ ${saved ? "yes" : "NO"}`);
  console.log(`  password matches .......... ${passwordOk ? "yes" : "NO"}`);
  console.log(`  account active ............ ${saved?.isActive ? "yes" : "NO"}`);
  console.log(`  role ...................... ${saved?.role ?? "-"}`);

  const officeIps = await mongoose.connection
    .collection("officeips")
    .find({ is_active: true }, { projection: { ip_address: 1 } })
    .toArray();
  if (officeIps.length) {
    console.log(
      `  office IP whitelist ....... ON (${officeIps.length} IPs): login works ONLY from ` +
        officeIps.map((ip) => ip.ip_address).join(", "),
    );
    console.log(
      "                              From any other IP the page says " +
        '"Access denied from this IP address" (masteradmin included).',
    );
  } else {
    console.log("  office IP whitelist ....... off (any IP may log in)");
  }

  if (checkOnly) {
    console.log("\n--check: nothing changed");
  } else if (passwordOk && saved?.isActive) {
    console.log(`\nDone: masteradmin ${existing ? "updated" : "created"}. Log in at /admin/login with ${email}`);
  } else {
    throw new Error("Saved, but a login check failed (see above)");
  }
}

main()
  .catch((error) => {
    console.error(`\nFailed:   ${error?.message || error}`);
    process.exitCode = 1;
  })
  .finally(() => {
    rl?.close();
    return mongoose.disconnect();
  });
