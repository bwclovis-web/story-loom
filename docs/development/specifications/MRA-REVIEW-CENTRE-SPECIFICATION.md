# Unified Manuscript Review Centre specification

Status: specification only. Not accepted. Not implementation authorization.
Worktree: `C:/repos/WordlyEditor/local/spec-mra-review-centre`
Branch: `spec/mra-review-centre`
Baseline HEAD: `a210f9fff1f0261258022340a66da07cfa49a7dc`
Authorization: t332u — prepare the ADR-116 architecture for presenting existing manuscript analysis and continuity capabilities through one coordinated review centre. Reuse existing report providers rather than duplicating analysis engines. MRA-07 remains independently implementable. Stored report history remains subject to SL2-007.
Date: 2026-12-22.

This document does not authorize application-source change, schema change, implementation, commit, push, publication, deployment, governance update, or an authoritative database write. Narravell redesign remains frozen. `CURRENT-INCREMENT.md` remains the functional authority. `CURRENT-DESIGN.md` remains the design-track authority. This specification does not advance either record.

---

## 1. Purpose

Story Loom already produces manuscript statistics, heuristic line findings, continuity findings, editorial-vocabulary hits, spelling support, optional AI proofreading, and optional chapter analysis. Those capabilities live on separate routes and editor panels. ADR-116 requires shared findings to be accessible in one coordinated review centre, with source, scope, and approval implications kept visible.

This specification defines that centre as a **presentation coordinator**. It presents findings that existing providers already compute. It does not introduce a second analysis engine, a second continuity resolver, a second dismissal store, or stored analysis history.

MRA-01 names a unified manuscript reporting architecture that reuses existing report infrastructure. This specification is the ADR-116 presentation architecture for that requirement. It does not complete MRA-01 through MRA-32.

---

## 2. Governing constraints

| Constraint | Source | Effect on this centre |
|---|---|---|
| Findings are advisory; manuscript protection is independent of assistance | ADR-105; PROJECT_RULES | No automatic rewrite, no protection unlock, no silent apply |
| Deterministic software versus AI interpretation | ADR-107 | Measured statistics, heuristic findings, and AI judgments stay in separate bands |
| Structured findings, citations, revision, uncertainty | ADR-100 | Passage links cite saved revision and saved-body identity where the provider already pins them |
| Analysis freshness and partial failure | ADR-106 | A failed provider does not invent empty success; stale offsets are not applied |
| Unified author review | ADR-101, ADR-116 | Observation review stays distinct from canon approval and from change-package apply |
| Task-oriented information architecture | ADR-108 | The centre lives under Write; existing World, Plan, and History routes stay |
| Focused writing workspace | ADR-111 | The Write desk, sensory panel, and style-check panel stay |
| Preserve working routes and layouts | ADR-122 | Existing report routes remain providers and deep links |
| Independent draft selection | ADR-013, ADR-016 | The centre uses the same active Write draft as the existing book-wide reports |
| Revisions and snapshots | ADR-017 | Navigation targets saved passages; historical continuity pins open Compare |
| Recovery ownership of stored history | SL2-007; ADR-125; ADR-126; MRA-17 | The centre must work without stored analysis history |
| Continuity dismissals | PROJECT_RULES; Continuity Ledger | Mark intentional / resolved / ignored writes `ContinuitySuppression` only |
| Editorial vocabulary dismissals | existing editorial stores | Those dismissals stay on `EditorialDismissal` / `EditorialException` |
| Local-only, no silent transmission | PROJECT_RULES | Opening the centre does not send manuscript text to a provider |
| One project header | workspace UI rules | `ProjectPageHeader` with Write crumbs; no second page title |
| Narravell redesign frozen | CURRENT-DESIGN; MRA recording | Keep existing Write navigation and shared components |

If a later implementation finds a conflict between this specification and PROJECT_RULES.md or a locked ADR, stop and report the conflict. Do not silently override either.

---

## 3. Current capability inventory

Source support on this baseline is not a runtime pass. The author database was not opened for this specification.

### 3.1 Book-wide local reports (Write tools)

These pages already use `ProjectPageHeader`, Write crumbs, the Write draft cookie, and saved chapter/scene text only. They store no analysis results.

