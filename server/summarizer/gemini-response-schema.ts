/** Google Generative Language API JSON schema (OpenAPI 3 subset, upper-case types). */

export const GEMINI_BATCH_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    files: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          path: { type: "STRING" },
          summary: { type: "STRING" },
          bullets: { type: "ARRAY", items: { type: "STRING" } },
          category: { type: "STRING" },
          connections: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                targetPath: { type: "STRING" },
                verb: { type: "STRING" },
              },
              required: ["targetPath", "verb"],
            },
          },
          classes: {
            type: "ARRAY",
            items: {
              type: "OBJECT",
              properties: {
                name: { type: "STRING" },
                description: { type: "STRING" },
                calls: { type: "ARRAY", items: { type: "STRING" } },
              },
              required: ["name", "description", "calls"],
            },
          },
        },
        required: ["path", "summary", "bullets", "category", "connections", "classes"],
      },
    },
  },
  required: ["files"],
} as const;

export const GEMINI_MERGE_SUMMARY_SCHEMA = {
  type: "OBJECT",
  properties: {
    summary: { type: "STRING" },
  },
  required: ["summary"],
} as const;