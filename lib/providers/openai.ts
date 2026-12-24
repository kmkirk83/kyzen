import { createCompatProvider, engineConfig } from "./engines";

/** OpenAI engine; legacy OPENAI_* slots pointed at Gemini/Groq/etc. are
 * attributed to those engines instead (see engines.ts). */
export const openaiProvider = createCompatProvider(engineConfig("openai")!);