| Existing surface | Route | Provider | What it already presents | Passage navigation |
|---|---|---|---|---|
| Style check | `/projects/[projectId]/write/style` | `runManuscriptStyleCheck` → `src/writing/styleCheck.ts` | Measured insights: pacing, POV sequence, character presence, Weave setup→payoff spans, dialogue/narration word counts, name balance. Heuristic issues: echo, filter words, adverbs, long sentences, repeated names, passive voice, weak verbs | `styleStart` / `styleEnd` on the record page. Offsets are **not** revision-pinned |
| Sensory analysis | `/projects/[projectId]/write/sensory` | `runManuscriptSensoryAnalysis` → `src/writing/sensoryAnalysis.ts` | Measured counts and density for eight built-in senses, by manuscript, chapter, and scene. Occurrence rows | `sensoryStart` / `sensoryEnd` / `sensoryRevision` / `sensoryBody`. Stale links refuse offsets |
| Manuscript review | `/projects/[projectId]/write/review` | `runManuscriptReviewAnalysis` → `src/writing/manuscriptAnalysis.ts` | Measured dialogue proportion and sentence rhythm. Heuristic echo, near-echo, repeated phrase, repeated opening, long sentence | `mraStart` / `mraEnd` / `mraRevision` / `mraBody`. Stale links refuse offsets |
| Editorial vocabulary | `/projects/[projectId]/write/vocabulary` | `runEditorialOccurrenceReport` | Author avoid/preferred hits, exceptions, revision-aware dismissals, thresholds | Currently reuses `styleStart` / `styleEnd` |

Existing style-check filter-word flags stay. MRA-07 (filler, vague language, redundancy) remains independently implementable and must not be blocked by this centre. When MRA-07 later lands, the centre consumes that provider; it does not reimplement filler detection.

### 3.2 Editor-local panels

| Surface | Provider | Notes |
|---|---|---|
| Write sensory panel | `scanSensoryText` via `SensoryWritePanel` | Closed by default on chapter and scene pages. Bound to saved revision and saved-body identity. Unsaved body text marks results stale and disables jump. Links to the book-wide sensory report |
| Style check panel | `runStyleCheck` on live editor text | Includes unsaved editor text. Distinct from the book-wide saved-text pass |
| AI proofreading | `Proofreader` / `proofreadService` | Optional. Sends only selected or saved record text. Suggestions edit the text box only; save is a normal record save. `ProofreadRun` rows already exist for the in-flight/completed run of that record |
| Selection assist | existing assistant surface | Out of the first centre slice. Remains on the editor |

The centre must not replace these panels. ADR-111 keeps contextual access on the writing desk.

### 3.3 Continuity and follow-up stores

| Surface | Route | Provider / store | Dismissal |
|---|---|---|---|
| Story Health / Continuity Ledger | `/projects/[projectId]/continuity` | `listContinuityLedger`, `summarizeStoryHealth` | `ContinuitySuppression` keyed by stable `issueKey`. Reasons: intentional, resolved, ignored. Audited. Never edits prose or canon |
| Write Story Health strip | Write landing | same ledger summary | Deep link to Continuity |
| History review items | `/projects/[projectId]/history` | `ReviewItem` via `listReviewItems` | Resolve removes the item from the open list. Distinct from continuity suppression |
| Cross-reference check | `/projects/[projectId]/cross-references` | computed `crossRefReport` | Read-only computed mentions |

Continuity findings that cite manuscript evidence already open the reviewed revision through `pinnedEvidenceHref` (Compare). Edit current stays a separate action. Changing prose sets Needs recheck; it does not mark a finding resolved.

### 3.4 AI judgment providers that already store runs

These stores are existing operational records, not a new MRA analysis-history store. The centre may later **list** them. It must not treat them as required for first presentation, and it must not start a new provider call merely because the centre opened.

| Surface | Route | Store | Judgment type |
|---|---|---|---|
| Analyze chapter | `/projects/[projectId]/analyze` and `/analyze/[runId]` | `ChapterAnalysisRun` | AI proposals for character presence, location, event, revelation, learning, plot beat, reference evidence, chronology. Apply is explicit and separate |
| AI proofreading | record editor | `ProofreadRun` | Spelling, grammar, punctuation suggestions |
| Character analysis actions | `/projects/[projectId]/character-analysis` (actions; no page on this baseline) | existing character-analysis services | Later listing only if a host page exists |

