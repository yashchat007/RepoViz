"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";

export type ClassNodeData = {
  name: string;
};

function ClassNodeComponent({ data }: NodeProps) {
  const d = data as ClassNodeData;

  return (
    <div className="repoviz-node w-[200px] rounded-[10px] px-3 py-2 border border-[var(--class-border)] bg-[var(--class-fill)]">
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!opacity-0 !w-1 !h-1"
      />
      <p className="text-[13px] font-medium text-[var(--class-text)]">{d.name}</p>
      <p className="font-mono text-[10px] text-[var(--text-muted)] mt-1">
        class {d.name}
      </p>
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!opacity-0 !w-1 !h-1"
      />
    </div>
  );
}

export const ClassNode = memo(ClassNodeComponent);