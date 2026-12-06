import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/design-preview",
  "/loading-preview",
  "/graph-demo",
  /**
   * Analysis uses optional Clerk auth inside the handler (GitHub OAuth).
   * Do not run auth.protect() here — Clerk rewrites unauthenticated API calls
   * to an HTML 404 page, which breaks the NDJSON client parser.
   */
  "/api/repos/analyze",
]);

export default clerkMiddleware(async (auth, req) => {
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};