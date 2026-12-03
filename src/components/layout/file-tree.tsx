"use client";

export interface FileTreeEntry {
  path: string;
  summary?: string;
}

interface FileTreeProps {
  entries: FileTreeEntry[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
}

export function FileTree({ entries, selectedPath, onSelect }: FileTreeProps) {
  const folders = groupByFolder(entries);

  return (
    <aside className="repoviz-frosted flex flex-col h-full overflow-hidden rounded-panel m-2 ml-3 mr-0">
      <div className="px-3 py-2.5 border-b border-[var(--panel-border)]">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
          Files
        </h2>
      </div>
      <nav className="flex-1 overflow-y-auto p-2 text-sm" aria-label="Repository files">
        {Object.entries(folders).map(([folder, files]) => (
          <div key={folder} className="mb-2">
            <p className="text-[11px] font-mono text-text-muted px-2 py-1 truncate">
              {folder || "."}
            </p>
            <ul className="space-y-0.5">
              {files.map((file) => {
                const isSelected = selectedPath === file.path;
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => onSelect(file.path)}
                      className={[
                        "w-full text-left rounded-lg px-2 py-1.5 font-mono text-[12px] truncate transition-colors",
                        isSelected
                          ? "bg-file-node/35 text-foreground"
                          : "hover:bg-white/35 text-foreground/90",
                      ].join(" ")}
                    >
                      {file.path.split("/").pop()}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

function groupByFolder(entries: FileTreeEntry[]): Record<string, FileTreeEntry[]> {
  const map: Record<string, FileTreeEntry[]> = {};
  for (const entry of entries) {
    const parts = entry.path.split("/");
    parts.pop();
    const folder = parts.join("/") || ".";
    if (!map[folder]) map[folder] = [];
    map[folder].push(entry);
  }
  return map;
}