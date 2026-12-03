const BEGINNER_PROMPT = `Explain what this source file does in 2-4 simple sentences for a beginner developer. Mention the main responsibility and how it connects to the rest of an app.`;

export function buildFilePrompt(path: string, code: string): string {
  return `${BEGINNER_PROMPT}\n\nFilename: ${path}\n\n\`\`\`\n${code}\n\`\`\``;
}