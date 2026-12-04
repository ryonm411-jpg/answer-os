/** Display name and model family for an AI provider. */
export interface ProviderMetricItem {
  name: string;
  model: string;
}

/** Display names for AIProvider enum values. Safe to import in client components. */
export const PROVIDER_ITEMS: Record<string, ProviderMetricItem> = {
  OPENAI: { name: "ChatGPT", model: "OpenAI" },
  ANTHROPIC: { name: "Claude", model: "Anthropic" },
  GEMINI: { name: "Gemini", model: "Google" },
  PERPLEXITY: { name: "Perplexity", model: "Sonar" },
  GROQ: { name: "Groq LPU", model: "Llama 3.3 70B" },
  NVIDIA: { name: "NVIDIA NIM", model: "Enterprise NIM" },
  OPENROUTER: { name: "OpenRouter", model: "Free Pool" },
};
