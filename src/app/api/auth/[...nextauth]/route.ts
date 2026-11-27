import { NextRequest } from "next/server";
import { handlers, consumeLastAuthDiagReason } from "@/auth";

export const runtime = 'edge';

async function withDiagRedirect(req: NextRequest, handler: (r: NextRequest) => Promise<Response>) {
  consumeLastAuthDiagReason(); // clear stale state before handling
  const res = await handler(req);
  const diag = consumeLastAuthDiagReason();

  if (diag && res.status >= 300 && res.status < 400) {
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
  return withDiagRedirect(req, handlers.GET);
}

export async function POST(req: NextRequest) {
  return withDiagRedirect(req, handlers.POST);
}
