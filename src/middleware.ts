import { NextResponse, type NextRequest } from "next/server";

const STATIC_EXT_RE = /\.[a-zA-Z0-9]+$/;

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname !== "/" &&
    !pathname.endsWith("/") &&
    !STATIC_EXT_RE.test(pathname) &&
    !pathname.startsWith("/api/") &&
    !pathname.startsWith("/_next/") &&
    !pathname.startsWith("/media/")
  ) {
    const target = `${request.nextUrl.origin}${pathname}/${request.nextUrl.search}`;
    return NextResponse.redirect(target, 308);
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|media/|api/).*)",
  ],
};
