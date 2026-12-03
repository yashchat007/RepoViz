# RepoViz Design Spec (canonical)

> Build the UI exactly to this spec. Reference render: `docs/design/approved-alabaster-lavender.jpg`.
> Agents use Composer 2.5 in NORMAL mode, never fast.

## Direction
Calm, light and airy. An alabaster canvas with restrained color. No dark mode, no charcoal, no ivory/sand canvas, no orange, no saturated purple, no neon.

## Tokens
```css
:root {
  --bg-canvas: #f6f5f2;      /* alabaster off-white, faint dot grid */
  --grid-dot: #d9dbe0;       /* 20px dot grid */
  --bg-panel: #ffffff;       /* sidebar, top bar, inspector, HUD: frosted white glass */
  --border-panel: #e4e6eb;

  --file-fill: #efeaf6;      /* file layer: pale lavender */
  --file-border: #d8cfe6;
  --file-pill-bg: #e6def2;
  --file-pill-text: #5b4f73;
  --edge: #a99bbf;           /* dusty lavender-gray edges, smooth bezier */

  --class-fill: #eef1f4;     /* class layer: cool slate */
  --class-border: #cbd2da;
  --class-text: #3e4652;

  --accent: #e8a87c;         /* soft peach: the ONLY warm accent */
  --accent-glow: rgba(232, 168, 124, 0.28);

  --text-primary: #111318;
  --text-secondary: #5a6270;
  --text-muted: #8e96a4;
}
```

## Accent rules
Peach is used only on: the logo mark, the "Sign in with GitHub" button (ink text), and the selected node's border. Nothing else is peach.

## Selected node
Peach border plus a soft radial glow behind the node, spreading 60–80px, low opacity (`--accent-glow`), so the eye lands on it first. Unrelated nodes fade to ~40% opacity.

## Surfaces
- Canvas: `--bg-canvas` with a faint dot grid.
- Panels: `--bg-panel` frosted glass (`backdrop-filter: blur(12px)`), 1px `--border-panel`, soft diffuse shadow, 1px light top edge.
- Nodes: opaque (no glass). Layered shadow: `0 1px 2px rgba(15,23,42,.04), 0 4px 12px -2px rgba(15,23,42,.05)`; hover deepens border and shadow.

## Layout
Top bar (logo, repo selector, sign-in, ⌘K) · left file tree · center two-layer graph (FILES on top, CLASSES below, dashed links from a file to its classes) · right inspector with plain-English summary, "What it does", "Connects to", code preview · bottom floating HUD (zoom, `F` Fit, `Space` Pan, `Esc` Clear).

## Type
Inter (or Geist) for names, `letter-spacing: -0.02em`. JetBrains Mono, tabular numbers, for paths, metrics and type pills. Small uppercase section labels.