Dictionary (`/dictionary`) is a spelling-suppression store, not a report provider. The centre may deep-link to it. It does not list dictionary entries as findings.

### 3.5 What is not a centre finding

- Glossary terms (SL2-008)
- Character voice fields and `linesTheyAvoid`
- Writing goals and the progress strip (MRA-31 later)
- Beta-reader appendix
- Assistant discussion that is not a stored analysis or proofread run
- Unsaved editor text, except where an existing editor panel already reads it

---

## 4. Architecture

### 4.1 Role

The Unified Manuscript Review Centre is a **read-only coordinator** for one project and the active Write draft.

It:

1. Resolves the same draft scope as Write, style, sensory, manuscript review, and editorial vocabulary (`resolveWriteDraftId` and the Write draft cookie).
2. Calls existing providers. It does not copy their lexicons, heuristics, or continuity rules.
3. Maps each provider result into a presentation row that keeps the provider identity, evidence class, draft scope, and navigation target.
4. Deep-links to the existing full report, ledger, history, analyze, or record page.
5. Writes nothing on load.

It does not:

- Recompute style, sensory, manuscript-review, continuity, editorial, proofreading, or chapter-analysis results with a new engine.
- Store report snapshots, finding history, or centre-specific dismissals.
- Transmit manuscript text.
- Rewrite prose, apply packages, unlock protection, or change canon.
- Infer series scope from leftover `seriesName`.
- Equate manuscript order with fictional chronology.

### 4.2 Provider contract

Each provider remains authoritative for its own results.

```
ReviewCentreRequest
  projectId
  draftId          // active Write draft; null on a legacy single manuscript
  hasDrafts

ReviewCentreSnapshot          // computed on read; not persisted
  scope: { projectId, draftId, hasDrafts }
  bands:
    measured[]                // statistics from existing providers
    heuristic[]               // local pattern findings
    continuity[]              // Continuity Ledger items
    followUp[]                // ReviewItem rows, if included
    aiJudgment[]              // existing stored runs only; never a new call
  providerStatus[]            // ok | empty | unavailable | failed
  generatedAtRead             // display only; not a stored history key
```

A presentation row keeps:

| Field | Meaning |
|---|---|
| `providerId` | Stable provider name, for example `style-check`, `sensory`, `manuscript-review`, `continuity`, `editorial-vocabulary`, `review-item`, `chapter-analysis`, `proofread` |
| `evidenceClass` | `measured` \| `heuristic` \| `continuity` \| `follow-up` \| `ai-judgment` |
| `recordId` | Manuscript or related record when the provider has one |
| `revision` | Saved revision when the provider pins one |
| `savedBodyIdentity` | SHA-256 of saved Markdown when the provider pins one |
| `offsets` | Markdown source start/end when the provider has them |
| `href` | Existing deep link. The centre does not invent a second navigation scheme |
| `stale` | True when a pinned revision or saved-body identity no longer matches |
| `advisory` | Always true for findings. Counts are descriptive, not scores |

Stable finding IDs required by ADR-100 are already present for continuity (`issueKey`) and for stored AI runs (`ChapterAnalysisRun.id`, `ProofreadRun.id`). Local MRA reports currently identify a hit by record, kind, and offsets. The centre may use that composite for display. It must not persist a new finding identity unless a later SL2-007 authorization stores history.

### 4.3 Evidence classes

The centre must keep these classes visually and semantically distinct. Mixing them into one undifferentiated “issues” list is out of contract.

| Class | Meaning | Examples | Author implication |
|---|---|---|---|
| Measured statistic | Count, density, proportion, or length from saved text or saved metadata | Sensory counts, dialogue share, sentence rhythm, chapter word counts, character-presence counts | Descriptive. No quota. A zero is a count, not a defect |
| Heuristic finding | Approximate local pattern match | Echo, near-echo, repeated phrase, filter word, sensory occurrence classification, editorial avoid hit | Inspect the passage. Not a rewrite instruction |
| Continuity finding | Ledger observation from saved manuscript, bible, timeline, Weave, or evidence | Timeline cycle, dangling Weave setup, stale fact, world-fact contradiction | Review on Continuity. Dismissal stays on `ContinuitySuppression` |
| Follow-up item | Existing `ReviewItem` | Package note or detected mention after a related record changed | History resolve stays on History |
| AI judgment | Model interpretation of a pinned saved revision | Chapter analysis proposal, proofreading suggestion | Advisory. Apply or accept remains on the existing review surface. Opening the centre does not send a new request |

