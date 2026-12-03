import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import { GraphWorkspace } from "@/components/graph/graph-workspace";

export default async function GraphPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  return <GraphWorkspace />;
}