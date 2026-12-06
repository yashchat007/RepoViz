# RepoViz Design Spec (canonical)

> Build the UI exactly to this spec. Reference mood: Relay workflow landing (dark olive canvas, lime accent, flowing ribbons).
> Agents use Composer 2.5 in NORMAL mode, never fast.

## Direction
Dark, cinematic, and precise. Near-black olive canvas with **lime/chartreuse** as the sole saturated accent. Ambient light ribbons stay behind content. No light mode, no ivory/sand/peach/lavender palettes.

## Tokens
```css
:root {
  --bg-canvas: #0b0c09;
  --bg-deep: #070806;
  --bg-surface: #11130e;
  --bg-surface-2: #14160f;
  --bg-surface-3: #171912;

  --bg-panel: rgba(17, 19, 14, 0.72);
  --border-panel: rgba(255, 255, 255, 0.07);
  --border-subtle: rgba(255, 255, 255, 0.06);

  --accent: #c0f046;
  --accent-dim: #bff14a;
  --accent-bright: #c1f44d;
  --accent-on: #0b0c09;
  --accent-glow: rgba(192, 240, 70, 0.35);

  --file-fill: #16180f;
  --file-border: rgba(255, 255, 255, 0.1);
  --class-fill: #14160f;
  --class-border: rgba(255, 255, 255, 0.09);

  --edge: rgba(192, 240, 70, 0.45);
  --edge-bright: rgba(192, 240, 70, 0.92);

  --text-primary: #f2f3ee;
  --text-secondary: #b8bdb3;
  --text-muted: #8a8f84;

  --grid-dot: rgba(255, 255, 255, 0.04);
}
```

## Accent rules
Lime is used for: logo mark, primary pill buttons (dark text on lime), status dots, progress bars, selected node border/glow, bright flow edges, and highlighted values. Use sparingly elsewhere.

## Ambient background
Large **lime/chartreuse light swirl** (canvas, many thin luminous strands + teal/blue hints), slowly animating like the Relay reel. Vivid at header, empty state, and canvas edges; a soft center vignette dims (not hides) glow behind the graph. `prefers-reduced-motion` freezes a static frame; animation pauses when the tab is hidden.

## Surfaces
- Panels: dark glass (`backdrop-filter: blur(14px)`), 1px `rgba(255,255,255,0.06–0.08)`, 12–16px radius, no heavy shadows.
- Graph nodes: **large** opaque dark cards (~248px wide, ~15px title, ~12px mono subtitle), thin light border, visible L/R glow handles.
- Edges: **glowing wires** — bezier curves with lime stroke + blurred outer glow; brighter on hover/select.
- Clusters: very subtle tinted regions, mono lowercase label.

## Graph
- Layout: ELK layered left→right (entry → UI → hooks → client → API → data).
- Edges: smooth bezier, muted olive-lime; arrowheads; tiny mono pill labels for verbs. On hover/select: lime glow on node, incident edges bright lime, others dim.
- `Edges: focus / all` toggle retained.

## Typography
Inter (or Geist) for UI. **Instrument Serif italic** for one emphasized word in hero/empty headlines (e.g. “See how your repo actually *flows*.”). JetBrains Mono / Geist Mono for metadata, chips, logs — often lowercase.

## Layout shell
Dark top bar (logo, glass repo pill, lime Analyze, notices chip, sign-in) · collapsible file tree · flow graph · inspector (running chip, summaries, connect list, code preview) · bottom HUD.

## Contrast
Body text and labels must meet WCAG AA on dark surfaces (`#f2f3ee` / `#8a8f84` on `#11130e`).