ADR-107: software may count, locate, and pin. AI may interpret. The centre must not present an AI sentence as a measured statistic, or a heuristic hit as an AI judgment.

### 4.4 Scope

First architecture is **this book, active Write draft**.

- Saved manuscript chapters and scenes only for local MRA providers, matching those providers today.
- Continuity remains project-scoped, matching the ledger today. The centre must label that continuity is not draft-filtered the same way as the Write reports, unless a later continuity change says otherwise.
- Series-wide analysis stays on MRA-19 / MRA-25 and confirmed membership. This centre does not add a series resolver.
- Reader-cutoff and spoiler isolation for later AI perspectives stay on ADR-096 and accepted A3 context. The first centre does not construct a first-time-reader view.

### 4.5 Freshness

- Local reports recompute from saved text on each centre load, matching current style, sensory, and manuscript-review pages.
- Sensory and manuscript-review passage links remain valid only while `currentRevision` and saved-body identity still match.
- Style-check and editorial-vocabulary links currently apply offsets without a revision pin. The centre must not describe those links as revision-pinned until the owning provider navigation is extended. Closing that gap is a bounded navigation correction, not a new engine. Until then, the centre labels those links as saved-offset links that unsaved or later edits can shift, matching current Help.
- Continuity pins open the reviewed revision in Compare. A later save does not silently retarget the pin to the live tip.
- Unsaved editor text is out of the book-wide centre. The Write sensory panel and style-check panel remain the unsaved/local surfaces.
- If one provider fails, the centre shows that provider as failed and still presents the others. It does not substitute zeros for a failed read.

### 4.6 Writes

Opening, filtering, or following a centre link writes nothing.

Allowed later writes, each remaining on its existing owner:

| Author action | Owner | Store |
|---|---|---|
| Mark continuity intentional / resolved / ignored, or show again | Continuity Ledger | `ContinuitySuppression` |
| Dismiss or except an editorial-vocabulary hit | Editorial vocabulary | `EditorialDismissal` / `EditorialException` |
| Resolve a History review item | History | `ReviewItem.status` |
| Accept a proofreading suggestion | Editor text box, then normal save | Record revision through existing save |
| Apply a chapter-analysis selection | Existing analyze review | Existing apply path |

The centre must not add a parallel dismissal, exception, or review-state table. If a later slice wants dismissals for sensory or manuscript-review heuristics, that is an unresolved author decision (section 10). Until decided, those findings stay non-dismissable recomputed rows, matching current sensory and manuscript-review pages.

### 4.7 Relationship to MRA-07

MRA-07 is independently implementable in a separate worktree. This centre:

- Continues to present existing style-check filter-word findings through `runManuscriptStyleCheck`.
- Does not add filler, vague-language, or redundancy detection.
- Does not wait for MRA-07.
- Later, if MRA-07 publishes a provider, the centre adds that provider as another heuristic source. It does not absorb MRA-07 into a new combined engine.

### 4.8 Relationship to SL2-007

The centre does not require stored analysis history.

- First presentation recomputes local reports on read.
- Existing `ChapterAnalysisRun` and `ProofreadRun` rows may be listed later because those stores already exist for their own workflows. Listing them is not a new MRA history store.
- Revision-to-revision report comparison (MRA-23, MRA-24), stored MRA snapshots, and analysis-history recovery stay on SL2-007 and a later authorization.
- Preferences and presets (MRA-16, MRA-18) stay deferred. If stored, they also wait for SL2-007.

---

## 5. Presentation

### 5.1 Host and chrome

Proposed host, pending author decision D1:

- Route: `/projects/[projectId]/write/review-centre`
- Header: `ProjectPageHeader` with `title` set to the centre label, Write crumb, and current-page crumb
- Draft switcher: existing `VisitDraftSwitcher`, same cookie as Write
- Back link: existing Write landing
- Entry: one additional link in Write project tools, Maintain group, beside the existing Style check, Sensory analysis, and Manuscript review links
- Existing Write landing Story Health strip stays

