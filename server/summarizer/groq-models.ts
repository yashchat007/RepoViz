import { DEFAULT_GROQ_MODELS } from "./constants";

const QWEN_ALIASES = [
  "qwen/qwen3.8-27b",
  "qwen/qwen3-32b",
  "qwen/qwen3-8-27b",
] as const;

type ModelsListResponse = {
  data?: { id: string }[];
};

let catalogCache: { ids: Set<string>; fetchedAt: number } | null = null;
const CATALOG_TTL_MS = 60 * 60 * 1000;

export async function fetchGroqModelCatalog(apiKey: string): Promise<Set<string>> {
  const now = Date.now();
  if (catalogCache && now - catalogCache.fetchedAt < CATALOG_TTL_MS) {
    return catalogCache.ids;
  }

  try {
    const res = await fetch("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) {
      return new Set();
    }
    const body = (await res.json()) as ModelsListResponse;
    const ids = new Set((body.data ?? []).map((m) => m.id));
    catalogCache = { ids, fetchedAt: now };
    return ids;
  } catch {
    return new Set();
  }
}

export function resolveQwenModelId(catalog: Set<string>): string {
  for (const id of QWEN_ALIASES) {
    if (catalog.has(id)) return id;
  }
  return QWEN_ALIASES[0]!;
}

/** Filter configured models to those present on Groq; swap qwen alias when needed. */
export async function resolveGroqModelList(
  apiKey: string,
  configured: string[],
): Promise<string[]> {
  const catalog = await fetchGroqModelCatalog(apiKey);
  const base =
    configured.length > 0 ? [...configured] : [...DEFAULT_GROQ_MODELS];

  const out: string[] = [];
  for (const model of base) {
    if (catalog.size === 0) {
      out.push(model === "qwen/qwen3-32b" ? resolveQwenModelId(catalog) : model);
      continue;
    }
    if (catalog.has(model)) {
      out.push(model);
      continue;
    }
    if (model === "qwen/qwen3-32b" || model.includes("qwen")) {
      const qwen = resolveQwenModelId(catalog);
      if (catalog.has(qwen)) out.push(qwen);
      continue;
    }
    console.warn("[repoviz] Groq model not in catalog; skipping", { model });
  }

  const unique = [...new Set(out)];
  if (unique.length === 0) {
    return [...DEFAULT_GROQ_MODELS];
  }
  return unique;
}

export function isGroqModelNotFound(status: number, message: string): boolean {
  if (status === 404) return true;
  const m = message.toLowerCase();
  return m.includes("model_not_found") || m.includes("does not exist");
}