"use client";

import { Component, type ReactNode } from "react";

type Props = {
  name: string;
  children: ReactNode;
  compact?: boolean;
};

type State = { failed: boolean };

export class PanelErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error) {
    if (process.env.NODE_ENV === "development") {
      console.error(`[repoviz] ${this.props.name} panel error`, error);
    }
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div
        className={
          this.props.compact
            ? "repoviz-frosted rounded-xl border border-[var(--border-panel)] px-3 py-2 text-[12px] text-[var(--text-muted)]"
            : "repoviz-frosted flex-1 m-2 rounded-2xl border border-[var(--border-panel)] flex items-center justify-center p-6 text-center min-h-[8rem]"
        }
        role="status"
      >
        <p className="text-[14px] text-[var(--text-secondary)]">
          {this.props.name} is temporarily unavailable. The rest of the workspace still
          works.
        </p>
      </div>
    );
  }
}