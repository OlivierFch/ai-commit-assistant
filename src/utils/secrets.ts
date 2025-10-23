import * as vscode from "vscode";

const SECRET_KEY = "aiCommit.openaiApiKey";

async function getStoredApiKey(ctx: vscode.ExtensionContext): Promise<string | undefined> {
  const secret = await ctx.secrets.get(SECRET_KEY);
  if (secret) return secret;
  return undefined;
}

async function setStoredApiKey(ctx: vscode.ExtensionContext, value: string) {
  await ctx.secrets.store(SECRET_KEY, value.trim());
}

async function clearStoredApiKey(ctx: vscode.ExtensionContext) {
  await ctx.secrets.delete(SECRET_KEY);
}

export { clearStoredApiKey, getStoredApiKey, setStoredApiKey };
