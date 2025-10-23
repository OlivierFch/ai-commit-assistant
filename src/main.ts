import * as vscode from 'vscode';
import { generateCommitMessage } from "./ai";
import { getActiveGitRepository, getStagedDiff, redactIfNeeded } from "./git";
import { AIConfig } from "./interfaces";
import { buildCommitPrompt, buildRefinePrompt } from "./prompt";
import { getStoredApiKey, setStoredApiKey, clearStoredApiKey } from './utils/secrets';

function getConfig(): AIConfig {
    const config = vscode.workspace.getConfiguration();

    return {
        provider: config.get("aiCommit.api.provider", "openai"),
        model: config.get("aiCommit.api.model", "gpt-4o-mini"),
        endpoint: config.get("aiCommit.api.endpoint", "https://api.openai.com/v1/chat/completions"),
        apiKey: config.get("aiCommit.api.key", "") || undefined,
        language: config.get("aiCommit.prompt.language", "en"),
        conventional: config.get("aiCommit.prompt.conventional", true),
        emoji: config.get("aiCommit.prompt.emoji", true),
        type: config.get("aiCommit.prompt.type", "auto"),
        maxDiffChars: config.get("aiCommit.prompt.maxDiffChars", 8000),
        redactSecrets: config.get("aiCommit.security.redactSecrets", false)
    }
}

async function runGenerate(context: vscode.ExtensionContext) {
    const repository = await getActiveGitRepository();
    if (!repository) {
        vscode.window.showWarningMessage("No active Git repository.");
        return;
    }

    const config = getConfig();
    config.apiKey ||= await getStoredApiKey(context);
    const rawDiff = await getStagedDiff(repository.root);

    if (!rawDiff) {
        vscode.window.showWarningMessage("No staged changes. Please `git add` files first.");
        return;
    }

    const diff = redactIfNeeded(rawDiff, config.redactSecrets).slice(0, config.maxDiffChars);
    const messages = buildCommitPrompt(diff, config);

    const progressOpts = { location: vscode.ProgressLocation.Notification, title: "AI Commit: generating…" };
    try {
        const commit = await vscode.window.withProgress(progressOpts, () => generateCommitMessage(config, messages));
        const actions = ["Insert", "Preview", "Cancel"];
        const pick = await vscode.window.showInformationMessage("Commit message generated.", ...actions);
        if (pick === "Preview") {
            const doc = await vscode.workspace.openTextDocument({ content: commit, language: "markdown" });
            await vscode.window.showTextDocument(doc, { preview: true });
        }
        if (pick === "Insert" || pick === "Preview") {
            repository.setCommitMessage(commit);
        }
    } catch (e: any) {
        vscode.window.showErrorMessage(`AI Commit: ${e?.message ?? e}`);
    }
};



/** 🔧 Refine: Upgrade message of current commit with a user instruction */
async function runRefine(context: vscode.ExtensionContext) {
  const repository = await getActiveGitRepository();
  if (!repository) {
    vscode.window.showWarningMessage("No active Git repository.");
    return;
  }

  const current = repository.getCommitMessage().trim();
  if (!current) {
    vscode.window.showInformationMessage("No current commit message to refine.");
    return;
  }

  // Quick presets + custom instruction
  const preset = await vscode.window.showQuickPick(
    [
      { label: "Shorter subject (<72 chars)", value: "Shorten the subject to <= 72 chars; keep meaning." },
      { label: "Add concise body bullets", value: "Add a brief bullet list body explaining what and why." },
      { label: "Fix Conventional Commit type/scope", value: "Ensure valid Conventional Commit type(scope?): subject." },
      { label: "Improve clarity (no emoji)", value: "Improve clarity and grammar without changing meaning, no emojis." },
      { label: "Custom…", value: "__custom__" }
    ],
    { placeHolder: "Refine how?", ignoreFocusOut: true }
  );
  if (!preset) return;

  let instruction = preset.value;
  if (instruction === "__custom__") {
    const custom = await vscode.window.showInputBox({
      prompt: "Refinement instruction (e.g., shorter subject, keep scope 'ui', add bullets, etc.)",
      placeHolder: "Make the subject <= 72 chars and add a bullet-point body.",
      ignoreFocusOut: true
    });
    if (!custom) return;
    instruction = custom;
  }

  const config = getConfig();
  config.apiKey ||= await getStoredApiKey(context);

  const messages = buildRefinePrompt(current, instruction, config);

  const progressOpts = { location: vscode.ProgressLocation.Notification, title: "AI Commit: refining…" };
  try {
    const refined = await vscode.window.withProgress(progressOpts, () => generateCommitMessage(config, messages));
    repository.setCommitMessage(refined);
    vscode.window.showInformationMessage("Commit message refined.");
  } catch (e: any) {
    vscode.window.showErrorMessage(`AI Commit: ${e?.message ?? e}`);
  }
};


async function activate(context: vscode.ExtensionContext) {
    console.log("AI Commit Assistant is now active! 🚀");

    const generateDisposable = vscode.commands.registerCommand("aiCommit.generate", async () => {
        try {
            const apiKey = await getStoredApiKey(context);
            if (!apiKey) {
                const choice = await vscode.window.showWarningMessage(
                    "OpenAI API key is not set. Set it now?",
                    "Set key",
                    "Cancel"
                );
                if (choice === "Set key") {
                    await vscode.commands.executeCommand("aiCommit.setApiKey");
                }
                return;
            }
            await runGenerate(context);
        } catch (error) {
            vscode.window.showErrorMessage('AI Commit Assistant: failed to generate commit message.');
            console.error(error);
        }
    });

    const refineDisposable = vscode.commands.registerCommand('aiCommit.refine', async () => {
        try {
        const key = await getStoredApiKey(context);
        if (!key && !(vscode.workspace.getConfiguration().get("aiCommit.api.key") as string)) {
            const choice = await vscode.window.showWarningMessage(
            "OpenAI API key is not set. Set it now?",
            "Set key",
            "Cancel"
            );
            if (choice === "Set key") {
            await vscode.commands.executeCommand("aiCommit.setApiKey");
            }
            return;
        }
        await runRefine(context);
        } catch (error) {
        vscode.window.showErrorMessage("AI Commit Assistant: failed to refine commit message.");
        console.error(error);
        }
    });

    const setKeyDisposable = vscode.commands.registerCommand("aiCommit.setApiKey", async () => {
        const value = await vscode.window.showInputBox({
            prompt: 'Enter your OpenAI API key (starts with "sk-")',
            placeHolder: 'sk-...',
            ignoreFocusOut: true,
            password: true, // masqué à l’écran
            validateInput: (text) => (!text.trim() ? 'API key is required' : undefined),
        });
        if (!value) return;
        await setStoredApiKey(context, value);
        vscode.window.showInformationMessage('OpenAI API key saved securely.');
    });

    const clearKeyDisposable = vscode.commands.registerCommand('aiCommit.clearApiKey', async () => {
        await clearStoredApiKey(context);
        vscode.window.showInformationMessage('OpenAI API key cleared.');
    });

    context.subscriptions.push(
        generateDisposable,
        refineDisposable,
        setKeyDisposable,
        clearKeyDisposable
    );
}

function deactivate() {
    console.log("AI Commit Assistant has been deactivated. 💤");
}

export { activate, deactivate, runGenerate };
