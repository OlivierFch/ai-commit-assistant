type Provider = "openai" | "azure" | "http";

type CommitType =
  "feat" | "fix" | "docs" | "style" | "refactor"
  | "test" | "chore" | "perf" | "build" | "ci";

interface MessageContent {
    role: "system" | "user" | "assistant",
    content: string
}[]

interface AIConfig {
  provider: Provider;
  model: string;
  endpoint: string;
  apiKey?: string;
  language: string;
  conventional: boolean;
  emoji: boolean;
  type: string; // "auto" | CC types
  maxDiffChars: number;
  redactSecrets: boolean;
}

export type { AIConfig, CommitType, MessageContent, Provider };
