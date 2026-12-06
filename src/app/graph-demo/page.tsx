import { notFound } from "next/navigation";

import { GraphDemoClient } from "./graph-demo-client";

export const dynamic = "force-dynamic";

export default function GraphDemoPage() {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_SHOW_DESIGN_PREVIEW !== "true"
  ) {
    notFound();
  }

  return <GraphDemoClient />;
}