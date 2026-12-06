import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { logStartupConfig } from "@server/config/startup-log";
import { analyzeRepository } from "@server/pipeline/analyze-repo";
import { checkAnalyzeRateLimit } from "@server/rate-limit/analyze-ip";
import { formatAnalyzeStreamError } from "@server/lib/analyze-stream-error";
import {
  analyzeRequestBodySchema,
  normalizeGithubRepoUrl,
} from "@shared/validation/analyze";

export const runtime = "nodejs";
export const maxDuration = 300;

const DEFAULT_REPO = "https://github.com/yashchat007/graphite";

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() ?? "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}

export async function POST(request: Request) {
  logStartupConfig();

  const { userId } = await auth();
  const ip = clientIp(request);
  const rateKey = userId ?? ip;

  const rate = await checkAnalyzeRateLimit(rateKey, Boolean(userId));
  if (!rate.allowed) {
    return NextResponse.json(
      {
        error: rate.message,
        code: "ANALYZE_RATE_LIMIT",
        retryAfterSeconds: rate.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(rate.retryAfterSeconds),
        },
      },
    );
  }

  let repoUrl = DEFAULT_REPO;

  try {
    const raw = (await request.json()) as unknown;
    const parsed = analyzeRequestBodySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.errors[0]?.message ?? "Invalid request body",
          code: "INVALID_BODY",
        },
        { status: 400 },
      );
    }
    if (parsed.data.repoUrl) {
      repoUrl = normalizeGithubRepoUrl(parsed.data.repoUrl);
    }
  } catch {
    /* empty body → default demo repo */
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
      "X-RateLimit-Remaining": String(rate.remaining),
    },
  });
}