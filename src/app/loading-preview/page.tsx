import { notFound } from "next/navigation";

import { LoadingPreviewClient } from "./loading-preview-client";

export const dynamic = "force-dynamic";

export default function LoadingPreviewPage() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_SHOW_DESIGN_PREVIEW !== "true"
  ) {
    notFound();
  }

  return <LoadingPreviewClient />;
}