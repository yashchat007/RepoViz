import type { CondensedFile, SourceFileInput } from "./types";

/** Approximate token budget before chunking (chars as proxy). */
export const MAX_CHARS_PER_FILE = 12_000;
export const HEAD_TAIL_LINES = 40;

const IMPORT_EXPORT_RE =
  /^(import\s.+|export\s.+|from\s.+)/gm;

/**
 * Condenses large files: signatures/imports/exports plus head/tail samples.
 * TODO: language-aware condensation via tree-sitter in Phase 2.
 */
export function condenseFileContent(input: SourceFileInput): CondensedFile {
  const { content } = input;

  if (content.length <= MAX_CHARS_PER_FILE) {
    return {
      path: input.path,
      contentSha: input.contentSha,
      condensed: content,
      wasCondensed: false,
      wasChunked: false,
    };
  }

  const lines = content.split("\n");
  const signatureLines = content.match(IMPORT_EXPORT_RE) ?? [];
  const head = lines.slice(0, HEAD_TAIL_LINES).join("\n");
  const tail = lines.slice(-HEAD_TAIL_LINES).join("\n");

  const condensed = [
    `// File: ${input.path} (condensed)`,
    "// --- imports / exports ---",
    ...signatureLines.slice(0, 80),
    "// --- head ---",
    head,
    "// --- tail ---",
    tail,
  ].join("\n");

  const stillTooLarge = condensed.length > MAX_CHARS_PER_FILE;

  return {
    path: input.path,
    contentSha: input.contentSha,
    condensed: stillTooLarge
      ? condensed.slice(0, MAX_CHARS_PER_FILE)
      : condensed,
    wasCondensed: true,
    wasChunked: stillTooLarge,
  };
}

/** Split content on blank-line boundaries for map-reduce chunking. */
export function splitIntoChunks(text: string, maxChunkChars: number): string[] {
  if (text.length <= maxChunkChars) {
    return [text];
  }

  const paragraphs = text.split(/\n\n+/);
  const chunks: string[] = [];
  let current = "";

  for (const para of paragraphs) {
    const candidate = current ? `${current}\n\n${para}` : para;
    if (candidate.length > maxChunkChars && current) {
      chunks.push(current);
      current = para;
    } else {
      current = candidate;
    }
  }

  if (current) {
    chunks.push(current);
  }

  return chunks.length > 0 ? chunks : [text.slice(0, maxChunkChars)];
}