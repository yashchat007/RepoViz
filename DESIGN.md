# RepoViz Design Spec (canonical)

> Build the UI exactly to this spec. Reference render: `docs/design/approved-ivory-sand.jpg`.
> Agents use Composer 2.5 in NORMAL mode, never fast.

## Direction
Warm, calm, light. A paper-like ivory/sand canvas with restrained color. No dark mode, no charcoal, no orange, no saturated purple, no neon.

## Tokens
```css
:root {
  --bg-canvas: #f3eee4;      /* warm ivory-sand, subtle paper grain + dot grid */
  --grid-dot: #dcd3c4;       /* 20px dot grid */
  --bg-panel: #faf7f1;       /* sidebar, top bar, inspector, HUD (frosted) */
  --border-panel: #e6decf;

  --file-fill: #e9e6ee;      /* file layer: dusty heather-gray */
  --file-border: #cfc9d8;
  --file-pill-bg: #ddd8e5;
  --file-pill-text: #5b5568;
  --edge: #aca4b8;           /* default edges, smooth bezier */

  --class-fill: #e7eaee;     /* class layer: cool slate */
  --class-border: #c5ccd5;
  --class-text: #3e4652;

  --accent: #e8a87c;         /* soft peach: the ONLY warm accent */
  --accent-glow: rgba(232, 168, 124, 0.28);

  --text-primary: #1a1814;
  --text-secondary: #625c52;
  --text-muted: #8e877b;
}
```

## Accent rules
Peach is used only on: the logo mark, the "Sign in with GitHub" button (ink text), and the selected node's border. Nothing else is peach.

## Selected node
Peach border plus a soft radial glow behind the node, spreading 60–80px, low opacity (`--accent-glow`), so the eye lands on it first. Unrelated nodes fade to ~40% opacity.

## Surfaces
- Canvas: `--bg-canvas` with a fixed, pointer-events-none grain overlay (~2%) and the dot grid.
- Panels: `--bg-panel` frosted glass (`backdrop-filter: blur(12px)`), 1px `--border-panel`, soft warm shadow, 1px light top edge.
- Nodes: opaque (no glass). Layered shadow: `0 1px 2px rgba(26,24,20,.05), 0 6px 16px -4px rgba(26,24,20,.08)`; hover deepens border and shadow.

## Layout
Top bar (logo, repo selector, sign-in, ⌘K) · left file tree · center two-layer graph (FILES on top, CLASSES below, dashed links from a file to its classes) · right inspector with plain-English summary, "What it does", "Connects to", code preview · bottom floating HUD (zoom, `F` Fit, `Space` Pan, `Esc` Clear).

## Type
Inter (or Geist) for names, `letter-spacing: -0.02em`. JetBrains Mono, tabular numbers, for paths, metrics and type pills. Small uppercase section labels.
