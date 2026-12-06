export const REPO_PATH_EXCLUSION_RULES = [
  "Directories: node_modules, .git, dist, build, .next, out, coverage, vendor, __pycache__, .turbo, .vercel",
  "Lockfiles: package-lock.json, yarn.lock, pnpm-lock.yaml, Cargo.lock, poetry.lock",
  "Minified assets: *.min.js, *.min.css",
  "Binary / media extensions (png, pdf, zip, fonts, video, etc.)",
  "Blob size over 400KB",
  "Only text-like extensions (ts, tsx, js, py, go, md, json, yaml, …)",
] as const;

const SKIP_DIR_SEGMENTS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  "out",
  "coverage",
  "vendor",
  "__pycache__",
  ".turbo",
  ".vercel",
]);

const SKIP_FILE_RE =
  /(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|Cargo\.lock|poetry\.lock|\.min\.(js|css))$/i;

const BINARY_EXT_RE =
  /\.(png|jpe?g|gif|webp|svg|ico|pdf|zip|tar|gz|woff2?|ttf|eot|mp4|mp3|exe|dll|so|dylib|bin|dat|sqlite|db)$/i;

export function shouldIncludeRepoPath(path: string, size?: number): boolean {
  const normalized = path.replace(/^\//, "");
  const segments = normalized.split("/");

  for (const seg of segments) {
    if (SKIP_DIR_SEGMENTS.has(seg)) return false;
  }

  if (SKIP_FILE_RE.test(normalized)) return false;
  if (BINARY_EXT_RE.test(normalized)) return false;
  if (size !== undefined && size > 400_000) return false;

  return /\.(tsx?|jsx?|mjs|cjs|py|go|rs|java|rb|php|vue|svelte|md|json|yaml|yml|toml|sql|sh)$/i.test(
    normalized,
  );
}