import app from "./app.js";
import mongoose from "mongoose";
import { connectRedis, disconnectRedis } from "./redis/client.js";
//db connection

const connectDb = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connection successful");
  } catch (err) {
    console.error("Couldn't connect to MongoDB");
    console.error(err);
    process.exit(1);
  }

  // Redis is optional: never block or fail startup if it is unavailable.
  try {
    await connectRedis();
  } catch (err) {
    console.error("[redis] startup error; continuing without cache", err?.message || err);
  }
};

const port = process.env.PORT || 5000;
const host = "0.0.0.0";

const server = app.listen(port, host, () => {
  console.log(`server initiated at ${host}:${port}`);
  connectDb();
});

const shutdown = async (signal) => {
  console.log(`${signal} received, shutting down`);
  try {
    await disconnectRedis();
  } finally {
    server.close(() => process.exit(0));
    // Fallback in case server.close hangs
    setTimeout(() => process.exit(0), 5000).unref();
  }
};

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
