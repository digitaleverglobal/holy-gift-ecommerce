const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const { loadEnvConfig } = require("@next/env");

loadEnvConfig(process.cwd());

function humanize(value) {
  return value
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function readPermissionDefinitions() {
  const constantsPath = path.join(
    process.cwd(),
    "src/features/admin/permission/lib/constants.ts",
  );
  const lines = fs.readFileSync(constantsPath, "utf8").split(/\r?\n/);
  const definitions = [];
  let featureName = null;

  for (const line of lines) {
    const featureMatch = line.match(/^  ([A-Z0-9_]+): \{$/);
    if (featureMatch) {
      featureName = featureMatch[1];
      continue;
    }

    const permissionMatch = line.match(
      /^    ([A-Z0-9_]+): "([A-Z][A-Z0-9_]+)",/,
    );
    if (featureName && permissionMatch) {
      definitions.push({
        feature_name: humanize(featureName),
        permission_code: permissionMatch[2],
        permission: humanize(permissionMatch[1]),
      });
    }
  }

  return definitions;
}

async function syncPermissions() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not configured");
  }

  const definitions = readPermissionDefinitions();
  if (definitions.length === 0) {
    throw new Error("No permission definitions were found");
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    family: 4,
  });

  const now = new Date();
  const result = await mongoose.connection.collection("permissions").bulkWrite(
    definitions.map((permission) => ({
      updateOne: {
        filter: { permission_code: permission.permission_code },
        update: {
          $setOnInsert: {
            ...permission,
            created_at: now,
            updated_at: now,
          },
        },
        upsert: true,
      },
    })),
  );

  console.log(
    `Permissions synced: ${result.upsertedCount} added, ${definitions.length - result.upsertedCount} already existed.`,
  );
}

syncPermissions()
  .catch((error) => {
    console.error("Failed to sync permissions:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
