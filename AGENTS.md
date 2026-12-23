# FitSphere, for Codex

Read "Coding with Codex" in ~/.claude/CLAUDE.md first, then follow the ten stages in this folder's CLAUDE.md. Read apps/web/AGENTS.md for Next.js reviews.

Codex leads research, independent brainstorming with Claude, planning, verification, retesting and live checks (stages 1-3, 6, 8 and 10). The owner controls plan and release approvals (4 and 9). Only Claude writes application code and fixes verified defects (5 and 7). Return the assigned stage's evidence. Never substitute your own implementation for Claude or count self-review as independent.

What differs for you:
- Your session hook is in `.codex/hooks.json`. `.claude/settings.json` does not apply to you.
- When you run as a reviewer or as a paired-review worker, do not change files and do not start another coordinator.

The limits hold here as well: no merge, production deploy, production database change, secret change, spending, data deletion, external posting or irreversible action without the owner's yes, and never a force-push.