Do not add a second header, a bare `h1`, or a Narravell shell. Reuse `Button`, `ButtonLink`, `Banner`, `HelpHint`, `EmptyState`, and existing table / search-hit patterns.

Keep the existing Write tools links. The centre coordinates; it does not retire Style check, Sensory analysis, Manuscript review, Continuity, History, Analyze chapter, Dictionary, or Editorial vocabulary.

### 5.2 Page structure

The centre page is a coordinated index, not a rewrite of every provider UI.

1. **Scope line.** Active draft, saved-text-only notice, advisory notice, no stored history.
2. **Measured statistics band.** Summaries drawn from existing providers: manuscript word count, sensory totals, dialogue share, sentence rhythm, style-check pacing/dialogue/name-balance where already computed. Each summary links to the owning full report.
3. **Heuristic findings band.** Counts and a bounded sample of existing heuristic rows from manuscript review, sensory occurrences, and style check. Each row keeps its provider label and existing passage link.
4. **Continuity band.** Existing `summarizeStoryHealth` counts and next finding, with a deep link to `/continuity`. Optional later expansion may list open ledger rows by reusing `listContinuityLedger`. Dismiss controls, if shown, call the existing continuity actions only.
5. **Follow-up band.** Open `ReviewItem` count and a deep link to History. First slice may stop at the count.
6. **AI judgments band.** First slice: deep links to Analyze chapter and a note that proofreading stays on the record editor. Later slice: list existing stored runs without starting a new request. Label every row as an AI judgment.
7. **Provider directory.** Deep links to every existing report route, including Dictionary and Cross-reference check.

Empty manuscript: show the existing empty-state pattern and links back to Write. Do not invent findings.

### 5.3 Distinguishability

Each band has a visible class label: Measured statistics, Heuristic findings, Continuity, Follow-up, AI judgments. Status is not colour-only. Counts are not converted into a quality score, grade, or genre comparison.

Sensory copy keeps the existing limitation: approximate lexical classification, no quota, absent sense is zero.

### 5.4 Navigation to saved passages

| Provider | Centre link rule |
|---|---|
| Sensory occurrence | Reuse existing sensory query pin. If stale, show the existing stale banner path; do not apply old offsets |
| Manuscript-review finding | Reuse existing `mra*` query pin. Same stale rule |
| Style-check issue | Reuse existing `styleStart` / `styleEnd` until revision pins exist. Do not claim revision-aware selection |
| Editorial vocabulary hit | Deep-link to `/write/vocabulary` or reuse that provider’s existing href |
| Continuity with pinned evidence | Reuse `pinnedEvidenceHref` / existing ledger href. Edit current stays separate |
| Continuity without a pin | Reuse the ledger `href` |
| Review item | Record page link already used on History |
| Chapter analysis | Existing `/analyze/[runId]` review |
| Proofreading | Record editor. The centre does not auto-open a proofread request |

Offsets are Markdown source offsets, matching PROJECT_RULES for proofreading and the existing MRA reports.

### 5.5 Keyboard, names, and layout

- Real links for passage and report navigation.
- Band headings are headings, not colour chips alone.
- Draft switcher and filters remain keyboard reachable.
- Narrow layout stacks bands; it does not hide evidence class.
- Do not claim WCAG conformance without an audit.

### 5.6 Help and labels

A later authorized implementation updates `src/ui/labels.ts`, Help, and `PROGRESS.md` in the same change. This specification does not edit those files. Help must describe implemented behaviour only.

---

## 6. Bounded first presentation slice

This slice can later be authorized independently of MRA-07 completion, stored analysis history, AI transmission, and Narravell work.

**Name:** MRA-RC-S1 — Coordinated review-centre index.

**In scope**

- One Write-hosted centre page using `ProjectPageHeader` and existing Write navigation.
- Read-only calls to:
  - `runManuscriptReviewAnalysis`
  - `runManuscriptSensoryAnalysis`
  - `runManuscriptStyleCheck`
  - `listContinuityLedger` / `summarizeStoryHealth`
  - `countOpenReviewItems` (count and History deep link only)
