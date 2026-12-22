"use client";

import { useMemo } from "react";
import { countWords, formatWordCount } from "@/writing/wordCount";
import { WRITING } from "@/ui/labels";

export function WordCounts({
  text,
  selection,
  isChapter,
  otherChaptersWords,
  documentLabel,
  linkedSceneWords = 0,
}: {
  text: string;
  selection: { start: number; end: number };
  /** True for manuscript chapters and scenes, which count toward the book. */
  isChapter: boolean;
  /** Saved word total of the project's other manuscript chapters and scenes; only for manuscript text. */
  otherChaptersWords: number | null;
  documentLabel?: string;
  /** Saved words of scenes linked to this chapter. Already included in `otherChaptersWords`. */
  linkedSceneWords?: number;
}) {
  const liveWords = useMemo(() => countWords(text), [text]);
  const documentWords = liveWords + Math.max(0, linkedSceneWords);
  const selected = selection.end > selection.start ? text.slice(selection.start, selection.end) : "";
  const selectionWords = selected ? countWords(selected) : null;

  return (
    <div className="word-counts small">
      <span>
        {documentLabel ?? (isChapter ? WRITING.chapterCount : WRITING.documentCount)}: <strong>{formatWordCount(documentWords)}</strong>
        {linkedSceneWords > 0 ? <span className="muted"> ({WRITING.chapterIncludesScenes})</span> : null}
      </span>
      <span>
        {WRITING.selectionCount}:{" "}
        {selectionWords === null ? <span className="muted">none</span> : <strong>{formatWordCount(selectionWords)}</strong>}
      </span>
      {isChapter && otherChaptersWords !== null ? (
        <span>
          {WRITING.bookCount}: <strong>{formatWordCount(otherChaptersWords + liveWords)}</strong>{" "}
          <span className="muted">({WRITING.bookCountNote})</span>
        </span>
      ) : null}
    </div>
  );
}
