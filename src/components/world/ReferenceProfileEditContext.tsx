"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

type ReferenceProfileEditApi = {
  /** Bumps when the identity strip asks the profile panel to enter edit mode. */
  requestKey: number;
  requestEdit: () => void;
  /** True while a Character or Living World profile draft is open. */
  editing: boolean;
  setEditing: (editing: boolean) => void;
};

const ReferenceProfileEditContext = createContext<ReferenceProfileEditApi | null>(null);

/** Lets the reference identity strip start Character / Living World profile edit. */
export function ReferenceProfileEditProvider({ children }: { children: ReactNode }) {
  const [requestKey, setRequestKey] = useState(0);
  const [editing, setEditingState] = useState(false);
  const setEditing = useCallback((next: boolean) => setEditingState(next), []);
  const value = useMemo<ReferenceProfileEditApi>(
    () => ({
      requestKey,
      requestEdit: () => setRequestKey((key) => key + 1),
      editing,
      setEditing,
    }),
    [editing, requestKey, setEditing],
  );
  return <ReferenceProfileEditContext.Provider value={value}>{children}</ReferenceProfileEditContext.Provider>;
}

export function useReferenceProfileEditRequest(): ReferenceProfileEditApi | null {
  return useContext(ReferenceProfileEditContext);
}

/** Reports profile draft state so the identity strip can hide the duplicate edit action. */
export function useReferenceProfileEditState(editing: boolean) {
  const api = useReferenceProfileEditRequest();
  const setEditing = api?.setEditing;
  useEffect(() => {
    setEditing?.(editing);
    return () => setEditing?.(false);
  }, [editing, setEditing]);
}
