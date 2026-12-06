import type { BatchSummaryRequest } from "./types";

export function buildBatchAnalysisPrompt(request: BatchSummaryRequest): string {
  const fileBlocks = request.files
    .map(
      (f) => `### ${f.path}\n\`\`\`\n${f.content.slice(0, 8000)}\n\`\`\``,
    )
    .join("\n\n");

  const pathList = request.files.map((f) => f.path).join("\n");

  return `You are helping beginners understand a GitHub repository. Analyze each file below.

Return ONE JSON object only. No markdown fences, no comments, no trailing commas.

Required shape:
{"files":[{"path":"<exact path>","summary":"string","bullets":["string"],"category":"UI|API|AUTH|STATE|DB|CODE","connections":[{"targetPath":"string","verb":"imports|renders|fetches|authorizes|calls"}],"classes":[{"name":"string","description":"string","calls":["string"]}]}]}

Hard rules:
- "path" must match an input path exactly (see list below).
- Every input file appears exactly once in "files".
- "connections" and "classes" must be arrays (use [] if none).
- "summary": max 40 words. Short and complete — never cut off mid-word.
- "bullets": exactly 2 strings, each under 12 words.
- "connections": at most 6 entries; "classes": at most 4 entries.
- Verbs must be one of: imports, renders, fetches, authorizes, calls.

Input paths (use exactly):
${pathList}

Files:
${fileBlocks}`;
}

export function buildMergeChunkPrompt(path: string, chunkSummaries: string[]): string {
  return `Merge these partial summaries of ${path} into one beginner-friendly paragraph (2-4 sentences).

Return strict JSON only matching {"summary":"..."} — no markdown fences or extra text.

Chunks:
${chunkSummaries.map((c, i) => `${i + 1}. ${c}`).join("\n")}`;
}