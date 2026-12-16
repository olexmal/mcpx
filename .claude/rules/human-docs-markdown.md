---
description: Warm-precise voice and structure for human-facing mcpx docs (README, docs/, product maps)
paths:
  - "README.md"
  - "docs/**/*.md"
  - "FEATURES.md"
  - "INCEPTION.md"
---

# Human-facing docs (warm-precise)

Write clear, confident, human prose. Short sentences. No jokes, marketing taglines, or hype.

## Product facts (never violate)

- `mcpx` is a **CLI client**, not an MCP server/gateway. Never document editing Cursor/IDE `mcp.json` as an mcpx feature.
- Tool commands always require explicit Server (`-s` / `--server`).
- Never invent features; stay aligned with `INCEPTION.md`, shipped bullets in `FEATURES.md`, open GitHub backlog issues, and shipped CLI (`docs/cli.md`).

## Domain terms

Capitalize per `GLOSSARY.md`: Server, Purpose, Tool, Config, Output, Agent Guide, Adapter, Transport.

`GLOSSARY.md` itself stays definitional — do not warm-rewrite the glossary when polishing landing docs.

## Landing / README shape

- Open with problem → product hook when introducing mcpx.
- Hybrid thinness: keep a real quickstart; deep-link the full CLI to `docs/cli.md`.
- Prefer scannable sections; avoid encyclopedia walls on landing pages.
- One mental-model mermaid diagram when it clarifies the agent loop (list Servers → list Tools → call Tool). No decorative diagrams.
- Honest badges only (no aspirational npm/CI). Stack details belong in a footer, not the hero.
- Use a See also for glossary (`GLOSSARY.md`), shipped/won't (`FEATURES.md`), and backlog (GitHub issues) — don't bury the product hook under link dumps.

```markdown
<!-- ❌ BAD -->
> The ultimate MCP gateway for every IDE 🚀
![npm](https://img.shields.io/npm/v/mcpx)  <!-- not published yet -->

<!-- ✅ GOOD -->
Shell CLI that reaches configured MCP Servers by running commands.
See also: [GLOSSARY.md](./GLOSSARY.md), [FEATURES.md](./FEATURES.md) (shipped / won't), [GitHub issues](https://github.com/olexmal/mcpx/issues) (backlog). Full CLI: [docs/cli.md](./docs/cli.md).
```

## ADRs (`docs/adr/`)

Stay factual and decision-focused; skip warm marketing voice.
