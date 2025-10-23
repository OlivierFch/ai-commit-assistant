import { AIConfig, MessageContent } from "./interfaces";

async function generateCommitMessage(
    config: AIConfig,
    messages: MessageContent[]
): Promise<string> {
    const endpoint = config.endpoint;
    const model = config.model;
    const provider = config.provider;
    const apiKey = config.apiKey;

    if (!endpoint) throw new Error("Missing API endpoint.");
    if (provider !== "http" && !apiKey) {
        throw new Error("Missing API key. Set `aiCommit.api.key`");
    }

    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (provider === "openai") headers["Authorization"] = `Bearer ${apiKey}`;
    if (provider === "azure") headers["api-key"] = apiKey ?? "";

    const body = {
        model,
        messages,
        temperature: 0.2,
        max_tokens: 400
    };

    const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(body)
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`AI request failed: ${response.status} ${response.statusText}\n${text}`);
    }

    const data = await response.json() as {
        choices?: { message?: { content?: string } }[];
    };
    const content = data?.choices?.[0]?.message?.content ?? "";
    if (!content.trim()) throw new Error("Empty response from the model.");
    return content.trim();
};

export { generateCommitMessage };
