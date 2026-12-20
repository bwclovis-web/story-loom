"use client";

import { useEffect } from "react";

export function SeriesDetachResultFocus({ result }: { result: string | null }) {
  useEffect(() => {
    if (!result) return;
    document.getElementById("series-detach-result")?.focus();
  }, [result]);

  return null;
}
