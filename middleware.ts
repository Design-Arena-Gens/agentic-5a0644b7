import { withAuth } from "next-auth/middleware";
import type { NextRequestWithAuth } from "next-auth/middleware";

export default withAuth(
  function middleware(req: NextRequestWithAuth) {
    if (req.nextUrl.pathname.startsWith("/dashboard")) {
      const role = req.nextauth.token?.role as string | undefined;
      if (!role) {
        return new Response("No autorizado", { status: 401 });
      }
    }
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token
    }
  }
);

export const config = {
  matcher: ["/dashboard/:path*", "/orders/:path*", "/inventory/:path*", "/alerts/:path*", "/compliance/:path*"]
};
