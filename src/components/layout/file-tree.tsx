"use client";

import { useMemo, useState } from "react";

export interface FileTreeEntry {
  path: string;
}

interface FileTreeProps {
  entries: FileTreeEntry[];
  selectedPath: string | null;
  onSelect: (path: string) => void;
}

export function FileTree({ entries, selectedPath, onSelect }: FileTreeProps) {
  const tree = useMemo(() => buildTree(entries), [entries]);
  const [open, setOpen] = useState<Record<string, boolean>>({ src: true, api: true });

  return (
    <aside className="repoviz-frosted flex flex-col h-full overflow-hidden m-2 ml-3 mr-0">
      <nav className="flex-1 overflow-y-auto py-3 px-2 text-sm" aria-label="Repository files">
        {tree.map((folder) => (
          <FolderBranch
            key={folder.name}
            folder={folder}
            isOpen={open[folder.name] ?? true}
            onToggle={() =>
              setOpen((prev) => ({ ...prev, [folder.name]: !prev[folder.name] }))
            }
            selectedPath={selectedPath}
            onSelect={onSelect}
          />
        ))}
      </nav>
    </aside>
  );
}

function FolderBranch({
  folder,
  isOpen,
  onToggle,
  selectedPath,
  onSelect,
}: {
  folder: { name: string; files: string[] };
  isOpen: boolean;
  onToggle: () => void;
  selectedPath: string | null;
  onSelect: (path: string) => void;
}) {
  return (
    <div className="mb-1">
      <button
        type="button"
        onClick={onToggle}
        className="w-full flex items-center gap-1.5 px-2 py-1.5 text-[12px] text-[var(--text-secondary)] hover:bg-white/40 rounded-md"
      >
        <span className="text-[10px] text-[var(--text-muted)]">{isOpen ? "▾" : "▸"}</span>
        <span className="font-mono">{folder.name}/</span>
      </button>
      {isOpen && (
        <ul className="ml-4 space-y-0.5">
          {folder.files.map((path) => {
            const name = path.split("/").pop() ?? path;
            const selected = selectedPath === path;
            return (
              <li key={path}>
                <button
                  type="button"
                  onClick={() => onSelect(path)}
                  className={[
                    "w-full flex items-center justify-between gap-2 rounded-md px-2 py-1.5 font-mono text-[12px]",
                    selected
                      ? "bg-[color-mix(in_srgb,var(--accent)_18%,white)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-white/35",
                  ].join(" ")}
                >
                  <span className="truncate">{name}</span>
                  {selected && (
                    <span
                      className="size-1.5 rounded-full shrink-0"
                      style={{ background: "var(--accent)" }}
                      aria-hidden
                    />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function buildTree(entries: FileTreeEntry[]) {
  const folders: Record<string, string[]> = {};
  for (const { path } of entries) {
    const parts = path.split("/");
    const file = parts.pop()!;
    const folder = parts[0] ?? "src";
    if (!folders[folder]) folders[folder] = [];
    folders[folder].push(`${folder}/${file}`);
  }
  return Object.entries(folders).map(([name, files]) => ({ name, files }));
}