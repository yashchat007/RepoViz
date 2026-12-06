"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";

export type ClassNodeData = {
  name: string;
};

function ClassNodeComponent({ data }: NodeProps) {
  const d = data as ClassNodeData;

  return (
    <div className="repoviz-node w-[248px] rounded-2xl px-4 py-3.5 border border-[var(--class-border)] bg-[var(--class-fill)]">
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!left-[-7px] !w-3.5 !h-3.5 !opacity-100 !bg-[var(--bg-surface)] !border-2 !border-[rgba(192,240,70,0.55)] !rounded-full"
      />
      <p className="text-[15px] font-medium text-[var(--class-text)]">{d.name}</p>
      <p className="font-mono text-[12px] text-[var(--text-muted)] mt-1.5 lowercase">class</p>
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!right-[-7px] !w-3.5 !h-3.5 !opacity-100 !bg-[var(--bg-surface)] !border-2 !border-[rgba(192,240,70,0.55)] !rounded-full"
      />
    </div>
  );
}

export const ClassNode = memo(ClassNodeComponent);