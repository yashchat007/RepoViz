interface BottomHudProps {
  layerLabel: string;
  fileCount: number;
  classCount: number;
  status?: string;
}

export function BottomHud({
  layerLabel,
  fileCount,
  classCount,
  status = "Placeholder data · GitHub rate limit —",
}: BottomHudProps) {
  return (
    <footer className="repoviz-frosted mx-3 mb-3 mt-0 rounded-panel px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-text-muted shrink-0">
      <span>
        <span className="font-medium text-foreground/80">{layerLabel}</span>
        {" · "}
        {fileCount} files · {classCount} classes
      </span>
      <span className="font-mono text-[11px]">{status} stub</span>
    </footer>
  );
}