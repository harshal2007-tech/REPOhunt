import { NextResponse, type NextRequest } from "next/server";

/**
 * Sets a strict, per-request Content-Security-Policy with a nonce. Next.js reads the
 * nonce from the request header and applies it to its own scripts automatically.
 *
 * Every page (including RSC prefetches and requests carrying client-supplied
 * prefetch headers) receives a policy; only immutable static assets are skipped.
 */
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    // No inline event handlers (onclick="…") anywhere; scripts remain nonce-only.
    "script-src-attr 'none'",
    // Inline style attributes (used for small accent colours) are low-risk; scripts stay nonce-only.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${isDev ? " ws: wss:" : ""}`,
    "media-src 'self'",
    "object-src 'none'",
    "frame-src 'none'",
    "worker-src 'self'",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(process.env.VERCEL === "1" && !isDev ? ["upgrade-insecure-requests"] : []),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|favicon.ico|icon.svg|icon-192.png|icon-512.png|apple-touch-icon.png|og.jpg|twitter.jpg|llms.txt|manifest.webmanifest).*)",
    },
  ],
};
