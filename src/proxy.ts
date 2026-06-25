import { NextResponse, type NextRequest } from "next/server";

const protectedRoutes = [
  "/journal",
  "/timeline",
  "/calendar",
  "/recap",
  "/reminders",
  "/settings",
];

export function proxy(request: NextRequest) {
  const isProtected = protectedRoutes.some((route) =>
    request.nextUrl.pathname.startsWith(route),
  );

  if (!isProtected) return NextResponse.next();

  const hasSession =
    request.cookies.has("authjs.session-token") ||
    request.cookies.has("__Secure-authjs.session-token");

  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/sign-in";
    url.searchParams.set("callbackUrl", request.nextUrl.pathname);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/journal/:path*",
    "/timeline/:path*",
    "/calendar/:path*",
    "/recap/:path*",
    "/reminders/:path*",
    "/settings/:path*",
  ],
};
