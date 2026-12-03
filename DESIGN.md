# RepoViz — UI design spec (canonical)

**Approved reference:** `docs/design/approved-ivory-sand.jpg`

All UI work on this repo **must match this document exactly**. See `AGENTS.md`.

## Palette

| Token | Value | Usage |
|-------|-------|--------|
| `--canvas-ivory-sand` | `#F4EFE6` | App canvas background |
| `--panel-frosted-ivory` | `rgba(255, 251, 245, 0.78)` | Side panels, top bar, HUD, cards |
| `--panel-border` | `rgba(62, 56, 50, 0.08)` | Frosted panel borders |
| `--text-primary` | `#3D3834` | Headings, node titles |
| `--text-muted` | `#7A7268` | Secondary copy, edge labels |
| `--file-node-fill` | `#C4B8BC` | Dusty heather-gray file nodes |
| `--file-node-stroke` | `#A8999E` | File node border (unselected) |
| `--class-node-fill` | `#6E7783` | Slate class nodes |
| `--class-node-stroke` | `#545D68` | Class node border |
| `--edge-stroke` | `#9B9290` | Default bezier edges |
| `--accent-peach` | `#E8A87C` | **Only** logo mark, sign-in CTA, selected node border |
| `--glow-peach` | `rgba(232, 168, 124, 0.45)` | Radial glow behind selected node |

**Peach rule:** `#E8A87C` appears only on the logo mark, primary sign-in button, and the selected node border (plus its soft radial glow). Nowhere else.

## Canvas

- Base: warm ivory-sand (`--canvas-ivory-sand`).
- **Dot grid:** 1px dots at ~24px spacing, `rgba(61, 56, 52, 0.12)`.
- **Grain:** subtle SVG noise overlay at ~6% opacity (never flat solid fill).

## Panels (frosted ivory)

- `backdrop-filter: blur(16px) saturate(1.05)`.
- Background `--panel-frosted-ivory`, 1px `--panel-border`, radius `12px` (panels) / `10px` (nodes).
- Soft shadow: `0 4px 24px rgba(61, 48, 40, 0.06)`.

## Typography

- Sans: Geist (already in app). Mono for file paths in tree and nodes.
- Sizes: top bar title 15px semibold; body 13–14px; HUD 12px muted.

## Layout regions

1. **Top bar** — logo (peach mark + wordmark), repo URL field (stub), layer pills, user control.
2. **File tree** (left, ~240px) — collapsible folders, dusty heather selection highlight (no peach except if that row is the graph selection syncing).
3. **Graph workspace** (center) — React Flow:
   - **Layer 1 (files)** occupies the **upper** canvas (~58% height), z-index above.
   - **Layer 2 (classes)** occupies the **lower** canvas (~42%), visible when a file is selected; separated by a thin frosted divider.
   - Custom nodes: file = heather fill; class = slate fill.
   - Edges: smooth bezier, verb labels in muted text.
   - **Selected file node:** 2px peach border + radial peach glow behind node (pseudo-layer / halo).
4. **Inspector** (right, ~300px) — summary, verbs, placeholder metadata for selection.
5. **Bottom HUD** — status line, layer hint, GitHub rate placeholder.

## Home (marketing)

- Full canvas treatment (grain + dots).
- Center frosted card: headline, short copy, peach sign-in button, link to workspace when signed in.
- No dark zinc theme.

## Sign-in

- Same canvas; centered Clerk `SignIn` inside frosted panel; peach only on primary actions via Clerk appearance overrides where possible.

## React Flow

- Hide default minimap styling or style to match ivory palette.
- Controls: frosted ivory buttons.
- `Background` component replaced by parent canvas dots where possible; use transparent React Flow background.