"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

type NeighborLookup = (path: string) => ReadonlySet<string>;

type GraphInteractionValue = {
  hoverPath: string | null;
  setHoverPath: (path: string | null) => void;
  selectedPath: string | null;
  focusLocked: boolean;
  /** Hover focus, or click-selection when focus is locked. */
  focusPath: string | null;
  showAllEdges: boolean;
  visibleIds: ReadonlySet<string>;
  isNeighborOfFocus: (nodeId: string) => boolean;
};

const GraphInteractionContext = createContext<GraphInteractionValue | null>(null);

export function GraphInteractionProvider({
  children,
  selectedPath,
  focusLocked,
  showAllEdges,
  visibleIds,
  neighborLookup,
}: {
  children: ReactNode;
  selectedPath: string | null;
  focusLocked: boolean;
  showAllEdges: boolean;
  visibleIds: ReadonlySet<string>;
  neighborLookup: NeighborLookup;
}) {
  const [hoverPath, setHoverPathState] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const setHoverPath = useCallback((path: string | null) => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    if (path === null) {
      setHoverPathState(null);
      return;
    }
    debounceRef.current = setTimeout(() => {
      setHoverPathState(path);
    }, 45);
  }, []);

  const focusPath =
    hoverPath ?? (focusLocked && selectedPath ? selectedPath : null);

  const isNeighborOfFocus = useCallback(
    (nodeId: string) => {
      if (!focusPath) return true;
      if (nodeId === focusPath) return true;
      return neighborLookup(focusPath).has(nodeId);
    },
    [focusPath, neighborLookup],
  );

  const value = useMemo(
    (): GraphInteractionValue => ({
      hoverPath,
      setHoverPath,
      selectedPath,
      focusLocked,
      focusPath,
      showAllEdges,
      visibleIds,
      isNeighborOfFocus,
    }),
    [
      focusLocked,
      focusPath,
      hoverPath,
      isNeighborOfFocus,
      selectedPath,
      setHoverPath,
      showAllEdges,
      visibleIds,
    ],
  );

  return (
    <GraphInteractionContext.Provider value={value}>{children}</GraphInteractionContext.Provider>
  );
}

export function useGraphInteraction(): GraphInteractionValue {
  const ctx = useContext(GraphInteractionContext);
  if (!ctx) {
    throw new Error("useGraphInteraction must be used within GraphInteractionProvider");
  }
  return ctx;
}