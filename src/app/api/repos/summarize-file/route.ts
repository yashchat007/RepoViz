import { NextResponse } from "next/server";
import { z } from "zod";

import { summarizeSingleRepoFile } from "@server/pipeline/summarize-single-file";
import { buildPartialFileFromAnalysis } from "@server/pipeline/build-graph";
import { isToolingRepoPath } from "@shared/repo-paths";
import { githubRepoUrlSchema } from "@shared/validation/analyze";

const bodySchema = z.object({
  repoUrl: githubRepoUrlSchema,
  path: z.string().min(1),
});

export const maxDuration = 60;

export async function POST(request: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json(
      { code: "INVALID_BODY", message: "Expected repoUrl and path." },
      { status: 400 },
    );
  }

  try {
    const { analysis, file, allPaths, summarized } = await summarizeSingleRepoFile(
      body.repoUrl,
      body.path,
    );
    const partial = buildPartialFileFromAnalysis(file, analysis, {
      isToolingPath: isToolingRepoPath,
      allPaths,
    });
    return NextResponse.json({
      summarized,
      node: partial.node,
      inspector: partial.inspector,
    });
  } catch (e) {
    const code = typeof e === "object" && e && "code" in e ? String((e as { code: string }).code) : "SUMMARIZE_FAILED";
    const message = e instanceof Error ? e.message : "Summarize failed";
    return NextResponse.json({ code, message }, { status: code === "NOT_MAPPED" ? 404 : 500 });
  }
}