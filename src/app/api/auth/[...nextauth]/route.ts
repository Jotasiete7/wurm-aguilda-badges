import { NextRequest } from "next/server";
import { handlers, consumeLastAuthDiagReason } from "@/auth";

export const runtime = 'edge';

const isDev = process.env.NODE_ENV === 'development';

async function withDiagRedirect(req: NextRequest, handler: (r: NextRequest) => Promise<Response>) {
  consumeLastAuthDiagReason(); // clear stale state before handling
  const res = await handler(req);
  const diag = consumeLastAuthDiagReason();

  // Only expose diagnostic reason query parameter in local development
  if (isDev && diag && res.status >= 300 && res.status < 400) {
    const location = res.headers.get("Location");
    if (location && location.includes("/auth-error")) {
      const url = new URL(location, req.url);
      url.searchParams.set("reason", diag);
      const headers = new Headers(res.headers);
      headers.set("Location", url.toString());
      return new Response(res.body, { status: res.status, headers });
    }
  }
  return res;
}

export async function GET(req: NextRequest) {
  let targetReq = req;
  const url = new URL(req.url);
  const iss = url.searchParams.get("iss");

  // Discord RFC 9207 compatibility for next-auth@5.0.0-beta.31
  if (
    url.pathname.endsWith("/callback/discord") &&
    iss &&
    (iss === "https://discord.com" || iss.startsWith("https://discord.com/"))
  ) {
    url.searchParams.delete("iss");
    targetReq = new NextRequest(url.toString(), {
      method: req.method,
      headers: req.headers,
    });
  }

  return withDiagRedirect(targetReq, handlers.GET);
}

export async function POST(req: NextRequest) {
  return withDiagRedirect(req, handlers.POST);
}
