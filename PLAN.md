# RepoViz — Project Plan

> **MANDATORY: All cloud/coding agents on this repo use Composer 2.5 in NORMAL mode — never fast mode.**

## 1. Concept
A web app where you paste any GitHub repo link and get an interactive, beginner-friendly visualization of the codebase. Built as a real product from day one: typed interfaces, error handling, loading states and a proper folder structure. No vibe-coded hacks.

## 2. Flow
1. **Read:** the free GitHub API fetches the repo tree and every relevant file.
2. **Summarize:** Gemini (free AI Studio key) handles batches of about 10 files per call. Each call gets the filename, the code and a beginner-friendly prompt.
3. **Large files:** get a short paragraph, or are split into parts and summarized piece by piece.
4. **Cache:** results go in Upstash Redis, keyed by file content, so a file is never re-analyzed unless it changes.

## 3. Two-layer visualization
- **Layer 1, files:** every file is a node, with verb-labeled arrows between them (renders, fetches, authorizes). Built with React Flow. Clicking through to the code is kept.
- **Layout:** ELK layered layout (left → right flow: entry/UI → hooks → client → API → data), folder clusters, async memoized positions; class subgraph laid out when a file is selected.
- **Layer 2, classes:** click a file to open its class-level diagram. Each class gets a one-line description, with call connections between classes.
- **Phase 1** ships both layers. **Phase 2** makes the class call graph more reliable by choosing between parser and Gemini extraction.

## 4. Research context
- **GitDiagram:** accurate but shallow. Up to 34 chunks, no per-file summaries, static, tiny text.
- **Cartograph and Helix:** the closest tools, but Cartograph only handles JS/TS.
- **DeepWiki:** big picture only.
- **RepoViz edge:** per-file summaries, free Gemini, any language, drill-down, and clicking through to the code.

## 5. Stack
GitHub API · Gemini API · React Flow · Vercel · Upstash Redis · Clerk.

**Auth:** users sign in with Clerk using GitHub login. Each user's GitHub token is used for API calls, giving 5,000 requests per hour per user instead of the 60 per hour allowed without signing in. The first test repo is **Graphite** (yashchat007/graphite).

## 6. Agents
- One main Grok Build agent owns the whole pipeline.
- Specialist sub-agents are used only for genuinely different work, such as summarization versus graph building.
- Never one bot per tiny step.

## 7. Mandatory model rule
Composer 2.5 in **normal mode, not fast**. This rule must be stated prominently in the repo instructions.

## 8. Repo setup
- Yash creates the empty private repo **yashchat007/RepoViz** manually.
- This plan is committed once the repo exists.
- The repo is also cloned locally for IDE review, and commits are pushed there.