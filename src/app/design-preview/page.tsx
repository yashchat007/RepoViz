import { notFound } from "next/navigation";

import { GraphWorkspace } from "@/components/graph/graph-workspace";

export const dynamic = "force-dynamic";

/** Design QA only — set NEXT_PUBLIC_SHOW_DESIGN_PREVIEW=true locally. */
export default function DesignPreviewPage() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_SHOW_DESIGN_PREVIEW !== "true"
  ) {
    notFound();
  }

  return <GraphWorkspace />;
}