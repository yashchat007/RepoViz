import { LLM_REQUEST_TIMEOUT_MS } from "./constants";

export class LlmRequestTimeoutError extends Error {
  constructor(message = "LLM request timed out") {
    super(message);
    this.name = "LlmRequestTimeoutError";
  }
}

export async function fetchWithLlmTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = LLM_REQUEST_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") {
      throw new LlmRequestTimeoutError();
    }
    throw e;
  } finally {
    clearTimeout(timeoutId);
  }
}