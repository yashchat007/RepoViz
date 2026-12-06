export type FileFlowRole =
  | "entry"
  | "ui"
  | "hook"
  | "client"
  | "api"
  | "data"
  | "other";

/** Lower layer index = further left in the LR flow. */
const ROLE_LAYER: Record<FileFlowRole, number> = {
  entry: 0,
  ui: 1,
  hook: 2,
  client: 3,
  api: 4,
  data: 5,
  other: 3,
};

export function inferFileFlowRole(path: string, category?: string): FileFlowRole {
  const lower = path.toLowerCase();
  const cat = (category ?? "").toUpperCase();

  if (
    /(^|\/)app\/.*page\.(tsx|jsx|ts|js)$/.test(lower) ||
    /(^|\/)pages\//.test(lower) ||
    /(^|\/)main\.(tsx|jsx|ts|js)$/.test(lower) ||
    /(^|\/)index\.(tsx|jsx)$/.test(lower) ||
    cat === "UI" && /app\.(tsx|jsx)$/.test(lower.split("/").pop() ?? "")
  ) {
    return "entry";
  }

  if (cat === "DB" || /(prisma|schema|migrations|drizzle)/.test(lower)) {
    return "data";
  }

  if (
    cat === "API" ||
    /(^|\/)api\//.test(lower) ||
    /route\.(ts|js)$/.test(lower) ||
    /(^|\/)server\//.test(lower) ||
    /middleware\.(ts|js)$/.test(lower)
  ) {
    return "api";
  }

  if (cat === "STATE" || /hooks?\//.test(lower) || /use[A-Z][a-zA-Z]+\.(tsx|ts)$/.test(path)) {
    return "hook";
  }

  if (
    /(^|\/)components\//.test(lower) ||
    lower.endsWith(".tsx") ||
    cat === "UI"
  ) {
    return "ui";
  }

  if (
    /(lib|utils|services|clients|store)\//.test(lower) ||
    cat === "CODE"
  ) {
    return "client";
  }

  return "other";
}

export function flowRoleLayer(role: FileFlowRole): number {
  return ROLE_LAYER[role];
}

export function folderClusterKey(path: string): string {
  const parts = path.split("/").filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "root";
  if (parts[0] === "src" && parts.length >= 2) {
    return `src/${parts[1]}`;
  }
  return parts[0] ?? "root";
}