- Three visible local bands: measured statistics, heuristic findings, continuity summary.
- Deep links to existing Style check, Sensory analysis, Manuscript review, Continuity, History, Editorial vocabulary, Analyze chapter, Dictionary, and Cross-reference check.
- Revision-aware passage links for sensory and manuscript-review rows, reusing existing query pins and stale refusal.
- Style-check sample rows may reuse current style offset links, labelled as not revision-pinned.
- Active Write draft scope for local reports.
- Advisory copy. No rewrite. No provider call. No schema. No stored report.
- Existing routes remain fully usable.

**Out of scope for MRA-RC-S1**

- MRA-07 filler / vague language / redundancy engine
- New dismissals for sensory or manuscript-review findings
- Continuity dismiss controls on the centre (remain on Continuity and Write context)
- Listing or starting chapter-analysis or proofread runs
- Editorial-vocabulary hit listing (deep link only)
- Stored analysis history, presets, preferences, series analysis
- Revision-to-revision finding comparison
- Changing style-check navigation to add revision pins (may be a later bounded correction)
- Replacing the Write sensory panel or style-check panel
- Help/governance updates until implementation is authorized
- Narravell redesign

**Acceptance notes for a later implementation authorization** (unverified until then)

- Centre load writes nothing and sends nothing to a provider.
- Measured, heuristic, and continuity results are labelled separately.
- Sensory and manuscript-review passage links refuse stale offsets.
- Continuity dismissals, if exercised on existing pages, still write only `ContinuitySuppression`.
- Existing report routes still work.
- MRA-07 can land later without rewriting the centre’s provider boundary.
- No stored analysis history is required.

---

## 7. Later slices (not authorized)

These are sequencing notes only.

| Later slice | Depends on | Notes |
|---|---|---|
| MRA-RC-S2 Continuity list on the centre | S1; existing ledger actions | List open findings; dismiss only through `ContinuitySuppression` |
| MRA-RC-S3 Style-check and editorial revision pins | Owning navigation | Makes remaining offset links revision-aware without a new engine |
| MRA-RC-S4 AI judgment listing | Existing stored runs | List `ChapterAnalysisRun` and completed `ProofreadRun` rows. No new transmission |
| MRA-RC-S5 MRA-07 provider consumption | Independent MRA-07 delivery | Add the new heuristic provider. Keep style-check filter words |
| MRA-RC-S6 Editorial vocabulary band | Existing editorial stores | Present hits; dismissals stay on editorial stores |
| Stored history / comparison | SL2-007 | MRA-17 history, MRA-23, MRA-24 |
| Series centre | MRA-19; confirmed membership | No leftover `seriesName` inference |

---

## 8. Compatibility

- Keep `/write/style`, `/write/sensory`, `/write/review`, `/write/vocabulary`, `/continuity`, `/history`, `/analyze`, `/dictionary`, `/cross-references`, and record-page panels.
- Keep query names `styleStart`, `sensoryStart`, `mraStart` and their companion pins.
- Keep `ContinuitySuppression`, `ReviewItem`, `EditorialDismissal`, `ChapterAnalysisRun`, and `ProofreadRun`.
- Keep draft cookie behaviour.
- Portable backups stay unchanged. No format bump.
- Legacy Wordly routes and identifiers stay.

Rollback of a later implementation is removal of the centre route, Write tools link, and any additive Help/labels. Existing providers stay.

---

## 9. Verification expectations for a later implementation

Not executed by this specification. A later authorization must use invented fixtures and an isolated database. Do not open the author database. Do not use ports 2112, 2154, or 2156 unless separately authorized.

Minimum later checks:

- Centre load on a disposable project with invented chapters.
- Draft switch changes local report scope.
- Sensory and manuscript-review links select the saved passage, then refuse after a later save.
- Continuity deep link opens the existing ledger.
- No write on centre load (audit and record revisions unchanged).
- Existing report pages still render.
- Assistant/provider remains uncalled.

---

## 10. Unresolved author decisions

These stay open. This specification does not choose them.

