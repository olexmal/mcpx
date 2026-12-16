## Agent skills

### Issue tracker

GitHub Issues in `olexmal/mcpx`, accessed via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

## Project conventions

Path-scoped rules live in `.claude/rules/` (migrated from `.cursor/rules/`):

- `backlog-github-issues.md`: backlog is GitHub issues; `FEATURES.md` holds Shipped and Won't only.
- `agent-guide-markdown.md`: dry Markdown for `agent-guide/**`.
- `human-docs-markdown.md`: warm-precise voice for README, `docs/`, `FEATURES.md`, `INCEPTION.md`.

Product fact that applies everywhere: `mcpx` is a CLI client, not an MCP server. Never edit Cursor or IDE `mcp.json`.
