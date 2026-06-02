import { auth } from "@/lib/auth/server";
import { NextRequest } from "next/server";

const authMiddleware = auth.middleware({
  loginUrl: "/login",
});

export default function proxy(request: NextRequest) {
  if (request.headers.has("Next-Action")) {
    return;
  }

  return authMiddleware(request);
}

export const config = {
  matcher: [
    "/inbox",
    "/today",
    "/upcoming",
    "/labels/:path*",
    "/filters/:path*",
    "/search",
    "/projects/:path*",
  ],
};
