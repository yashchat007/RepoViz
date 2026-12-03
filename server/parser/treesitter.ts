/**
 * tree-sitter integration (web-tree-sitter).
 * TODO: Load WASM grammar per language, extract classes/functions for Layer 2 graphs.
 */

export interface ParsedSymbol {
  name: string;
  kind: "class" | "function" | "interface" | "type" | "unknown";
  startLine: number;
  endLine: number;
}

export interface ParseFileResult {
  path: string;
  language: string;
  symbols: ParsedSymbol[];
  parseError?: string;
}

export interface TreeSitterParserOptions {
  /** When true, dynamically import web-tree-sitter (not run at build time). */
  loadWasm?: boolean;
}

export class TreeSitterNotReadyError extends Error {
  constructor() {
    super(
      "tree-sitter parser is stubbed — implement WASM init and grammar loading",
    );
    this.name = "TreeSitterNotReadyError";
  }
}

/** Stub: returns empty symbols until WASM + grammars are wired. */
export async function parseSourceFile(
  path: string,
  _content: string,
  _options?: TreeSitterParserOptions,
): Promise<ParseFileResult> {
  const language = guessLanguageFromPath(path);

  // TODO: const Parser = await import('web-tree-sitter'); await Parser.init(); ...
  void _options;

  return {
    path,
    language,
    symbols: [],
    parseError:
      "Parser not initialized (stub). See server/parser/treesitter.ts.",
  };
}

export function guessLanguageFromPath(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    ts: "typescript",
    tsx: "tsx",
    js: "javascript",
    jsx: "jsx",
    py: "python",
    go: "go",
    rs: "rust",
    java: "java",
    rb: "ruby",
    cpp: "cpp",
    c: "c",
    cs: "csharp",
  };
  return map[ext] ?? "unknown";
}