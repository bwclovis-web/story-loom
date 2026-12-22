"use client";
import { Button, ButtonLink } from "@/components/ui/Atoms/Button";

import Link from "next/link";
import { ArrowLeft, Menu, SlidersHorizontal } from "lucide-react";
import {
  useActionState,
  useCallback,
  useDeferredValue,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { IssueList } from "@/components/IssueList";
import { CanvasReturnBanner } from "@/components/world/CanvasReturnBanner";
import { MarkdownView } from "@/components/MarkdownView";
import { type DraftOption } from "@/components/drafts/DraftControls";
import { StoryLoomMark } from "@/components/library/StoryLoomMark";
import { ContextRail, useContextRail } from "@/components/shell/ContextRail";
import { Banner } from "@/components/ui/Banner";
import { WritingSprint } from "@/components/writing/WritingSprint";
import { LabeledSwitch } from "@/components/ui/LabeledSwitch";
import { TextField } from "@/components/ui/TextField";
import { IconAnchor, IconButton } from "@/components/ui/IconButton";
import { MenuPopover } from "@/components/ui/MenuPopover";
import { HistoryIcon, MoreIcon } from "@/components/shell/icons";
import { useLayout } from "@/components/shell/LayoutContext";
import { setUnsaved } from "@/components/shell/unsaved";
import { submitWithoutReset } from "@/components/submitWithoutReset";
import { EditorToolbar, linkSeedFrom, shortcutHint, type FormatCommand, type LinkSeed } from "@/components/writing/EditorToolbar";
import { FindReplace, type DirectUndo } from "@/components/writing/FindReplace";
import { StyleCheckPanel } from "@/components/writing/StyleCheckPanel";
import { Proofreader, type ProofreadConfig } from "@/components/writing/Proofreader";
import { SelectionAssister } from "@/components/writing/SelectionAssister";
import { SpellingLanguageSelect } from "@/components/writing/SpellingLanguageSelect";
import type { EditorSurface } from "@/components/writing/EditorSurface";
import { CreateReferenceFromSelection } from "@/components/writing/CreateReferenceFromSelection";
import {
  MarkdownEditor,
  type EditorChrome,
  type UnresolvedNestedLock,
} from "@/components/writing/MarkdownEditor";
import { useReadAloud } from "@/components/writing/useReadAloud";
import { applyTextareaEdit, scrollTextareaToSelection, selectRange } from "@/components/writing/textareaEdit";
import { flagAt, SpellingPanel } from "@/components/writing/SpellingPanel";
import { useSpellcheck } from "@/components/writing/useSpellcheck";
import { WordCounts } from "@/components/writing/WordCounts";
import type { AuthorityStatus } from "@/domain/statuses";
import { normalizeNewlines } from "@/proofread/anchors";
import { composeChapterWithScenes, stripInlinedSceneBodies } from "@/writing/nestedSceneTail";
import { countWords } from "@/writing/wordCount";
import type { DictionaryWord } from "@/spelling/dictionary";
import { WriteModeSwitch } from "@/components/writing/WriteModeSwitch";
import { WriteProtectionRow } from "@/components/writing/WriteProtectionRow";
import { WriteSplitPane, type ManuscriptSplitOption } from "@/components/writing/WriteSplitPane";
import { useTypewriterScroll } from "@/components/writing/useTypewriterScroll";
import { WriteStatusBar } from "@/components/writing/WriteStatusBar";
import {
  ManuscriptSynopsisPanel,
  MarginCommentsPanel,
} from "@/components/writing/ManuscriptAnnotationPanels";
import { NamedSnapshotsStrip, TakeSnapshotDialog, type NamedSnapshotItem } from "@/components/writing/NamedSnapshots";
import type { MarginCommentView } from "@/server/services/manuscriptAnnotationService";
import { ANALYZE, ASSISTANT, MANUSCRIPT_SEARCH, MANUSCRIPT_STRUCTURE, NAV, RECORD, SHELL, tidySummary, WRITE, WRITING } from "@/ui/labels";
import type { WriteMode } from "@/writing/writeMode";
import { invertEdit } from "@/writing/findReplace";
import { minimalEdit, toggleInline } from "@/writing/markdownFormat";
import { tidyText } from "@/writing/tidy";
import { styleRangeHighlightEnd } from "@/writing/styleCheck";
import type { SpellChecker, SpellingLanguage } from "@/writing/spelling";
import { autosaveRecordAction, saveRecordAction, takeNamedSnapshotAction, type FormResult } from "../../actions";
import {
  extractSelectionAsSceneAction,
  linkReferenceAction,
  splitManuscriptAction,
} from "../../write/actions";
import { ManuscriptMetaFields } from "@/components/writing/ManuscriptMetaFields";
import { CodexSuggestBox } from "@/components/writing/CodexSuggestBox";
import { InsertReferenceControl } from "@/components/world/referencePicker/InsertReferenceControl";
import { insertReferenceTitleAt, type CodexEntry } from "@/writing/codexSuggest";
import { RecoveryBanner } from "@/writing/RecoveryBanner";
import { suggestSplitPeer } from "@/writing/splitPeers";
import { useAutosave } from "@/writing/useAutosave";
import { useLocalRecovery } from "@/writing/useLocalRecovery";
import { parseMarkdown } from "@/writing/markdownParse";
import { useRouter } from "next/navigation";
import {
  WriteContext,
  type AttachableSource,
  type ChoiceItem,
  type LinkedItem,
  type NoteItem,
  type PlotBeatItem,
  type SourceItem,
} from "./WriteContext";

const LOADABLE_FILE = /\.(md|markdown|txt)$/i;
const LOAD_MAX_BYTES = 5 * 1024 * 1024;

export function WriteEditor(props: {
  projectId: string;
  projectTitle: string;
  recordId: string;
  kind: "chapter" | "scene";
  revision: number;
  title: string;
  body: string;
  fieldsJson: string;
  authorityStatus: AuthorityStatus;
  isProtected: boolean;
  canvasBack?: { href: string; label: string } | { unavailable: true } | null;
  parent: { id: string; title: string } | null;
  /** Scenes nested under this chapter, in book order. Their text stays on the scene. */
  scenes?: ReadonlyArray<{
    id: string;
    title: string;
    body: string;
    fieldsJson: string;
    revision: number;
    protected: boolean;
  }>;
  /** Opens Find with this text, from a manuscript search result. */
  initialFind: { query: string; matchCase: boolean } | null;
  initialStyleRange: { start: number; end: number } | null;
  /** Selects a sensory occurrence without opening the Style check panel. */
  initialSensoryRange?: { start: number; end: number } | null;
  /** Selects a manuscript review finding without opening the Style check panel. */
  initialMraRange?: { start: number; end: number } | null;
  otherChaptersWords: number | null;
  spellingLanguage: SpellingLanguage;
  spellChecker: SpellChecker;
  dictionaryWords: DictionaryWord[];
  proofread: ProofreadConfig;
  selectionPresets?: import("@/server/services/promptPresetService").PromptPresetView[];
  beatPresets?: import("@/server/services/promptPresetService").PromptPresetView[];
  notes: NoteItem[];
  linked: LinkedItem[];
  sceneLocations: import("@/server/services/sceneLocationService").SceneLocationSet;
  choices: ChoiceItem[];
  sources: SourceItem[];
  attachableSources: AttachableSource[];
  draftScopeId: string | null;
  drafts?: DraftOption[];
  initialPins: import("@/server/services/readingPinService").ReadingPinView[];
  plotBeats: PlotBeatItem[];
  continuityFindings?: Array<{ key: string; title: string; detail: string; href: string; severity: string }>;
  characterCues?: import("@/domain/characterDevelopment").DevelopmentCue[];
  manuscriptSplitOptions: ManuscriptSplitOption[];
  preferredSplitIds: string[];
  /** Chapter and scene ids in book order for Alt+↑ / Alt+↓. */
  bookOrderIds?: readonly string[];
  codexEntries: CodexEntry[];
  styleCheckNames: readonly string[];
  synopsisBody: string;
  marginComments: MarginCommentView[];
  /** Author-named tip markers for the focused compare / restore strip. */
  namedSnapshots: NamedSnapshotItem[];
  /** Status, protection, history and compare, rendered by the server below the text. */
  details: ReactNode;
  /** Optional read-only Write workspace panel, such as Sensory analysis. */
  sensoryPanel?: ReactNode;
}) {
  const idPrefix = useId();
  const editorId = `${idPrefix}-text`;
  const contextId = `${idPrefix}-context`;
  const findId = `${idPrefix}-find`;
  const spellId = `${idPrefix}-spell`;
  const styleId = `${idPrefix}-style`;
  const router = useRouter();
  const { layout, updateLayout, writeMode, setWriteMode, setWriteScreen, openMainMenu } = useLayout();
  const showNestedScenes = layout.showNestedScenes;
  const chromeRef = useRef<HTMLElement>(null);
  const topbarRef = useRef<HTMLDivElement>(null);
  const insetRef = useRef<HTMLDivElement>(null);
  const statusRef = useRef<HTMLElement>(null);
  const rail = useContextRail();

  const [state, action, pending] = useActionState<FormResult, FormData>(
    saveRecordAction.bind(null, props.projectId, props.recordId),
    { ok: true },
  );
  const formRef = useRef<HTMLFormElement>(null);
  const bodyRef = useRef<EditorSurface | null>(null);
  /** Spoken text captured on mousedown before focus would collapse the CM selection. */
  const spokenPassRef = useRef("");
  // The text box reports line endings as "\n"; keep offsets in the same terms.
  const savedText = normalizeNewlines(props.body);
  const [sceneList, setSceneList] = useState(props.scenes ?? []);
  const [unresolvedNestedLocks, setUnresolvedNestedLocks] = useState<readonly UnresolvedNestedLock[]>([]);
  const nestedScenesForEditor = props.kind === "chapter" && showNestedScenes ? sceneList : [];
  const sceneLinks = useMemo(
    () =>
      props.kind === "chapter"
        ? sceneList.map((scene) => ({
            id: scene.id,
            title: scene.title,
            body: scene.body,
            href: `/projects/${encodeURIComponent(props.projectId)}/records/${encodeURIComponent(scene.id)}`,
          }))
        : [],
    [props.kind, props.projectId, sceneList],
  );
  const linkedSceneWords = useMemo(
    () => (props.kind === "chapter" ? sceneList.reduce((sum, scene) => sum + countWords(scene.body), 0) : 0),
    [props.kind, sceneList],
  );
  const activeDraftKind = props.drafts?.find((draft) => draft.id === props.draftScopeId)?.kind ?? null;
  const composedChapter = useMemo(
    () => composeChapterWithScenes(savedText, nestedScenesForEditor),
    [savedText, nestedScenesForEditor],
  );
  const hasUnresolvedNestedLocks = unresolvedNestedLocks.length > 0;
  const [text, setText] = useState(savedText);
  const [title, setTitle] = useState(props.title);
  const [fields, setFields] = useState(props.fieldsJson);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  // Raw by default: Live Markdown can make a selected passage look like a second copy.
  const [editorChrome, setEditorChrome] = useState<EditorChrome>("raw");
  const [unlocked, setUnlocked] = useState(false);
  const [unlockedRevision, setUnlockedRevision] = useState(props.revision);
  const [knownRevision, setKnownRevision] = useState(props.revision);
  const [serverBaseline, setServerBaseline] = useState({
    title: props.title,
    body: savedText,
    fields: props.fieldsJson,
  });
  const [language, setLanguage] = useState(props.spellingLanguage);
  const [directUndo, setDirectUndo] = useState<DirectUndo[]>([]);
  const [checker, setChecker] = useState(props.spellChecker);
  const [words, setWords] = useState(props.dictionaryWords);
  const [findOpen, setFindOpen] = useState(props.initialFind !== null);
  const [spellOpen, setSpellOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(props.initialStyleRange !== null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [snapshotOpen, setSnapshotOpen] = useState(false);
  const [snapshotPending, setSnapshotPending] = useState(false);
  const [snapshotError, setSnapshotError] = useState<string | null>(null);
  const [namedSnapshots, setNamedSnapshots] = useState(props.namedSnapshots);
  const [splitTitle, setSplitTitle] = useState("");
  const [splitError, setSplitError] = useState<string | null>(null);
  const [splitPending, setSplitPending] = useState(false);
  const splitDialogRef = useRef<HTMLDialogElement>(null);
  const [extractTitle, setExtractTitle] = useState("");
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractPending, setExtractPending] = useState(false);
  const [extractRange, setExtractRange] = useState<{ start: number; end: number; text: string } | null>(null);
  const extractDialogRef = useRef<HTMLDialogElement>(null);
  /** Last non-empty chapter selection — survives focus moves into menus/dialogs. */
  const lastChapterSelectionRef = useRef<{ start: number; end: number; text: string } | null>(null);
  const [linkRequest, setLinkRequest] = useState<(LinkSeed & { id: number }) | null>(null);
  /** "notice" shows even with nothing unsaved and clears on the next keystroke. */
  const [loadNote, setLoadNote] = useState<{ tone: "info" | "error" | "notice"; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const editable = !props.isProtected || unlocked;

  const spell = useSpellcheck({ enabled: checker === "app", language, text, words });
  const appUnderlines = checker === "app" && spell.status !== "error";
  const { flagsFor } = spell;
  const flags = useMemo(() => (appUnderlines ? flagsFor(text) : []), [appUnderlines, flagsFor, text]);
  const overlayText = useDeferredValue(text);
  const overlayFlags = useMemo(() => (appUnderlines ? flagsFor(overlayText) : []), [appUnderlines, flagsFor, overlayText]);
  const readAloud = useReadAloud(selection.start !== selection.end ? text.slice(selection.start, selection.end) : text);
  const selectionText = selection.start !== selection.end ? text.slice(selection.start, selection.end) : "";
  const deferredSelection = useDeferredValue(selection);

  if (unlockedRevision !== props.revision) {
    setUnlockedRevision(props.revision);
    setUnlocked(false);
  }
  if (props.revision > knownRevision) {
    setKnownRevision(props.revision);
    setServerBaseline({ title: props.title, body: savedText, fields: props.fieldsJson });
  }
  if (state.ok && state.revision && state.revision > knownRevision) {
    setKnownRevision(state.revision);
    setServerBaseline({ title, body: text, fields });
  }

  // Unsaved means the server has not acknowledged what is on screen.
  const dirty = text !== serverBaseline.body || title !== serverBaseline.title || fields !== serverBaseline.fields;
  const autosave = useAutosave({
    enabled: !props.isProtected && !hasUnresolvedNestedLocks,
    dirty,
    revision: knownRevision,
    title,
    body: text,
    fields,
    save: (payload) => autosaveRecordAction(props.projectId, props.recordId, payload),
    onRevision: (revision) => {
      setKnownRevision(revision);
      setServerBaseline({ title, body: text, fields });
    },
  });
  const saveStatus = pending
    ? WRITE.saving
    : hasUnresolvedNestedLocks
      ? WRITE.nestedLocksBlockedSave
      : autosave.status === "saving" || autosave.status === "scheduled"
        ? WRITE.autosaving
        : !state.ok
          ? WRITE.notSaved
          : autosave.status === "error"
            ? WRITE.autosaveError
            : dirty
              ? props.isProtected && !unlocked
                ? `${WRITE.unsaved} · ${WRITE.protectedReadOnly}`
                : WRITE.unsaved
              : autosave.status === "saved"
                ? WRITE.autosaved
                : WRITE.savedRevision(knownRevision);
  const statusTone =
    pending || autosave.status === "saving" || autosave.status === "scheduled" || snapshotPending
      ? "busy"
      : !state.ok || autosave.status === "error" || hasUnresolvedNestedLocks
        ? "error"
        : dirty
          ? "dirty"
          : "saved";

  const unresolvedLockWarning = (() => {
    if (!hasUnresolvedNestedLocks) return null;
    const titles = unresolvedNestedLocks
      .map((u) => u.sceneTitle?.trim() || sceneList.find((s) => s.id === u.sceneId)?.title?.trim() || "")
      .filter(Boolean);
    if (titles.length > 0) return WRITE.nestedLocksUnresolvedNamed(titles);
    if (unresolvedNestedLocks.some((u) => u.sceneId || u.sceneTitle)) return WRITE.nestedLocksUnresolvedUnknown;
    return WRITE.nestedLocksUnresolved;
  })();

  const rebuildNestedSceneLocks = () => {
    const body = bodyRef.current;
    const liveChapter = body?.value ?? text;
    const chapter = showNestedScenes
      ? stripInlinedSceneBodies(liveChapter, sceneList)
      : liveChapter;
    if (chapter !== text) setText(chapter);
    body?.setComposedChapter?.(chapter, showNestedScenes ? sceneList : []);
    setUnresolvedNestedLocks([]);
  };

  // Keep the editor document aligned with the Nested scenes preference. The
  // Markdown surface mounts once from initialDoc; without this, restoring the
  // preference from the layout cookie can leave stale or partial nest text that
  // looks like uneditable chapter prose. Prefer the live surface value so an
  // in-flight keystroke is not wiped when scene props churn.
  useEffect(() => {
    const body = bodyRef.current;
    if (!body?.setComposedChapter) return;
    const chapter = body.value ?? text;
    body.setComposedChapter(chapter, showNestedScenes ? sceneList : []);
    setUnresolvedNestedLocks([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only recompose on nest toggle / scene identity
  }, [showNestedScenes, sceneList]);


  const unsavedKey = `editor-${props.recordId}`;
  const splitPeers = props.manuscriptSplitOptions.filter((o) => o.id !== props.recordId);
  const splitRecordId = layout.writeSplitRecordId;
  const splitOpen =
    writeMode !== "companion" &&
    splitRecordId !== null &&
    splitRecordId !== props.recordId &&
    splitPeers.some((o) => o.id === splitRecordId);
  const setSplitOpen = (on: boolean) => {
    if (!on) {
      updateLayout({ writeSplitRecordId: null });
      return;
    }
    const remembered =
      splitRecordId && splitRecordId !== props.recordId && splitPeers.some((o) => o.id === splitRecordId)
        ? splitRecordId
        : null;
    const next =
      remembered ?? suggestSplitPeer(props.manuscriptSplitOptions, props.recordId, props.preferredSplitIds);
    if (next) updateLayout({ writeSplitRecordId: next });
  };
  useEffect(() => {
    if (!splitRecordId) return;
    const valid = props.manuscriptSplitOptions.some((o) => o.id === splitRecordId && o.id !== props.recordId);
    if (!valid) updateLayout({ writeSplitRecordId: null });
  }, [splitRecordId, props.recordId, props.manuscriptSplitOptions, updateLayout]);
  useTypewriterScroll(
    bodyRef,
    writeMode === "focus" && layout.typewriterScroll,
    `${text.length}:${selection.start}:${selection.end}`,
  );
  useLayoutEffect(() => {
    const range = props.initialMraRange ?? props.initialSensoryRange ?? props.initialStyleRange;
    if (!range) return;
    const ta = bodyRef.current;
    if (!ta) return;
    const end = Math.min(
      props.initialSensoryRange && !props.initialMraRange
        ? range.end
        : styleRangeHighlightEnd(range.start, range.end),
      ta.value.length,
    );
    const start = Math.min(range.start, end);
    selectRange(ta, start, end);
    scrollTextareaToSelection(ta);
  }, [props.initialMraRange, props.initialSensoryRange, props.initialStyleRange]);
  useEffect(() => {
    setUnsaved(unsavedKey, dirty);
    return () => setUnsaved(unsavedKey, false);
  }, [unsavedKey, dirty]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const readSelection = useCallback(() => {
    const ta = bodyRef.current;
    if (ta) setSelection({ start: ta.selectionStart, end: ta.selectionEnd });
  }, []);

  const [previewOpen, setPreviewOpen] = useState(false);
  const previewDoc = useMemo(() => parseMarkdown(overlayText), [overlayText]);
  const recoveryBaseline = useMemo(
    () => ({ title: serverBaseline.title, body: serverBaseline.body, fields: serverBaseline.fields }),
    [serverBaseline.title, serverBaseline.body, serverBaseline.fields],
  );
  const currentDraft = useMemo(() => ({ title, body: text, fields }), [title, text, fields]);
  const recovery = useLocalRecovery({
    recordId: props.recordId,
    revision: knownRevision,
    baseline: recoveryBaseline,
    current: currentDraft,
    enabled: true,
    saved: !dirty,
    onRestore: (draft) => {
      setTitle(draft.title);
      setText(normalizeNewlines(draft.body));
      setFields(draft.fields);
      const titleInput = formRef.current?.querySelector<HTMLInputElement>('input[name="title"]');
      if (titleInput) titleInput.value = draft.title;
      const fieldsBox = formRef.current?.querySelector<HTMLTextAreaElement>('textarea[name="fields"]');
      if (fieldsBox) fieldsBox.value = draft.fields;
      const body = bodyRef.current;
      if (body) {
        body.value = draft.body;
        const end = body.value.length;
        body.setSelectionRange(end, end);
        setSelection({ start: end, end });
      }
    },
  });

  const onBodyChange = (next: string) => {
    setText(next);
    readSelection();
    if (loadNote?.tone === "notice") setLoadNote(null);
    if (directUndo.length > 0) setDirectUndo([]);
  };

  /** Runs a formatting command as one edit the browser's undo can reverse, then restores the selection. */
  const format = (command: FormatCommand) => {
    const ta = bodyRef.current;
    if (!ta || !editable) return;
    const before = ta.value;
    const result = command(before, { start: ta.selectionStart, end: ta.selectionEnd });
    const edit = minimalEdit(before, result.edit);
    if (edit.start !== edit.end || edit.text !== "") {
      const how = applyTextareaEdit(ta, edit);
      if (how === "direct") setDirectUndo((stack) => [...stack, { inverse: invertEdit(before, edit), inserted: edit.text }]);
    }
    ta.focus();
    ta.setSelectionRange(result.selection.start, result.selection.end);
    readSelection();
  };

  /** Fills the editor from a file as one undoable edit. Saving is left to the author. */
  const loadFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = "";
    const ta = bodyRef.current;
    if (!file || !ta) return;
    if (!editable) return setLoadNote({ tone: "error", text: WRITE.loadNotEditable });
    if (!LOADABLE_FILE.test(file.name)) return setLoadNote({ tone: "error", text: WRITE.loadWrongType });
    if (file.size > LOAD_MAX_BYTES) return setLoadNote({ tone: "error", text: WRITE.loadTooLarge });
    const raw = await file.text();
    const loaded = normalizeNewlines(raw.replace(/^\uFEFF/, ""));
    if (!loaded.trim()) return setLoadNote({ tone: "error", text: WRITE.loadEmpty });
    const before = ta.value;
    if (before.trim() && before !== loaded && !window.confirm(WRITE.loadConfirm(file.name))) return;
    const edit = { start: 0, end: before.length, text: loaded };
    if (applyTextareaEdit(ta, edit) === "direct") {
      setDirectUndo((stack) => [...stack, { inverse: invertEdit(before, edit), inserted: edit.text }]);
    }
    ta.setSelectionRange(0, 0);
    ta.scrollTop = 0;
    readSelection();
    const warning = raw.includes("\uFFFD") ? ` ${WRITE.loadNotUtf8}` : "";
    setLoadNote({ tone: "info", text: `${WRITE.loadedFile(file.name)}${warning}` });
  };

  /** Tidies the whole text as one undoable edit. Saving is left to the author. */
  const tidy = () => {
    const ta = bodyRef.current;
    if (!ta) return;
    if (!editable) return setLoadNote({ tone: "error", text: WRITE.tidyNotEditable });
    const before = ta.value;
    const result = tidyText(before);
    if (!result.changed) return setLoadNote({ tone: "notice", text: WRITE.alreadyTidy });
    const edit = minimalEdit(before, { start: 0, end: before.length, text: result.text });
    if (applyTextareaEdit(ta, edit) === "direct") {
      setDirectUndo((stack) => [...stack, { inverse: invertEdit(before, edit), inserted: edit.text }]);
    }
    ta.focus();
    ta.setSelectionRange(edit.start, edit.start);
    readSelection();
    setLoadNote({ tone: "info", text: WRITE.tidied(tidySummary(result.report)) });
  };

  // Layout changes hide panels with CSS only, so the text box, its selection and its undo history stay mounted.
  const savedSelection = useRef<{ start: number; end: number } | null>(null);
  const returnMode = useRef<WriteMode>(writeMode === "focus" ? "desk" : writeMode);
  const selectMode = (mode: WriteMode) => {
    const ta = bodyRef.current;
    if (ta) savedSelection.current = { start: ta.selectionStart, end: ta.selectionEnd };
    if (mode === writeMode) {
      if (mode === "companion" && !rail.visible) rail.toggle();
      return;
    }
    if (mode !== "focus") returnMode.current = mode;
    setWriteMode(mode);
  };

  useEffect(() => {
    if (snapshotPending) return;
    setNamedSnapshots(props.namedSnapshots);
  }, [props.namedSnapshots, snapshotPending]);

  useEffect(() => {
    const next = props.scenes ?? [];
    setSceneList((prev) => {
      if (
        prev.length === next.length &&
        prev.every(
          (scene, index) =>
            scene.id === next[index]?.id &&
            scene.title === next[index]?.title &&
            scene.body === next[index]?.body &&
            scene.revision === next[index]?.revision &&
            scene.protected === next[index]?.protected &&
            scene.fieldsJson === next[index]?.fieldsJson,
        )
      ) {
        return prev;
      }
      return [...next];
    });
  }, [props.scenes]);

  const openNotesPanel = () => {
    updateLayout({ contextTab: "notes", contextHidden: false });
    selectMode("companion");
  };

  const [codexPreviewRequest, setCodexPreviewRequest] = useState<{ recordId: string; key: number } | null>(null);

  const openCodexInRail = (entry: { id: string }) => {
    updateLayout({ contextTab: "references", contextHidden: false });
    selectMode("companion");
    setCodexPreviewRequest((prev) => ({ recordId: entry.id, key: (prev?.key ?? 0) + 1 }));
  };

  const openSnapshotDialog = () => {
    setSnapshotError(null);
    setSnapshotOpen(true);
  };

  const takeSnapshot = async (label: string) => {
    if (dirty && props.isProtected && !unlocked) {
      setSnapshotError(WRITE.takeSnapshotProtected);
      return;
    }
    setSnapshotPending(true);
    setSnapshotError(null);
    try {
      const result = await takeNamedSnapshotAction(props.projectId, props.recordId, {
        expectedRevision: knownRevision,
        title,
        body: text,
        fields,
        authorityStatus: props.authorityStatus,
        unlockProtected: unlocked,
        label,
      });
      if (!result.ok) {
        setSnapshotError(result.issues?.map((i) => i.message).join(" ") || result.message || WRITE.notSaved);
        return;
      }
      if (result.revision) {
        setKnownRevision(result.revision);
        setServerBaseline({ title, body: text, fields });
      }
      if (result.label && result.revision) {
        setNamedSnapshots((prev) => {
          const without = prev.filter((s) => s.revisionNumber !== result.revision);
          return [{ revisionNumber: result.revision!, label: result.label! }, ...without].sort(
            (a, b) => b.revisionNumber - a.revisionNumber,
          );
        });
      }
      setSnapshotOpen(false);
      setLoadNote({ tone: "notice", text: result.message ?? WRITE.snapshotSaved });
      router.refresh();
    } finally {
      setSnapshotPending(false);
    }
  };
  useLayoutEffect(() => {
    setWriteScreen(true);
    return () => setWriteScreen(false);
  }, [setWriteScreen]);
  useLayoutEffect(() => {
    const chrome = chromeRef.current;
    const topbar = topbarRef.current;
    const inset = insetRef.current;
    const status = statusRef.current;
    if (!chrome) return;
    const apply = () => {
      const topbarH = topbar?.offsetHeight ?? 0;
      const insetH = inset?.offsetHeight ?? 0;
      document.documentElement.style.setProperty("--write-topbar-h", `${topbarH}px`);
      document.documentElement.style.setProperty("--write-chrome-h", `${topbarH + insetH}px`);
      if (status) document.documentElement.style.setProperty("--write-status-h", `${status.offsetHeight}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(chrome);
    if (topbar) observer.observe(topbar);
    if (inset) observer.observe(inset);
    if (status) observer.observe(status);
    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty("--write-chrome-h");
      document.documentElement.style.removeProperty("--write-topbar-h");
      document.documentElement.style.removeProperty("--write-status-h");
    };
  }, []);
  useEffect(() => {
    const ta = bodyRef.current;
    const sel = savedSelection.current;
    if (!ta || !sel) return;
    savedSelection.current = null;
    ta.focus({ preventScroll: true });
    ta.setSelectionRange(sel.start, sel.end);
  }, [writeMode]);
  useEffect(() => {
    if (writeMode !== "focus") return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape" && !e.defaultPrevented) {
        e.preventDefault();
        selectMode(returnMode.current);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const bookOrderIds = props.bookOrderIds ?? [];
  const bookIndex = bookOrderIds.indexOf(props.recordId);
  const prevBookId = bookIndex > 0 ? bookOrderIds[bookIndex - 1] : null;
  const nextBookId = bookIndex >= 0 && bookIndex < bookOrderIds.length - 1 ? bookOrderIds[bookIndex + 1] : null;
  const goBookNeighbor = (id: string | null) => {
    if (!id || dirty) {
      if (dirty && !window.confirm(WRITE.leaveUnsaved)) return;
    }
    if (!id) return;
    router.push(`/projects/${encodeURIComponent(props.projectId)}/records/${encodeURIComponent(id)}`);
  };
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        // Allow navigation from the manuscript text box; block only from other fields when typing modifiers alone.
      }
      e.preventDefault();
      goBookNeighbor(e.key === "ArrowUp" ? prevBookId : nextBookId);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const focusFind = useRef(false);
  const openFind = () => {
    if (findOpen) {
      document.getElementById(findId)?.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    focusFind.current = true;
    setFindOpen(true);
  };
  useEffect(() => {
    if (!findOpen || !focusFind.current) return;
    focusFind.current = false;
    document.getElementById(findId)?.querySelector<HTMLInputElement>("input")?.focus();
  });

  const onFormKey = (e: KeyboardEvent<HTMLFormElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    if (!mod || e.altKey) return;
    const key = e.key.toLowerCase();
    const surface = bodyRef.current;
    const inText = !!surface && !!surface.containsElement?.(e.target);
    if (key === "s" && !e.shiftKey) {
      e.preventDefault();
      if (!editable) return;
      formRef.current?.requestSubmit();
    } else if (key === "f" && e.shiftKey) {
      e.preventDefault();
      selectMode(writeMode === "focus" ? returnMode.current : "focus");
    } else if (key === "f") {
      e.preventDefault();
      openFind();
    } else if (inText && surface && !e.shiftKey && (key === "b" || key === "i")) {
      e.preventDefault();
      format((t, s) => toggleInline(t, s, key === "b" ? "bold" : "italic"));
    } else if (inText && surface && !e.shiftKey && key === "k") {
      e.preventDefault();
      const seed = linkSeedFrom(surface);
      setLinkRequest((prev) => ({ ...seed, id: (prev?.id ?? 0) + 1 }));
    }
  };

  const documentLabel = props.kind === "scene" ? WRITING.sceneCount : WRITING.chapterCount;

  const rememberChapterSelection = (start: number, end: number, chapter: string) => {
    if (start >= end) return;
    lastChapterSelectionRef.current = { start, end, text: chapter.slice(start, end) };
  };

  const openExtractDialog = () => {
    if (dirty) {
      setLoadNote({ tone: "error", text: MANUSCRIPT_STRUCTURE.extractSceneSaveFirst });
      return;
    }
    const surface = bodyRef.current;
    const chapter = surface?.value ?? text;
    let start = surface?.selectionStart ?? selection.start;
    let end = surface?.selectionEnd ?? selection.end;
    let selected = start < end ? chapter.slice(start, end) : "";
    if (!selected.trim()) {
      const last = lastChapterSelectionRef.current;
      if (last?.text.trim()) {
        start = last.start;
        end = last.end;
        selected = last.text;
      }
    }
    if (!selected.trim()) {
      setLoadNote({ tone: "error", text: MANUSCRIPT_STRUCTURE.extractSceneNeedSelection });
      return;
    }
    rememberChapterSelection(start, end, chapter);
    setExtractRange({ start, end, text: selected });
    setExtractTitle("");
    setExtractError(null);
    extractDialogRef.current?.showModal();
  };

  return (
    <div className="write-layout">
      <div className="write-main">
        <CanvasReturnBanner back={props.canvasBack ?? null} />
        <form
          ref={formRef}
          onSubmit={(event) => {
            if (hasUnresolvedNestedLocks) {
              event.preventDefault();
              setLoadNote({ tone: "error", text: WRITE.nestedLocksBlockedSave });
              return;
            }
            submitWithoutReset(action)(event);
          }}
          onKeyDown={onFormKey}
          className="write-form"
        >
          <input type="hidden" name="expectedRevision" value={knownRevision} />
          <input type="hidden" name="authorityStatus" value={props.authorityStatus} />
          {/* Saved manuscript body for read-only Write panels. Not submitted. */}
          <input type="hidden" value={serverBaseline.body} readOnly data-saved-manuscript-body="" />

          <header className="write-header write-chrome" ref={chromeRef}>
            <div className="write-topbar" ref={topbarRef}>
              <div className="write-brand">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="write-menu"
                  aria-label={SHELL.openMenu}
                  onClick={openMainMenu}
                  icon={<Menu size={18} strokeWidth={1.75} />}
                />
                <Link href="/" className="brand write-brand-link" aria-label={NAV.brand}>
                  <StoryLoomMark className="brand-mark" />
                  <span className="brand-text">{NAV.brand}</span>
                </Link>
                <span className="write-project-sep" aria-hidden="true">
                  |
                </span>
                <span className="write-project-name">{props.projectTitle}</span>
              </div>
              <div className="write-actions">
                <WritingSprint />
                <p className={`save-status ${statusTone}`} role="status">
                  {saveStatus}
                </p>
                <Button
                  type="submit"
                  disabled={pending || !editable || hasUnresolvedNestedLocks}
                  aria-keyshortcuts="Control+S"
                  title={
                    hasUnresolvedNestedLocks
                      ? WRITE.nestedLocksBlockedSave
                      : !editable
                        ? WRITE.protectedReadOnly
                        : `${WRITE.save} (${shortcutHint("S")})`
                  }
                  size="sm"
                >
                  {WRITE.save}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={pending || snapshotPending}
                  onClick={openSnapshotDialog}
                  title={WRITE.takeSnapshot}
                >
                  {WRITE.takeSnapshot}
                </Button>
                <IconAnchor tip="tip" href="#history" aria-label={WRITE.versionHistory}>
                  <HistoryIcon />
                </IconAnchor>
                <MenuPopover
                  label={WRITE.more}
                  open={menuOpen}
                  onOpenChange={setMenuOpen}
                  align="end"
                  as="ul"
                  menuId={`${idPrefix}-menu`}
                  trigger={
                    <IconButton tip="end" aria-label={WRITE.more}>
                      <MoreIcon />
                    </IconButton>
                  }
                >
                  <li>
                    <a className="menu-item" href="#record-status">
                      {RECORD.statusHeading}
                    </a>
                  </li>
                  <li>
                    <a className="menu-item" href="#record-protection">
                      {RECORD.protectionHeading}
                    </a>
                  </li>
                  <li>
                    <button type="button" className="menu-item" onClick={openSnapshotDialog}>
                      {WRITE.takeSnapshot}
                    </button>
                  </li>
                  <li>
                    <a className="menu-item" href="#named-snapshots">
                      {WRITE.openNamedSnapshots}
                    </a>
                  </li>
                  <li>
                    <a className="menu-item" href="#history">
                      {RECORD.historyHeading}
                    </a>
                  </li>
                  <li>
                    <a className="menu-item" href="#compare">
                      {RECORD.compareHeading}
                    </a>
                  </li>
                  <li>
                    <button type="button" className="menu-item" onClick={openNotesPanel}>
                      {WRITE.openNotes}
                    </button>
                  </li>
                  <li>
                    <a className="menu-item" href="#margin-comments">
                      {WRITE.openMarginComments}
                    </a>
                  </li>
                  <li>
                    <a
                      className="menu-item"
                      href={`/projects/${encodeURIComponent(props.projectId)}/write/replace`}
                    >
                      {MANUSCRIPT_SEARCH.replaceAcross}
                    </a>
                  </li>
                  <li>
                    <a className="menu-item" href={`#${idPrefix}-fields`}>
                      {WRITE.structuredFields}
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="menu-item"
                      disabled={!editable || splitPending}
                      title={editable ? MANUSCRIPT_STRUCTURE.split : WRITE.protectedReadOnly}
                      onClick={() => {
                        if (dirty) {
                          setLoadNote({ tone: "error", text: MANUSCRIPT_STRUCTURE.splitSaveFirst });
                          return;
                        }
                        const body = bodyRef.current?.value ?? text;
                        const at = selection.start;
                        if (at <= 0 || at >= body.length) {
                          setLoadNote({ tone: "error", text: MANUSCRIPT_STRUCTURE.splitEdge });
                          return;
                        }
                        setSplitTitle("");
                        setSplitError(null);
                        splitDialogRef.current?.showModal();
                      }}
                    >
                      {MANUSCRIPT_STRUCTURE.split}
                    </button>
                  </li>
                  {props.kind === "chapter" ? (
                    <li>
                      <button
                        type="button"
                        className="menu-item"
                        disabled={!editable || extractPending || selection.start >= selection.end}
                        title={
                          !editable
                            ? WRITE.protectedReadOnly
                            : selection.start >= selection.end
                              ? MANUSCRIPT_STRUCTURE.extractSceneNeedSelection
                              : MANUSCRIPT_STRUCTURE.extractScene
                        }
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={openExtractDialog}
                      >
                        {MANUSCRIPT_STRUCTURE.extractScene}
                      </button>
                    </li>
                  ) : null}
                  <li>
                    <button
                      type="button"
                      className="menu-item"
                      disabled={!editable}
                      title={editable ? undefined : WRITE.loadNotEditable}
                      onClick={() => fileRef.current?.click()}
                    >
                      {WRITE.loadFromFile}
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="menu-item"
                      disabled={!editable}
                      title={editable ? undefined : WRITE.tidyNotEditable}
                      onClick={tidy}
                    >
                      {WRITE.tidy}
                    </button>
                  </li>
                </MenuPopover>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".md,.markdown,.txt,text/markdown,text/plain"
                  hidden
                  aria-label={WRITE.loadFromFile}
                  onChange={(e) => void loadFile(e)}
                />
              </div>
            </div>
            <div className="write-chrome-inset" ref={insetRef}>
            <div className="write-title-row">
              <div className="write-title-block">
                {props.parent ? (
                  <p className="write-crumb small muted">
                    {WRITE.inChapter}{" "}
                    <Link href={`/projects/${encodeURIComponent(props.projectId)}/records/${encodeURIComponent(props.parent.id)}`}>
                      {props.parent.title}
                    </Link>
                  </p>
                ) : null}
                <h1 className="write-title">
                  <input
                    type="text"
                    name="title"
                    aria-label={WRITE.documentTitle}
                    defaultValue={props.title}
                    required
                    spellCheck
                    lang={language}
                    onInput={(e) => setTitle(e.currentTarget.value)}
                  />
                </h1>
              </div>
              <div className="write-title-tools">
                {splitPeers.length > 0 ? (
                  <LabeledSwitch label={WRITE.splitView} checked={splitOpen} onCheckedChange={setSplitOpen} />
                ) : null}
                <LabeledSwitch
                  label={WRITE.liveMarkdown}
                  checked={editorChrome === "live"}
                  onCheckedChange={(on) => {
                    setEditorChrome(on ? "live" : "raw");
                    // Live already paints formatted prose; a side Preview would duplicate it.
                    if (on) setPreviewOpen(false);
                  }}
                />
                <LabeledSwitch
                  label={WRITE.preview}
                  checked={previewOpen}
                  onCheckedChange={(on) => {
                    setPreviewOpen(on);
                    // Side-by-side Preview pairs with raw Markdown in the editor.
                    if (on) setEditorChrome("raw");
                  }}
                />
                {props.kind === "chapter" && sceneList.length > 0 ? (
                  <LabeledSwitch
                    label={WRITE.nestedScenes}
                    hint={WRITE.nestedScenesHint}
                    checked={showNestedScenes}
                    onCheckedChange={(on) => {
                      updateLayout({ showNestedScenes: on });
                      const body = bodyRef.current;
                      const nextScenes = on ? sceneList : [];
                      if (body?.setComposedChapter) body.setComposedChapter(text, nextScenes);
                      setUnresolvedNestedLocks([]);
                    }}
                  />
                ) : null}
                <WriteModeSwitch mode={writeMode} onChange={selectMode} />
              </div>
            </div>
            <WriteProtectionRow
              drafts={props.drafts ?? []}
              activeDraftId={props.draftScopeId}
              isProtected={props.isProtected}
              unlocked={unlocked}
              onUnlocked={setUnlocked}
            />
            <RecoveryBanner pending={recovery.pending} onRestore={recovery.restore} onDiscard={recovery.discard} />
            {unresolvedLockWarning ? (
              <Banner tone="warn" role="status">
                <p>{unresolvedLockWarning}</p>
                <p className="small muted" style={{ marginTop: "0.35rem" }}>
                  {WRITE.nestedLocksUnresolved}
                </p>
                <div className="row wrap" style={{ marginTop: "0.5rem", gap: "0.5rem" }}>
                  <Button type="button" size="sm" onClick={rebuildNestedSceneLocks}>
                    {WRITE.nestedLocksRebuild}
                  </Button>
                </div>
              </Banner>
            ) : null}
            {props.kind === "chapter" && showNestedScenes && sceneList.length > 0 && !hasUnresolvedNestedLocks ? (
              <Banner tone="info" role="status" className="write-nested-banner">
                <p>{WRITE.nestedScenesActive(sceneList.length)}</p>
              </Banner>
            ) : null}
            {!state.ok ? <IssueList issues={state.issues ?? []} /> : null}
            {!state.ok && state.message ? <Banner tone="error">{state.message}</Banner> : null}
            {loadNote && (loadNote.tone !== "info" || dirty) ? (
              <Banner tone={loadNote.tone === "error" ? "error" : "info"} className="load-note">
                {loadNote.text}
              </Banner>
            ) : null}
            <EditorToolbar
              editorId={editorId}
              textareaRef={bodyRef}
              text={text}
              selection={selection}
              editable={editable}
              onFormat={format}
              onHistory={readSelection}
              findId={findId}
              findOpen={findOpen}
              onToggleFind={() => (findOpen ? setFindOpen(false) : openFind())}
              spellId={spellId}
              spellOpen={spellOpen}
              onToggleSpell={() => setSpellOpen((open) => !open)}
              styleId={styleId}
              styleOpen={styleOpen}
              onToggleStyle={() => setStyleOpen((open) => !open)}
              linkRequest={linkRequest}
              readAloud={
                readAloud.supported
                  ? {
                      supported: true,
                      speaking: readAloud.speaking,
                      onToggle: () => {
                        if (readAloud.speaking) {
                          readAloud.stop();
                          return;
                        }
                        const surface = bodyRef.current;
                        const doc = surface?.value ?? text;
                        const from = surface?.selectionStart ?? selection.start;
                        const to = surface?.selectionEnd ?? selection.end;
                        const spoken = from !== to ? doc.slice(from, to) : doc;
                        spokenPassRef.current = spoken;
                        readAloud.start({ text: spoken });
                      },
                    }
                  : null
              }
            />
            <div id={findId} hidden={!findOpen} className="tool-panel">
              <FindReplace
                textareaRef={bodyRef}
                text={text}
                selection={selection}
                canReplace={editable}
                onUnlock={() => setUnlocked(true)}
                directUndo={directUndo}
                onDirectUndoChange={setDirectUndo}
                initial={props.initialFind}
              />
            </div>
            <div id={styleId} hidden={!styleOpen} className="tool-panel">
              <StyleCheckPanel
                textareaRef={bodyRef}
                text={text}
                characterNames={props.styleCheckNames}
                projectId={props.projectId}
              />
            </div>
            <div id={spellId} hidden={!spellOpen} className="tool-panel">
              <SpellingPanel
                projectId={props.projectId}
                checker={checker}
                onCheckerChange={setChecker}
                spell={spell}
                flags={flags}
                text={text}
                selection={selection}
                textareaRef={bodyRef}
                editable={editable}
                onUnlock={() => setUnlocked(true)}
                words={words}
                onWordsChange={setWords}
                onDirectEdit={(before, edit) =>
                  setDirectUndo((stack) => [...stack, { inverse: invertEdit(before, edit), inserted: edit.text }])
                }
              />
            </div>
            </div>
          </header>

          <div className={`write-panes${splitOpen ? " is-split" : ""}${previewOpen ? " is-preview" : ""}`}>
          <div className={`write-column${writeMode === "desk" ? " has-tools" : ""}`}>
            {writeMode === "desk" ? (
              <div className="write-tools-launch">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  icon={<SlidersHorizontal size={16} strokeWidth={1.75} />}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => selectMode("companion")}
                >
                  {WRITE.tools}
                </Button>
              </div>
            ) : null}
            {writeMode === "focus" ? (
              <p id={`${idPrefix}-focus-hint`} className="sr-only">
                {WRITE.focusHint}
              </p>
            ) : null}
            <span className="spell-field">
              <input type="hidden" name="body" value={text} readOnly />
              <MarkdownEditor
                ref={bodyRef}
                id={editorId}
                className="document"
                aria-label={WRITE.editorLabel}
                aria-describedby={writeMode === "focus" ? `${idPrefix}-focus-hint` : undefined}
                initialDoc={composedChapter.doc}
                lockedRanges={composedChapter.locked}
                sceneLinks={sceneLinks}
                editable={editable}
                language={language}
                chrome={editorChrome}
                spellFlags={appUnderlines ? overlayFlags : []}
                currentSpellFlag={appUnderlines ? flagAt(overlayFlags, selection) : null}
                codexEntries={props.codexEntries}
                onCodexOpen={openCodexInRail}
                onChange={onBodyChange}
                onUnresolvedLocksChange={setUnresolvedNestedLocks}
                onSelectionChange={(next) => {
                  setSelection(next);
                  const chapter = bodyRef.current?.value ?? text;
                  rememberChapterSelection(next.start, next.end, chapter);
                }}
              />
            </span>
            {props.kind === "chapter" && sceneList.length > 0 && !showNestedScenes ? (
              <nav className="small" aria-label={WRITE.scenesTab} style={{ marginTop: "0.35rem" }}>
                <span className="muted">{WRITE.nestedScenesCount(sceneList.length)}. </span>
                {sceneList.map((scene, index) => (
                  <span key={scene.id}>
                    {index > 0 ? ", " : null}
                    <Link href={`/projects/${encodeURIComponent(props.projectId)}/records/${encodeURIComponent(scene.id)}`}>
                      {scene.title}
                    </Link>
                  </span>
                ))}
              </nav>
            ) : null}
            {props.kind === "chapter" && activeDraftKind === "zero_draft" ? (
              <p className="small" style={{ marginTop: "0.5rem" }}>
                <ButtonLink
                  href={`/projects/${encodeURIComponent(props.projectId)}/analyze?chapter=${encodeURIComponent(props.recordId)}&revision=${knownRevision}`}
                  variant="secondary"
                  size="sm"
                  title={ANALYZE.reviewThisChapterHint}
                >
                  {ANALYZE.reviewThisChapter}
                </ButtonLink>
              </p>
            ) : null}
            <div className="row wrap" style={{ marginTop: "0.5rem", gap: "0.5rem", alignItems: "center" }}>
              <CreateReferenceFromSelection
                projectId={props.projectId}
                fromRecordId={props.recordId}
                draftScopeId={props.draftScopeId}
                selectionText={selectionText}
              />
              <InsertReferenceControl
                projectId={props.projectId}
                sourceRecordId={props.recordId}
                disabled={!editable}
                onInsert={(entry) => {
                  const body = bodyRef.current;
                  if (!body || !editable) return;
                  const next = insertReferenceTitleAt(body.value, body.selectionStart, body.selectionEnd, entry.title);
                  body.value = next.text;
                  setText(normalizeNewlines(next.text));
                  body.setSelectionRange(next.cursor, next.cursor);
                  setSelection({ start: next.cursor, end: next.cursor });
                }}
              />
              {props.kind === "chapter" && selection.start < selection.end ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={!editable || extractPending}
                  title={!editable ? WRITE.protectedReadOnly : MANUSCRIPT_STRUCTURE.extractScene}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={openExtractDialog}
                >
                  {MANUSCRIPT_STRUCTURE.extractScene}
                </Button>
              ) : null}
              {readAloud.speaking ? (
                <span className="small muted" role="status">
                  {WRITE.readAloudReading}
                </span>
              ) : null}
            </div>
            {readAloud.error ? <Banner tone="error">{readAloud.error}</Banner> : null}
            <CodexSuggestBox
              entries={props.codexEntries.filter((entry) => entry.id !== props.recordId)}
              text={text}
              cursor={deferredSelection.start}
              onApply={(next) => {
                const body = bodyRef.current;
                if (!body) return;
                body.value = next.text;
                setText(normalizeNewlines(next.text));
                body.setSelectionRange(next.cursor, next.cursor);
                setSelection({ start: next.cursor, end: next.cursor });
              }}
              onLink={(entry) => {
                void linkReferenceAction(props.projectId, props.recordId, entry.id);
              }}
            />
            {previewOpen ? (
              <div className="write-preview" aria-label={WRITE.previewLabel}>
                <MarkdownView doc={previewDoc} className="write-preview-prose" />
              </div>
            ) : null}
            <details className="write-fields" id={`${idPrefix}-fields`}>
              <summary>{WRITE.structuredFields}</summary>
              <ManuscriptMetaFields value={fields} onChange={setFields} />
            </details>
          </div>
          {splitOpen && splitRecordId ? (
            <WriteSplitPane
              projectId={props.projectId}
              recordId={props.recordId}
              splitRecordId={splitRecordId}
              options={props.manuscriptSplitOptions}
              liveText={text}
              onSelectSplit={(id) => updateLayout({ writeSplitRecordId: id })}
            />
          ) : null}
          </div>

          {writeMode === "focus" ? (
            <div className="exit-focus-bar">
              <Button
                type="button"
                variant="outline"
                size="sm"
                icon={<ArrowLeft size={16} strokeWidth={1.75} />}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => selectMode(returnMode.current)}
              >
                {WRITE.exitFocus}
              </Button>
              <p className={`save-status ${statusTone}`} role="status">
                {saveStatus}
              </p>
              <div className="row" style={{ gap: "0.35rem" }}>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!prevBookId}
                  title={WRITE.bookNavHint}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => goBookNeighbor(prevBookId)}
                >
                  {WRITE.prevInBook}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!nextBookId}
                  title={WRITE.bookNavHint}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => goBookNeighbor(nextBookId)}
                >
                  {WRITE.nextInBook}
                </Button>
              </div>
              <LabeledSwitch
                label={WRITE.typewriterScroll}
                hint={WRITE.typewriterScrollHint}
                checked={layout.typewriterScroll}
                onCheckedChange={(on) => updateLayout({ typewriterScroll: on })}
              />
            </div>
          ) : null}
          <WriteStatusBar
            statusRef={statusRef}
            counts={
              <WordCounts
                text={text}
                selection={selection}
                isChapter
                otherChaptersWords={props.otherChaptersWords}
                documentLabel={documentLabel}
                linkedSceneWords={linkedSceneWords}
              />
            }
            tools={props.sensoryPanel}
            language={<SpellingLanguageSelect value={language} onChange={setLanguage} />}
            checker={checker}
            status={spell.status}
            issueCount={flags.length}
            checkCompleted={spell.lastCheckMs !== null}
            spellOpen={spellOpen}
            spellId={spellId}
            onToggleSpell={() => setSpellOpen((open) => !open)}
          />
        </form>
        <dialog ref={splitDialogRef} className="library-dialog" aria-labelledby={`${idPrefix}-split-title`}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const body = bodyRef.current;
              if (!body) return;
              setSplitPending(true);
              setSplitError(null);
              void splitManuscriptAction(props.projectId, {
                recordId: props.recordId,
                expectedRevision: knownRevision,
                splitAt: selection.start,
                newTitle: splitTitle,
                unlockProtected: unlocked,
              }).then((result) => {
                setSplitPending(false);
                if (!result.ok) {
                  setSplitError(result.issues.map((issue) => issue.message).join(" "));
                  return;
                }
                body.value = result.head;
                setText(normalizeNewlines(result.head));
                const end = result.head.length;
                body.setSelectionRange(end, end);
                setSelection({ start: end, end });
                splitDialogRef.current?.close();
                setLoadNote({ tone: "notice", text: MANUSCRIPT_STRUCTURE.splitDone(splitTitle.trim()) });
              });
            }}
          >
            <h2 id={`${idPrefix}-split-title`}>{MANUSCRIPT_STRUCTURE.splitHeading}</h2>
            <p className="small">{MANUSCRIPT_STRUCTURE.splitNote}</p>
            <label>
              {MANUSCRIPT_STRUCTURE.splitTitle}
              <input value={splitTitle} onChange={(event) => setSplitTitle(event.target.value)} required />
            </label>
            {splitError ? <p className="small error-text">{splitError}</p> : null}
            <div className="row">
              <Button type="button" variant="secondary" onClick={() => splitDialogRef.current?.close()}>
                {WRITE.close}
              </Button>
              <Button type="submit" disabled={splitPending}>
                {splitPending ? MANUSCRIPT_STRUCTURE.splitWorking : MANUSCRIPT_STRUCTURE.splitDo}
              </Button>
            </div>
          </form>
        </dialog>
        <dialog ref={extractDialogRef} className="library-dialog" aria-labelledby={`${idPrefix}-extract-title`}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const body = bodyRef.current;
              const range = extractRange;
              if (!body || !range) return;
              setExtractPending(true);
              setExtractError(null);
              void extractSelectionAsSceneAction(props.projectId, {
                recordId: props.recordId,
                expectedRevision: knownRevision,
                start: range.start,
                end: range.end,
                selectedText: range.text,
                newTitle: extractTitle,
                unlockProtected: unlocked,
              }).then((result) => {
                setExtractPending(false);
                if (!result.ok) {
                  setExtractError(result.issues.map((issue) => issue.message).join(" "));
                  return;
                }
                const chapterBody = normalizeNewlines(result.chapterBody);
                const nextScenes = [...sceneList];
                nextScenes.splice(result.breakIndex, 0, {
                  id: result.newRecordId,
                  title: extractTitle.trim(),
                  body: result.sceneBody,
                  fieldsJson: "{}",
                  revision: 1,
                  protected: true,
                });
                setSceneList(nextScenes);
                if (body.setComposedChapter) {
                  body.setComposedChapter(chapterBody, showNestedScenes ? nextScenes : []);
                } else body.value = chapterBody;
                setText(chapterBody);
                setKnownRevision(result.revision);
                setServerBaseline((prev) => ({ ...prev, body: chapterBody }));
                body.setSelectionRange(0, 0);
                setSelection({ start: 0, end: 0 });
                lastChapterSelectionRef.current = null;
                setExtractRange(null);
                extractDialogRef.current?.close();
                setLoadNote({
                  tone: "notice",
                  text: MANUSCRIPT_STRUCTURE.extractSceneDone(extractTitle.trim()),
                });
                router.refresh();
              });
            }}
          >
            <h2 id={`${idPrefix}-extract-title`}>{MANUSCRIPT_STRUCTURE.extractSceneHeading}</h2>
            <p className="small">{MANUSCRIPT_STRUCTURE.extractSceneNote}</p>
            <TextField
              label={MANUSCRIPT_STRUCTURE.extractSceneTitle}
              value={extractTitle}
              onChange={(event) => setExtractTitle(event.target.value)}
              required
              autoFocus
            />
            {extractError ? <p className="small error-text">{extractError}</p> : null}
            <div className="row">
              <Button type="button" variant="secondary" onClick={() => extractDialogRef.current?.close()}>
                {WRITE.close}
              </Button>
              <Button type="submit" disabled={extractPending}>
                {extractPending ? MANUSCRIPT_STRUCTURE.extractSceneWorking : MANUSCRIPT_STRUCTURE.extractSceneDo}
              </Button>
            </div>
          </form>
        </dialog>
        <NamedSnapshotsStrip
          projectId={props.projectId}
          recordId={props.recordId}
          currentRevision={knownRevision}
          snapshots={namedSnapshots}
          actions={
            <Button type="button" size="sm" variant="secondary" disabled={pending || snapshotPending} onClick={openSnapshotDialog}>
              {WRITE.takeSnapshot}
            </Button>
          }
        />
        <ManuscriptSynopsisPanel projectId={props.projectId} recordId={props.recordId} initialBody={props.synopsisBody} />
        <MarginCommentsPanel
          projectId={props.projectId}
          recordId={props.recordId}
          revision={knownRevision}
          dirty={dirty}
          textareaRef={bodyRef}
          initialComments={props.marginComments}
        />
        <TakeSnapshotDialog
          open={snapshotOpen}
          onClose={() => {
            if (!snapshotPending) setSnapshotOpen(false);
          }}
          onSubmit={takeSnapshot}
          pending={snapshotPending}
          error={snapshotError}
        />
        <div className="write-details">{props.details}</div>
      </div>

      <ContextRail id={contextId} labelledBy={`${contextId}-title`} rail={rail} focusOnOverlayOpen>
        <WriteContext
          id={contextId}
          projectId={props.projectId}
          recordId={props.recordId}
          recordTitle={props.title}
          manuscriptKind={props.kind}
          locksBlockingSave={hasUnresolvedNestedLocks}
          isProtected={props.isProtected}
          notes={props.notes}
          linked={props.linked}
          sceneLocations={props.sceneLocations}
          choices={props.choices}
          sources={props.sources}
          attachableSources={props.attachableSources}
          draftScopeId={props.draftScopeId}
          initialPins={props.initialPins}
          plotBeats={props.plotBeats}
          beatPresets={props.beatPresets ?? []}
          continuityFindings={props.continuityFindings}
          characterCues={props.characterCues}
          previewRequest={codexPreviewRequest}
          editorText={text}
          editorDirty={dirty}
          editorSelection={selection}
          draftLabel={props.drafts?.find((d) => d.id === props.draftScopeId)?.label ?? ASSISTANT.draftScopeNone}
          assistantConfigured={props.proofread.configured}
          assistantProblems={props.proofread.problems ?? []}
          overlay={!rail.wide}
          onClose={rail.close}
          revision={props.revision}
          editable={editable}
          onUnlock={() => setUnlocked(true)}
          textareaRef={bodyRef}
          onTextChange={setText}
          proofreader={
            <>
              <SelectionAssister
                projectId={props.projectId}
                recordId={props.recordId}
                revision={props.revision}
                savedText={savedText}
                text={text}
                selection={selection}
                scopeDraftId={props.draftScopeId ?? ""}
                textareaRef={bodyRef}
                editable={editable}
                onUnlock={() => setUnlocked(true)}
                onTextChange={setText}
                config={props.proofread}
                selectionPresets={props.selectionPresets ?? []}
              />
              <Proofreader
                projectId={props.projectId}
                recordId={props.recordId}
                revision={props.revision}
                savedText={savedText}
                text={text}
                selection={selection}
                textareaRef={bodyRef}
                editable={editable}
                onUnlock={() => setUnlocked(true)}
                config={props.proofread}
              />
            </>
          }
        />
      </ContextRail>
    </div>
  );
}
