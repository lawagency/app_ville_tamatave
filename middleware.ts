import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Protège les URLs /admin contre les agents de terrain
  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get("token")?.value;
    const userStr = request.cookies.get("user")?.value;

    if (token && userStr) {
      try {
        const user = JSON.parse(userStr);
        const role = user.role;

        if (
          role === "agent_police" ||
          role === "agent_controle_municipal"
        ) {
          return NextResponse.redirect(new URL("/agent/profil", request.url));
        }
      } catch {
        // Si le cookie user est invalide, on laisse passer (redirection gérée côté client)
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
