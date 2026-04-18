<<<<<<< HEAD
import mongoose from "mongoose";
import { DatabaseError } from "@/lib/errors/custom-errors";
import { env } from "@/config";

if (!env.MONGODB_URI) {
  throw new Error('Invalid/Missing environment variable: "MONGODB_URI"');
}

const MONGODB_URI = env.MONGODB_URI;
console.log("MongoDB URI loaded:", MONGODB_URI.replace(/:([^:@]{1,10})@/, ':****@')); // Hide password in logs

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Global cache to prevent multiple connections in development
declare global {
  var mongooseCache: MongooseCache | undefined;
}

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

const options = {
  bufferCommands: false,
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 30000, // Increased from 10s to 30s
  socketTimeoutMS: 45000,
  family: 4, // Use IPv4, skip trying IPv6
  minPoolSize: 2,
  retryWrites: true,
  w: 'majority',
};

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached!.conn) {
    // logger.info("Using existing MongoDB connection");
    return cached!.conn;
  }

  if (!cached!.promise) {
    cached!.promise = mongoose
      .connect(MONGODB_URI, options)
      .then((mongoose) => {
        // logger.info("Connected to MongoDB with Mongoose");
        return mongoose;
      });
  }

  try {
    cached!.conn = await cached!.promise;
    return cached!.conn;
  } catch (error) {
    cached!.promise = null;
    console.error("MongoDB Connection Error:", error);
    throw new DatabaseError("Failed to connect to database");
  }
}

export async function closeDatabaseConnection(): Promise<void> {
  try {
    if (cached!.conn) {
      await cached!.conn.disconnect();
      cached!.conn = null;
      cached!.promise = null;
      // logger.info("Disconnected from MongoDB");
    }
  } catch (error) {
    // logger.error("Error closing MongoDB connection:", error);
  }
}

// Health check function
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await connectToDatabase();
    // Ping the database
    const adminDb = mongoose.connection.db?.admin();
    if (adminDb) {
      await adminDb.ping();
      return true;
    }
    return false;
  } catch (error) {
    // logger.error("Database health check failed:", error);
    return false;
  }
}

// Connection event handlers
mongoose.connection.on("connected", () => {
  // logger.info("Mongoose connected to MongoDB");
});

mongoose.connection.on("error", (error) => {
  // logger.error("Mongoose connection error:", error);
});

mongoose.connection.on("disconnected", () => {
  // logger.info("Mongoose disconnected from MongoDB");
});

// Graceful shutdown
process.on("SIGINT", async () => {
  await closeDatabaseConnection();
  process.exit(0);
});
=======
import mongoose from "mongoose";
import { DatabaseError } from "@/lib/errors/custom-errors";
import { env } from "@/config";

if (!env.MONGODB_URI) {
  throw new Error('Invalid/Missing environment variable: "MONGODB_URI"');
}

const MONGODB_URI = env.MONGODB_URI;

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

// Global cache to prevent multiple connections in development
declare global {
  var mongooseCache: MongooseCache | undefined;
}

let cached = global.mongooseCache;

if (!cached) {
  cached = global.mongooseCache = { conn: null, promise: null };
}

const options = {
  bufferCommands: false,
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 5000,
  socketTimeoutMS: 45000,
  family: 4, // Use IPv4, skip trying IPv6
};

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached!.conn) {
    // logger.info("Using existing MongoDB connection");
    return cached!.conn;
  }

  if (!cached!.promise) {
    cached!.promise = mongoose
      .connect(MONGODB_URI, options)
      .then((mongoose) => {
        // logger.info("Connected to MongoDB with Mongoose");
        return mongoose;
      });
  }

  try {
    cached!.conn = await cached!.promise;
    return cached!.conn;
  } catch (error) {
    cached!.promise = null;
    // logger.error("Failed to connect to MongoDB:", error);
    throw new DatabaseError("Failed to connect to database");
  }
}

export async function closeDatabaseConnection(): Promise<void> {
  try {
    if (cached!.conn) {
      await cached!.conn.disconnect();
      cached!.conn = null;
      cached!.promise = null;
      // logger.info("Disconnected from MongoDB");
    }
  } catch (error) {
    // logger.error("Error closing MongoDB connection:", error);
  }
}

// Health check function
export async function checkDatabaseHealth(): Promise<boolean> {
  try {
    await connectToDatabase();
    // Ping the database
    const adminDb = mongoose.connection.db?.admin();
    if (adminDb) {
      await adminDb.ping();
      return true;
    }
    return false;
  } catch (error) {
    // logger.error("Database health check failed:", error);
    return false;
  }
}

// Connection event handlers
mongoose.connection.on("connected", () => {
  // logger.info("Mongoose connected to MongoDB");
});

mongoose.connection.on("error", (error) => {
  // logger.error("Mongoose connection error:", error);
});

mongoose.connection.on("disconnected", () => {
  // logger.info("Mongoose disconnected from MongoDB");
});

// Graceful shutdown
process.on("SIGINT", async () => {
  await closeDatabaseConnection();
  process.exit(0);
});
>>>>>>> 54145b9488091ca764b0bca51d9d78b43c6f7c1f
