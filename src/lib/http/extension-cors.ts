import { NextResponse } from "next/server";

function originFor(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || !origin.startsWith("chrome-extension://")) return null;
  const allowedOrigins = (process.env.VISIONARY_EXTENSION_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const isDevelopmentExtension = process.env.NODE_ENV !== "production" && /^chrome-extension:\/\/[a-p]{32}$/.test(origin);
  return isDevelopmentExtension || allowedOrigins.includes(origin) ? origin : null;
}

export function extensionCorsHeaders(request: Request) {
  const headers = new Headers();
  const origin = originFor(request);
  if (!origin) return headers;
  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Authorization, Content-Type");
  headers.set("Access-Control-Max-Age", "600");
  headers.set("Vary", "Origin");
  return headers;
}

export function extensionCorsJson(request: Request, body: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  extensionCorsHeaders(request).forEach((value, key) => headers.set(key, value));
  return NextResponse.json(body, { ...init, headers });
}

export function extensionCorsOptions(request: Request) {
  return new Response(null, { status: 204, headers: extensionCorsHeaders(request) });
}
