import mongoose from "mongoose";

import { env } from "@/config";

function getUpdatedMongoUri(mongoUri: string): string {
  if (!mongoUri) {
    throw new Error("MONGO_URI is not defined in environment variables");
  }

  const replacements: Record<string, string> = {
    username: env.MONGO_USERNAME,

    password: env.MONGO_PASSWORD,

    cluster: env.MONGO_CLUSTER,

    dbname: env.MONGO_DBNAME,

    appname: env.MONGO_APPNAME,
  };

  // Replace placeholders in the URI dynamically

  mongoUri = mongoUri

    .replace("username", encodeURIComponent(replacements.username))

    .replace("password", encodeURIComponent(replacements.password))

    .replace("cluster", replacements.cluster)

    .replace("dbname", replacements.dbname)

    .replace("appname", replacements.appname);

  return mongoUri;
}

const dbConnect = async () => {
  if (typeof window !== "undefined") {
    throw new Error("Mongoose should not be used in the browser.");
  }

  const MONGODB_URL = env.MONGODB_URL;

  if (!MONGODB_URL) {
    throw new Error("❌ MONGODB_URL is not defined in environment variables.");
  }

  // const updatedURI = getUpdatedMongoUri(MONGODB_URL);

  try {
    if (mongoose.connection.readyState >= 1) {
      console.log("🌐 Already connected to MongoDB");

      return;
    }

    await mongoose.connect(MONGODB_URL);

    console.log("🚀 Connected to MongoDB");
  } catch (error) {
    console.error("❌ Failed to connect to MongoDB", error);

    throw error;
  }
};

export default dbConnect;
