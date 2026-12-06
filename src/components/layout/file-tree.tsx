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
    <aside className="repoviz-frosted flex flex-col h-full overflow-hidden m-2 ml-3 mr-0 rounded-2xl">
      <div className="px-3 py-2 border-b border-[var(--border-panel)]">
        <p className="repoviz-section-label">files</p>
      </div>
      <nav className="flex-1 overflow-y-auto py-2 px-2 text-sm" aria-label="Repository files">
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
        className="w-full flex items-center gap-1.5 px-2 py-2 text-[14px] text-[var(--text-secondary)] hover:bg-[rgba(255,255,255,0.04)] rounded-lg"
      >
        <span className="text-[10px] text-[var(--text-muted)]">{isOpen ? "▾" : "▸"}</span>
        <span className="font-mono lowercase">{folder.name}/</span>
      </button>
      {isOpen && (
        <ul className="ml-3 space-y-0.5">
          {folder.files.map((path) => {
            const name = path.split("/").pop() ?? path;
            const selected = selectedPath === path;
            return (
              <li key={path}>
                <button
                  type="button"
                  onClick={() => onSelect(path)}
                  className={[
                    "w-full flex items-center justify-between gap-2 rounded-lg px-2 py-2 font-mono text-[14px]",
                    selected
                      ? "bg-[rgba(192,240,70,0.1)] text-[var(--text-primary)] border border-[rgba(192,240,70,0.2)]"
                      : "text-[var(--text-secondary)] hover:bg-[rgba(255,255,255,0.04)]",
                  ].join(" ")}
                >
                  <span className="truncate">{name}</span>
                  {selected && <span className="repoviz-status-dot" aria-hidden />}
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
    if (parts.length === 1) {
      if (!folders.root) folders.root = [];
      folders.root.push(path);
      continue;
    }
    const folder = parts[0]!;
    if (!folders[folder]) folders[folder] = [];
    folders[folder].push(path);
  }
  return Object.entries(folders)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, files]) => ({
      name: name === "root" ? "files" : name,
      files: [...files].sort((a, b) => a.localeCompare(b)),
    }));
}