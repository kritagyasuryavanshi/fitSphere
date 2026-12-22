---
name: tooling
type: area
description: Claude Code tools, plugins, skills and permissions for this project
updated: 2026-12-22
---

- **Permissions:** `.claude/settings.json` lists commands that run without a prompt. Audited in [[session-6]]; the owner moved every "ask" rule to "allow" in [[session-13]]. A prompt-free command is not an approval: merges, production migrations and secrets still need the owner's yes (`CLAUDE.md`). Auto mode also blocks `gh pr merge` until the owner says "merge" in chat ([[session-27]], [[lesson-auto-mode-merge]]).
- **Codex** is the second brain in this project: it runs beside every plan, test run and diagnosis (owner, 2026-12-18, [[session-30]]) and reviews every feature or high-risk final diff (owner, 2026-11-12). Run `codex review --base <base-branch>` in the background; `--base` takes no prompt.
- **Codex per PC:** the model is the `model` line in `~/.codex/config.toml`. [[env-kritagya-pc]]: `gpt-6.3-astra`; reported signed out on 2026-12-22, so say when a review did not run. [[env-lenovo-pc]]: `gpt-6-luna`, because that ChatGPT login refused `gpt-6-astra` ([[session-9]]). [[env-welcome-pc]]: `gpt-6-luna` for the same reason ([[session-15]]).
- **Claude model:** Opus at medium effort, raised for hard work. This account has no Fable.
- **Shared rulebook:** `suryavanshi-claude` belongs to another GitHub account. Its Codex commits (`6229d5c`, `00c3ee6`) are local to LENOVO, because the push gets 403 ([[lesson-gh-workflow-scope]]). Its scripts call `python3`, a Store stub on Windows, so they fall back to `python`. `doctor.sh` is GREEN; 3 `test.sh` symlink checks need Windows Developer Mode. Since 2026-12-22 the KRITAGYA PC no longer imports this rulebook.
- **Bun** 1.4.4 installed with winget on [[env-lenovo-pc]] in [[session-6]]; gstack setup passes. Only `/cso` fails (needs the MSVC toolchain); it is switched off anyway. History: [[lesson-bun-gstack]].
- **The `github` Claude plugin** fails with 400 when `GITHUB_PERSONAL_ACCESS_TOKEN` is unset, because its `.mcp.json` sends `Bearer ${GITHUB_PERSONAL_ACCESS_TOKEN}` ([[session-8]]). 2026-11-12: the owner set a fine-grained `github_pat_` token on [[env-lenovo-pc]] as a user variable ([[session-9]]). Still to do: run `/mcp` to confirm it connects, then rotate the token, because it appeared in the chat. The WELCOME PC needs the same step.
- **Full audit** with verdicts per plugin, connector and skill: https://claude.ai/artifact/NAWsRxJUah4godqxBrXA6T ([[session-8]]). Proposed off: ui-ux-pro-max, openseo (until M6), typesafe, swift-lsp. Remove the Neon connector (write mode, unused).
- `/security-review` needs `origin/HEAD`: `git remote set-head origin main` on each clone.
- **Plugins, LENOVO:** ponytail, ui-ux-pro-max, hallmark skill ([[lesson-hallmark-floor]]), OpenSEO, claude-seo (off until launch, [[lesson-seo-plugins]]). `/doctor` turned off unused plugins there in [[session-19]].
- **Plugins, WELCOME** (2026-11-22): all five, claude-seo and OpenSEO included. Marketplaces: DietrichGebert/ponytail, nutlope/hallmark, every-app/open-seo, nextlevelbuilder/ui-ux-pro-max-skill, AgriciDaniel/claude-seo.
- **Plugins, KRITAGYA** (2026-12-08): frontend-design, ponytail, hallmark and gstack (core and design packs); see [[env-kritagya-pc]]. The Vercel CLI 69.4 and the Vercel plugin came in [[session-30]]; the owner still has to run `vercel login`.
- `gh` push of workflow files: [[lesson-gh-workflow-scope]]. `skills` CLI: [[lesson-skills-cli-node]].
