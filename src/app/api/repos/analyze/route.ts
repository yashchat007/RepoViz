import { NextResponse } from "next/server";

import { analyzeRepository } from "@server/pipeline/analyze-repo";
import { formatAnalyzeStreamError } from "@server/lib/analyze-stream-error";

export const runtime = "nodejs";
export const maxDuration = 120;

const DEFAULT_REPO = "https://github.com/yashchat007/graphite";

export async function POST(request: Request) {
  let repoUrl = DEFAULT_REPO;

  try {
    const body = (await request.json()) as { repoUrl?: string };
    if (body.repoUrl?.trim()) {
      repoUrl = body.repoUrl.trim();
    }
  } catch {
    /* use default */
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const write = (payload: unknown) => {
        controller.enqueue(encoder.encode(`${JSON.stringify(payload)}\n`));
      };

      try {
        for await (const event of analyzeRepository(repoUrl)) {
          write(event);
        }
      } catch (e) {
        console.error("[repoviz] /api/repos/analyze pipeline error", e);
        const payload = formatAnalyzeStreamError(e);
        write(payload);
      }

      controller.close();
    },
  });

  return new NextResponse(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}