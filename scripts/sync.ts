import { syncYouTube } from "../src/lib/youtube";
import mongoose from "mongoose";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
if(existsSync(".env.local"))loadEnvFile(".env.local");
try {const result=await syncYouTube(process.argv.includes("--incremental")?"incremental":"full");console.log("Synchronization complete:",result);}catch(error){console.error(error instanceof Error?error.message:"Synchronization failed.");process.exitCode=1;}finally{await mongoose.disconnect();}
