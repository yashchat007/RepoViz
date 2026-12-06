import { getAppConfig } from "./env";

let logged = false;

/** Log configuration presence once at server boot (never log secret values). */
export function logStartupConfig(): void {
  if (logged) return;
  logged = true;

  const c = getAppConfig();
  const line = {
    repoviz_startup: {
      clerk: c.clerk.configured,
      upstash: c.upstash.configured,
      groq: c.groq.configured,
      gemini: c.gemini.configured,
      maxSourceFiles: c.limits.maxSourceFiles,
      nodeEnv: process.env.NODE_ENV ?? "development",
    },
  };
  console.log(JSON.stringify(line));
}