import type { AIConfig, CommitType, MessageContent } from "./interfaces";

function buildCommitPrompt(diff: string, config: AIConfig): MessageContent[] {
    const types: CommitType[] = ["feat","fix","docs","style","refactor","test","chore","perf","build","ci"];

    const typeInstruction =
        config.type === "auto"
        ? `- Choose a Conventional Commit type among: ${types.join(", ")} based on the changes.`
        : `- Use exactly this type: ${config.type}.`;

    const emojiMap: Record<string, string> = {
        feat:"✨", fix:"🐛", docs:"📝", style:"🎨", refactor:"♻️",
        test:"✅", chore:"🧹", perf:"⚡", build:"🏗️", ci:"🚦"
    };

    const emojiInstruction = config.emoji
        ? `- Prefix the type with a suitable emoji when appropriate (e.g., ${Object.entries(emojiMap).map(([t,e])=>`${e} ${t}`).join(", ")}).`
        : `- Do not add any emoji.`;

    const conventionalInstruction = config.conventional
        ? `- Follow **Conventional Commits** (format: \`type(scope?): subject\`), concise subject <= 72 chars, no trailing period.
        - Add an optional body in bullets when needed (what/why), and a BREAKING CHANGE footer if applicable.`
        : `- Conventional Commits not required; still write a concise title and an optional brief body.`;

    return [
        {
            role: "system",
            content: `You write commit messages in ${config.language}. Output plain text only, with no code fences or markup.`
        },
        {
            role: "user",
            content: `Generate a commit message from the (staged-only) diff below.

            Constraints:
            ${typeInstruction}
            ${emojiInstruction}
            ${conventionalInstruction}
            - Language: ${config.language}.
            - Be factual; do not speculate about code that is not present.
            - Group changes by logical domain when multiple files are affected.

            DIFF:
            ${diff}`
        }
    ];
};

/**
 * Build a prompt that refines an existing commit message according to an instruction.
 * Keeps the same language and (optionally) Conventional Commit rules.
 */
function buildRefinePrompt(current: string, instruction: string, config: AIConfig): MessageContent[] {
  const conventionalInstruction = config.conventional
    ? `- Keep or fix **Conventional Commits** (format: \`type(scope?): subject\`), subject <= 72 chars, no trailing period.`
    : `- Conventional Commits not required; keep a concise, clear title.`;

  const emojiInstruction = config.emoji
    ? `- If relevant, you may prefix with an emoji consistent with the type (e.g., ✨ feat:, 🐛 fix:).`
    : `- Do not add any emoji.`;

  return [
    {
      role: "system",
      content: `You improve commit messages in ${config.language}. Output the final message only, no explanations, no code fences.`
    },
    {
      role: "user",
      content: `Refine the following commit message according to the instruction.

    ${conventionalInstruction}
    ${emojiInstruction}
    - Language: ${config.language}.
    - Preserve factual content and scope. Prefer minimal changes required by the instruction.
    - If the message already complies, only produce a subtly improved version.
    - Return **only** the refined commit message.

    CURRENT:
    ${current}

    INSTRUCTION:
    ${instruction}`
        }
    ];
}

export { buildCommitPrompt, buildRefinePrompt };
