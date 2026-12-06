"use client";

import { Handle, Position, type NodeProps } from "@xyflow/react";
import { memo } from "react";

export type ClassNodeData = {
  name: string;
};

function ClassNodeComponent({ data }: NodeProps) {
  const d = data as ClassNodeData;

  return (
    <div className="repoviz-node w-[200px] rounded-[14px] px-3.5 py-2.5 border border-[var(--class-border)] bg-[var(--class-fill)]">
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!left-[-5px] !w-2.5 !h-2.5 !opacity-100 !bg-[var(--bg-deep)] !border !border-[rgba(255,255,255,0.2)] !rounded-full"
      />
      <p className="text-[13px] font-medium text-[var(--class-text)]">{d.name}</p>
      <p className="font-mono text-[10px] text-[var(--text-muted)] mt-1 lowercase">class</p>
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!right-[-5px] !w-2.5 !h-2.5 !opacity-100 !bg-[var(--bg-deep)] !border !border-[rgba(255,255,255,0.2)] !rounded-full"
      />
    </div>
  );
}

export const ClassNode = memo(ClassNodeComponent);