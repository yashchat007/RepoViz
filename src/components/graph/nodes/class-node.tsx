"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";

export type ClassNodeData = {
  name: string;
  description: string;
};

function ClassNodeComponent({ data }: NodeProps) {
  const d = data as ClassNodeData;

  return (
    <div
      className="w-[220px] rounded-node px-3 py-2.5 border border-[var(--class-node-stroke)] bg-[var(--class-node-fill)]"
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!bg-[var(--edge-stroke)] !w-2 !h-2 !border-0"
      />
      <p className="text-[12px] font-semibold text-white">{d.name}</p>
      <p className="text-[11px] text-white/85 mt-1 leading-snug line-clamp-2">
        {d.description}
      </p>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!bg-[var(--edge-stroke)] !w-2 !h-2 !border-0"
      />
    </div>
  );
}

export const ClassNode = memo(ClassNodeComponent);