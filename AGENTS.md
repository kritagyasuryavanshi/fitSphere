# fitSphere, for Codex

Read `CLAUDE.md` in this folder first and follow it. It is the one source of project rules, and "Claude" there means you too. Read `apps/web/AGENTS.md` before you write Next.js code.

What differs for you:
- Your session hook is in `.codex/hooks.json`. `.claude/settings.json` does not apply to you.
- When you run as a reviewer or as a paired-review worker, do not change files and do not start another coordinator.

The limits hold here as well: no merge, production deploy, production database change, secret change, spending or data deletion without the owner's yes, and never a force-push.
