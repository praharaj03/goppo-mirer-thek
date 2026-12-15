import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest, type NextFetchEvent } from "next/server";
import { imageOrigin } from "./lib/images";

function secureResponse(request: NextRequest) {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  const dev = process.env.NODE_ENV === "development";
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const domain = key && Buffer.from(key.split("_")[2] || "", "base64").toString().replace(/\$$/, "");
  const clerk = domain && /^[a-z0-9.-]+$/i.test(domain) ? "https://" + domain : "";
  const policy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${imageOrigin} https://i.ytimg.com https://img.clerk.com ${clerk}`,
    "font-src 'self' data:",
    `connect-src 'self' ${clerk} https://clerk-telemetry.com https://*.clerk.accounts.dev https://www.youtube.com https://www.youtube-nocookie.com${dev ? " ws: wss:" : ""}`,
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com https://challenges.cloudflare.com " + clerk,
    "media-src 'self' blob: https://*.acast.com",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self' " + clerk,
    ...(request.nextUrl.protocol === "https:" ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  if(request.nextUrl.pathname.startsWith("/api/"))response.headers.set("Cache-Control","private, no-store");
  return response;
}

export default function proxy(request: NextRequest, event: NextFetchEvent) {
  if (!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || !process.env.CLERK_SECRET_KEY) return secureResponse(request);
  return clerkMiddleware((_auth, req) => secureResponse(req))(request, event);
}
export const config = { matcher: ["/((?!_next/static|_next/image|fonts/|sw\\.js$|offline\\.html$|offline-lake\\.webp$|manifest\\.webmanifest$).*)"] };
