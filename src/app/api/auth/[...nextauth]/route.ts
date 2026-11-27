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
  let targetReq = req;
  const url = new URL(req.url);
  const iss = url.searchParams.get("iss");

  // Discord rolled out RFC 9207 (`iss` query param on OAuth2 callbacks),
  // while next-auth@5.0.0-beta.31 defaults Discord's issuer to "https://authjs.dev",
  // causing oauth4webapi validateAuthResponse() to throw `unexpected "iss" parameter`.
  // Verify `iss` is genuinely Discord's origin, then strip it before passing to Auth.js.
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
