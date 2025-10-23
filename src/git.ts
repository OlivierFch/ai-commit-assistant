import * as vscode from "vscode";
import { exec } from "child_process";
import { promisify } from "util";

const execp = promisify(exec);

interface RepositoryHandle {
    root: string;
    setCommitMessage: (message: string) => void;
    getCommitMessage: () => string;
}

async function getActiveGitRepository(): Promise<RepositoryHandle | undefined> {
    const gitExtension = vscode.extensions.getExtension("vscode.git");

    if (!gitExtension) return;

    const api = gitExtension.isActive ? gitExtension.exports.getAPI(1) : (await gitExtension.activate()).getAPI(1);
    const repository = api.repositories?.[0];
    if (!repository) return;

    function setCommitMessage(message: string) {
        repository.inputBox.value = message;
    }

    function getCommitMessage(): string {
        return repository.inputBox.value ?? "";
    }

    return {
        root: repository.rootUri.fsPath,
        setCommitMessage,
        getCommitMessage
    };
};

async function getStagedDiff(repositoryRoot: string): Promise<string> {
    const { stdout } = await execp("git diff --staged", {
        cwd: repositoryRoot,
        maxBuffer: 10 * 1024 * 1024
    });
    return stdout.trim();
};

function redactIfNeeded(diff: string, enabled: boolean): string {
    if (!enabled) return diff;
    // Basic heuristics to mask secrets
    return diff
        .replace(/(api[_-]?key\s*=\s*)(["']?)[A-Za-z0-9_\-]{16,}(\2)/gi, "$1$2***REDACTED***$2")
        .replace(/(authorization:\s*bearer\s+)[A-Za-z0-9\._\-]+/gi, "$1***REDACTED***")
        .replace(/(password\s*=\s*)(["']).*?(\2)/gi, "$1$2***REDACTED***$3");
}

export { getActiveGitRepository, getStagedDiff, redactIfNeeded };