| ID | Decision | Why it is open |
|---|---|---|
| D1 | Host route and visible title | `/write/review-centre` is proposed. Expanding `/write/review` would collide with the existing Manuscript review page. Assist versus Write placement is an ADR-108 choice |
| D2 | Whether S1 includes continuity summary only, or also an in-centre finding list | Continuity already has Story Health. Duplicating the ledger UI may be unnecessary for the first slice |
| D3 | Whether S1 shows continuity dismiss controls | Dismissals must stay on `ContinuitySuppression`. Showing the controls on the centre is optional presentation |
| D4 | Whether sensory or manuscript-review heuristics ever gain dismissals | No store exists today. A new store is not invented here. If wanted, it needs an explicit decision and SL2-007 if persisted |
| D5 | Whether style-check and editorial offset links must become revision-pinned before S1, or may follow in S3 | Current style links are not pinned. MRA-17 first delivery already required revision-aware navigation for new reports |
| D6 | Whether S1 lists AI judgments from existing stored runs | Listing is presentation of existing stores. Starting a run from the centre is a separate authorization and would transmit text |
| D7 | Whether History review items belong in the centre or stay History-only | They are follow-up items, not MRA line findings |
| D8 | Whether editorial vocabulary appears as a centre band in S1 or remains a deep link | It has its own preference and dismissal stores |
| D9 | Sample size and grouping of heuristic rows on the index | Existing pages already cap visible rows per record |
| D10 | Whether the Write sensory panel should also link to the centre | ADR-111 keeps the panel. An extra link is optional |
| D11 | Commercial / Narravell naming | Frozen. Use Story Loom labels from `src/ui/labels.ts` when implementation is authorized |
| D12 | Filter defaults: all bands versus findings-only | Progressive disclosure versus a single long page |

---

## 11. Actual blockers

| Blocker | Effect |
|---|---|
| This document is specification only | No implementation, schema, Help, or governance change is authorized |
| `CURRENT-INCREMENT.md` does not name this centre as an authorized implementation package | A later explicit implementation authorization is required |
| Specification acceptance is a separate gate | An authorized specification is not an accepted specification |
| SL2-007 | Stored analysis history, persisted dismissals for new finding types, and recovery of those stores stay blocked |
| Style-check navigation is not revision-pinned | The centre cannot honestly label those links as revision-aware until D5 is decided and a later navigation correction is authorized |
| MRA-07 is independent and unfinished | The centre must not wait for it and must not implement it |
| Shared Help, labels, and `PROGRESS.md` | Later implementation must coordinate those files; this specification does not edit them |
| Narravell redesign frozen | No shell or navigation redesign |
| Author database and production ports | Not used. Isolated verification remains a later implementation concern |

No source, schema, or architecture conflict was found that prevents writing this specification. Continuity dismissals already have an owner. Existing local reports already recompute without stored history. MRA-07 can proceed in its own worktree.

---

## 12. Non-goals

- New analysis engines or copied lexicons
- Automatic rewrite or silent suggestion apply
- Stored MRA report history
- A second continuity or editorial dismissal store
- Series-wide or first-time-reader analysis
- Genre scores or unlicensed benchmark corpora
- Publishing QA consumption (MRA-20)
- Narravell / UI-07 production migration
- Governance, increment, or design-record updates

---

## 13. Traceability

| Requirement | Specification coverage |
|---|---|
| ADR-116 unified review centre | Sections 4 and 5 |
| ADR-105 advisory findings | Sections 2, 4.6, 6 |
| ADR-107 / MRA distinguishability | Section 4.3 |
| ADR-108 / ADR-111 / ADR-122 | Sections 5.1 and 8 |
| MRA-01 reuse existing reports | Sections 3 and 4.1 |
| MRA-17 navigation without stored history | Sections 4.5, 4.8, 5.4 |
| Continuity dismissals on `ContinuitySuppression` | Sections 3.3, 4.6, 10 D3–D4 |
| MRA-07 independent | Section 4.7 |
| SL2-007 stored history | Section 4.8 |
| First independently authorizable slice | Section 6 |

---

## 14. Confirmation

This specification was prepared in the isolated worktree at baseline `a210f9fff1f0261258022340a66da07cfa49a7dc`. It is the only intended write. Application source, Prisma schema, tests, Help, labels, `PROGRESS.md`, `CURRENT-INCREMENT.md`, `CURRENT-DESIGN.md`, and other governance records were not edited. The author database was not opened. Ports 2112, 2154, and 2156 were not used. Nothing was committed, pushed, published, or deployed.
