import mongoose from "mongoose";
mongoose.set("transactionAsyncLocalStorage",true);
declare global { var gmtMongo: { connection: typeof mongoose | null; promise: Promise<typeof mongoose> | null } | undefined }
export async function connectDB() {
  if (!process.env.MONGODB_URI) throw new Error("MongoDB is not configured. Set MONGODB_URI in .env.local.");
  const cache = global.gmtMongo ??= { connection: null, promise: null };
  if (cache.connection?.connection.readyState===1) return cache.connection;
  if(cache.connection){cache.connection=null;cache.promise=null}
  cache.promise ??= mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000, maxPoolSize: 10 });
  try { cache.connection = await cache.promise; return cache.connection; } catch (error) { cache.promise = null; throw error; }
}
