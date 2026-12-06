# RepoViz — agent instructions

## Mandatory model rule

**All coding agents working on this repository MUST use Composer 2.5 in NORMAL mode — never fast mode.**

This applies to Cloud Agents, local Cursor agents, and any automated coding workflow.

## UI

**All UI work must follow `DESIGN.md` exactly** (canonical tokens, layout, peach accent rules). Approved reference render: `docs/design/approved-alabaster-lavender.jpg`.

## Product standards

- Typed interfaces, explicit error types, and loading/error UI states
- No vibe-coded shortcuts; prefer small, reviewable diffs
- Server-only secrets; never commit real `.env` values
- GitHub API calls use the signed-in user's OAuth token from Clerk (`oauth_github`)

## Layout

| Area | Purpose |
|------|---------|
| `server/github` | GitHub REST client + Clerk token helper |
| `server/cache` | Upstash Redis + per-file summary cache keys |
| `server/summarizer` | Gemini batching stubs (map-reduce for large files) |
| `server/parser` | web-tree-sitter stub for class extraction |
| `shared/types.ts` | Graph + summary shared types |
| `src/app/app/graph` | Protected React Flow workspace (Layer 1 / Layer 2) |

See `PLAN.md` for the full product blueprint.