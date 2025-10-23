# 🧠 AI Commit Assistant

> Generate clear, consistent, and expressive Git commit messages from your staged changes — powered by OpenAI.

![VSCode Engine](https://img.shields.io/badge/vscode-%5E1.93.0-blue?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)

---

## 🚀 Overview

**AI Commit Assistant** is a Visual Studio Code extension that helps you craft meaningful commit messages directly from your staged Git changes.  
It analyzes your diff, detects relevant changes, and proposes commit messages following [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) — optionally with emojis 🎨.

You can also **refine existing commit messages** with simple instructions like “make it shorter” or “add bullet points.”

---

## ✨ Features

- 🤖 **AI-powered** commit message generation (via OpenAI or custom HTTP endpoint)  
- 🧩 **Conventional Commits** format support  
- 😎 Optional **emoji prefixes** (✨ feat, 🐛 fix, etc.)  
- 🔒 **Secret redaction** before sending diffs  
- 🧠 **Refine mode**: improve or reformat an existing commit message  
- ⚙️ **Customizable provider & model** (OpenAI, Azure, or custom endpoint)

---

## 🧰 Commands

| Command | Description |
|----------|--------------|
| `AI Commit: Generate from staged changes` | Generate a commit message from the current staged diff |
| `AI Commit: Refine current message` | Improve the current commit message |
| `AI Commit Assistant: Set OpenAI API Key` | Store your OpenAI API key securely |
| `AI Commit Assistant: Clear OpenAI API Key` | Delete the stored API key from VS Code SecretStorage |

---

## ⚙️ Setup

### 1. Install

Clone this repo and open it in VS Code, then press `F5` to launch in an **Extension Development Host**.

```bash
pnpm install
pnpm run compile
```

### 2. Set your API key
Run the command:

```bash
AI Commit Assistant: Set OpenAI API Key
```
🔒 The key is stored securely in VS Code’s Secret Storage and never committed.

### 3. Stage your changes
```bash
git add .
```

### 4. Generate your commit message
```bash
AI Commit: Generate from staged changes
```
Select Insert or Preview to view the message before applying it.

## 💡 Examples

| Scenario | Example Output |
|-----------|----------------|
| Add new feature | `✨ feat(auth): add OAuth2 login flow` |
| Fix a bug | `🐛 fix(validation): correct email regex handling` |
| Refactor logic | `♻️ refactor(core): simplify async pipeline` |
| Docs update | `📝 docs: update contributing guide` |
| Performance improvement | `⚡ perf(api): reduce response latency by caching results` |
| Chore / CI update | `🧹 chore(ci): add lint check to GitHub Actions` |
