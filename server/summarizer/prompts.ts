import type { BatchSummaryRequest } from "./types";

export function buildBatchAnalysisPrompt(request: BatchSummaryRequest): string {
  const fileBlocks = request.files
    .map(
      (f) => `### ${f.path}\n\`\`\`\n${f.content.slice(0, 8000)}\n\`\`\``,
    )
    .join("\n\n");

  return `You are helping beginners understand a GitHub repository. Analyze each file below.

Return strict JSON only that matches the provided response schema. No markdown fences, no prose before or after the JSON, no comments, and no trailing commas.

Schema (for reference):
{
  "files": [
    {
      "path": "string (exact path from input)",
      "summary": "2-4 beginner-friendly sentences",
      "bullets": ["what it does 1", "what it does 2"],
      "category": "short tag like UI, API, AUTH, STATE, DB",
      "connections": [{ "targetPath": "other/file.ts", "verb": "imports|renders|fetches|authorizes|calls" }],
      "classes": [{ "name": "ClassName", "description": "one line", "calls": ["OtherClass"] }]
    }
  ]
}

Rules:
- Output must be one complete JSON object; never truncate strings mid-field.
- Include every input file exactly once in "files".
- Use only target paths that appear in this batch or plausible repo-relative paths.
- Verb labels must be one of: imports, renders, fetches, authorizes, calls.
- Keep class names aligned with code when possible.

Files:
${fileBlocks}`;
}

export function buildMergeChunkPrompt(path: string, chunkSummaries: string[]): string {
  return `Merge these partial summaries of ${path} into one beginner-friendly paragraph (2-4 sentences).

Return strict JSON only matching {"summary":"..."} — no markdown fences or extra text.

Chunks:
${chunkSummaries.map((c, i) => `${i + 1}. ${c}`).join("\n")}`;
}