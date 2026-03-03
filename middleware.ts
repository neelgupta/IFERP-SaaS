import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { authMiddleware } from "./lib/auth-middleware";
import { SECURITY_HEADERS, getHSTSHeader } from "./lib/security-headers";

const DEMO_MODE = process.env.DEMO_MODE === "true";

export async function middleware(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const host = request.headers.get("host") || "";
  const pathname = request.nextUrl.pathname;
  requestHeaders.set("x-url", request.nextUrl.href);
  requestHeaders.set("x-pathname", pathname);

  // Skip for static assets
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/api/public") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Skip for internal API
  if (pathname.startsWith("/api/internal/resolve-domain")) {
    return NextResponse.next();
  }

  // Detect v0 preview environment - includes sandbox environments where fetch fails
  const isV0Preview =
    host.includes("vusercontent.net") ||
    host.includes("v0.dev") ||
    host.includes("vercel.app") ||
    host.includes("localhost") ||
    host.includes("127.0.0.1") ||
    process.env.VERCEL_ENV === "preview" ||
    typeof globalThis.EdgeRuntime !== "undefined";

  const applySecurityToResponse = (response: NextResponse): NextResponse => {
    // Apply standard security headers
    Object.entries(SECURITY_HEADERS).forEach(([key, value]) => {
      response.headers.set(key, value);
    });

    // Apply HSTS in production (not in preview)
    if (process.env.NODE_ENV === "production" && !isV0Preview) {
      response.headers.set("Strict-Transport-Security", getHSTSHeader());
    }

    return response;
  };

  if (DEMO_MODE || isV0Preview) {
    requestHeaders.set("x-tenant-id", "default-org-id");
    requestHeaders.set("x-organization-id", "default-org-id");
    requestHeaders.set("x-organization-slug", "default");

    const authResponse = await authMiddleware(request);
    if (authResponse) {
      return applySecurityToResponse(authResponse);
    }

    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
    return applySecurityToResponse(response);
  }

  // Check if this is a custom domain (not platform subdomain)
  const platformDomain = process.env.NEXT_PUBLIC_PLATFORM_DOMAIN || "iferp.ai"; // Changed default from "platform.com" to "iferp.ai"
  const isSubdomainAccess =
    host.endsWith(`.${platformDomain}`) || host === platformDomain;
  const isLocalhost = host.includes("localhost") || host.includes("127.0.0.1");

  // Skip custom domain resolution for v0 preview and localhost environments
  if (!isLocalhost && !isSubdomainAccess && !isV0Preview) {
    try {
      const baseUrl = request.nextUrl.origin;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const resolveResponse = await fetch(
        `${baseUrl}/api/internal/resolve-domain?domain=${encodeURIComponent(host)}`,
        {
          headers: {
            "x-internal-request": "true",
          },
          signal: controller.signal,
        },
      );
      clearTimeout(timeoutId);

      if (resolveResponse.ok) {
        const data = await resolveResponse.json();

        if (data.found && data.verified) {
          requestHeaders.set("x-tenant-id", data.organizationId);
          requestHeaders.set("x-organization-id", data.organizationId);
          requestHeaders.set("x-organization-slug", data.organizationSlug);
          requestHeaders.set("x-custom-domain", host);
          requestHeaders.set("x-is-custom-domain", "true");

          const authResponse = await authMiddleware(request);
          if (authResponse) {
            authResponse.headers.set("x-tenant-id", data.organizationId);
            authResponse.headers.set("x-organization-id", data.organizationId);
            return applySecurityToResponse(authResponse);
          }

          const response = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });
          return applySecurityToResponse(response);
        }
      }
    } catch (error) {
      if (!isV0Preview) {
        console.error("[Middleware] Custom domain resolution error:", error);
      }
    }
  }

  // Get subdomain from host
  const subdomain = host.split(".")[0];

  // Skip middleware for localhost and main domain
  if (isLocalhost || subdomain === "www") {
    requestHeaders.set("x-organization-slug", "default");

    const authResponse = await authMiddleware(request);
    if (authResponse) {
      return applySecurityToResponse(authResponse);
    }

    const response = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });
    return applySecurityToResponse(response);
  }

  if (isSubdomainAccess && !DEMO_MODE && !isV0Preview) {
    try {
      const baseUrl = request.nextUrl.origin;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 2000);

      const resolveResponse = await fetch(
        `${baseUrl}/api/internal/resolve-domain?subdomain=${encodeURIComponent(subdomain)}`,
        {
          headers: {
            "x-internal-request": "true",
          },
          signal: controller.signal,
        },
      );
      clearTimeout(timeoutId);

      if (resolveResponse.ok) {
        const data = await resolveResponse.json();

        if (data.primaryDomain && !pathname.startsWith("/admin")) {
          return NextResponse.redirect(
            `https://${data.primaryDomain}${pathname}${request.nextUrl.search}`,
            {
              status: 301,
            },
          );
        }

        if (data.found && data.organizationId) {
          requestHeaders.set("x-tenant-id", data.organizationId);
          requestHeaders.set("x-organization-id", data.organizationId);
          requestHeaders.set(
            "x-organization-slug",
            data.organizationSlug || subdomain,
          );
          requestHeaders.set("x-is-subdomain", "true");

          const authResponse = await authMiddleware(request);
          if (authResponse) {
            return applySecurityToResponse(authResponse);
          }

          const response = NextResponse.next({
            request: {
              headers: requestHeaders,
            },
          });
          return applySecurityToResponse(response);
        }
      }
    } catch (error) {
      console.error("[Middleware] Subdomain resolution error:", error);
    }
  }

  // Fallback: Set organization context in headers
  requestHeaders.set("x-organization-slug", subdomain);

  const authResponse = await authMiddleware(request);
  if (authResponse) {
    return applySecurityToResponse(authResponse);
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  return applySecurityToResponse(response);
}

export const config = {
  matcher: [
    "/((?!api/public|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
