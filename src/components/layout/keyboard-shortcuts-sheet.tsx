"use client";

interface KeyboardShortcutsSheetProps {
  open: boolean;
  onClose: () => void;
}

const ROWS: { keys: string; action: string }[] = [
  { keys: "/", action: "Focus repository input" },
  { keys: "?", action: "Show this shortcuts sheet" },
  { keys: "Esc", action: "Close panels and dialogs" },
  { keys: "f", action: "Toggle focus mode (hide side panels)" },
  { keys: "Scroll", action: "Zoom the graph" },
  { keys: "Drag", action: "Pan the canvas" },
];

export function KeyboardShortcutsSheet({
  open,
  onClose,
}: KeyboardShortcutsSheetProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shortcuts-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-[rgba(7,8,6,0.72)] backdrop-blur-sm"
        aria-label="Close shortcuts"
        onClick={onClose}
      />
      <div className="repoviz-frosted relative z-[1] w-full max-w-md rounded-2xl p-6 shadow-[0_0_40px_rgba(192,240,70,0.08)]">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h2
            id="shortcuts-title"
            className="text-[15px] font-semibold text-[var(--text-primary)]"
          >
            Keyboard shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-[var(--border-panel)] px-3 py-1 text-[13px] text-[var(--text-muted)] hover:text-[var(--text-primary)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Close
          </button>
        </div>
        <ul className="space-y-3 text-[14px]">
          {ROWS.map((row) => (
            <li key={row.keys} className="flex items-center justify-between gap-4">
              <span className="text-[var(--text-secondary)]">{row.action}</span>
              <kbd className="font-mono text-[12px] lowercase px-2 py-1 rounded-lg border border-[var(--border-panel)] bg-[rgba(17,19,14,0.6)] text-[var(--text-primary)]">
                {row.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}