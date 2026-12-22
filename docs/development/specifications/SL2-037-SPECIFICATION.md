# SL2-037 specification: participant-aware shared relationships

Status: specification only. Unaccepted.  
Package: SL2-037 Structured relationship entities (P1, B1).  
Worktree: `local/spec-sl2-037`. Branch: `spec/sl2-037`.  
Baseline HEAD: `a210f9fff1f0261258022340a66da07cfa49a7dc`.  
Authorization: t332u, specification only.  
Date: 2026-12-22.

This document prepares a shared participant-aware relationship architecture. It does not authorize schema change, application-source change, implementation, conversion, backup-format bump, commit, push, publication, or deploy. Recommendations in this document are unaccepted until the author records a decision. Schema and implementation remain unauthorized.

Architecture approval, specification acceptance, implementation authorization, verification, and author acceptance stay separate. A returned specification is not an accepted specification. An accepted specification is not authorized implementation.

## 1. Purpose

Story Loom needs one shared relationship identity that every participant can open, with independent participant perspectives. Current profile-local relationship arcs live on one character dossier. Current World relationships are binary simple edges. Neither store is the SL2-037 shared relationship.

This specification covers:

- shared relationship identity
- pair and 2+ participant groups
- character and institution participants
- collective dynamics separate from directional perspectives
- optional facets
- distinct unknown, unrecorded, neutral, unresolved, and not-applicable states
- story-point history by reuse of SL2-004
- author-reviewed, non-destructive conversion of existing profile-local arcs
- recovery: backup, restore, ID remap, unresolved participants

## 2. Authority and sources

Read with this specification:

- `AGENTS.md`, `PROJECT_RULES.md`
- `docs/development/CURRENT-INCREMENT.md`
- `docs/architecture/ARCHITECTURE.md`, `docs/architecture/ADR-REGISTER.md`
- ADR-023, ADR-026, ADR-039, ADR-043, ADR-047, ADR-051, ADR-052, ADR-072, ADR-112, ADR-118
- ADR-004, ADR-007, ADR-033, ADR-034, ADR-066, ADR-067, ADR-125, ADR-126 as supporting constraints
- `docs/architecture/ux/REFERENCE-CONNECTIVITY.md`
- `docs/development/MASTER-BACKLOG.md` section Participant-aware relationship arcs
- `docs/development/ROADMAP.md` B1 relationship wording and C1 graph note

Locked ADR summaries used here:

| ADR | Binding intent |
|---|---|
| ADR-023 | Relationships and arcs never auto-inherit across identity variants. |
| ADR-026 | Optional 2+ participants including institutions; retain simple edges; objective relationship versus directional perception; time, history, and evidence; no automatic merge. |
| ADR-039 | Author-defined completeness; intentional unknown and not applicable stay distinct; no creative quality score. |
| ADR-043 | Resolved, explicitly absent, unknown, conflicting, inapplicable, and restricted stay distinct; incomplete profile does not imply absence. |
| ADR-047 | Participants resolve by stable identity; name alone is insufficient. |
| ADR-051 | Effective values resolve by history, story point, authority, and provenance. |
| ADR-052 | Authoritative relationships and read-through views; no independent copies. |
| ADR-072 | Preserve historical understanding and sources; reviewed lifecycle. |
| ADR-112 | Unified reference browsing and editing; preserve headers. |
| ADR-118 | Progressive disclosure; no mandatory advanced setup. |

`PROJECT_RULES.md` currently names `RecordRelation` as the canonical relationship graph for Living Character Profile upgrade. Architecture v1.0 and the approved backlog keep A2 simple links on `RecordLink`, `RecordRelation`, and `PlaceRelation`, and assign comprehensive semantic relationships to SL2-037. This specification treats that as a later implementation-time amendment need. It does not override `PROJECT_RULES.md`. Implementation that introduces a shared relationship store needs an explicit author amendment of that rule before writes.

## 3. Ownership

| Package | Owns | Does not own |
|---|---|---|
| SL2-037 | Shared relationship identity, participants, collective dynamics, directional perspectives, conversion destination, recovery of those identities | Profile editor chrome, character identity, simple A2 links, C1 graph presentation |
| SL2-040 | Character-profile relationship editor: names the profile owner, edits each directional perspective separately, navigates by shared relationship ID, optional fields, progressive disclosure, no numeric score | Relationship identity |
| SL2-006 | Stable character `Record.id` | Relationship storage |
| SL2-018 | Later B1 participant picker and backlink from each participant profile to the same relationship | A2 minimum slice expansion; SL2-037 identity |
| SL2-004 | Story-point and narrative-history resolution | A second relationship history store |
| SL2-003, SL2-012 | Authority, evidence, planned-versus-written comparison | Relationship identity |
| SL2-010 | Holder-specific knowledge | Automatic knowledge transfer |
| SL2-007 | Later persistence, backup, and compatibility if a new store or format is authorized | This specification's writes |
| SL2-023 | Later visualization of arcs | Identity, perspectives, history |
| SL2-020, SL2-023 through SL2-027 | C1 graph presenter remains unresolved | This specification does not assign the presenter |

A2 simple links stay `RecordLink`, `RecordRelation`, and `PlaceRelation`. Those stores keep their current binary endpoints, kinds, and writers. SL2-037 does not widen them into multi-participant semantic relationships.

The existing World Relationships page (`RelationshipExplorer`, `src/world/relationshipGraph.ts`, `src/server/services/relationshipGraphService.ts`) remains a simple graph of existing place relations, record relations, links, and mentions. It is not SL2-037.

## 4. Current baseline (HEAD `a210f9f`)

### 4.1 Profile-local relationship arcs

Relationship development today lives in `fields.characterDevelopment.arcs` on one character dossier (`src/domain/characterDevelopment.ts`).

`DevelopmentArc` fields relevant here:

- `id`, `title`, `description`, `template`, `approval`, `movement`, `scope`, `bookProjectId`, `parentArcId`
- `participantRecordIds`: unique non-empty strings
- `relationId`: optional pointer to an existing `RecordRelation.id`
- `perceptions`: `RelationshipPerception[]` with `recordId`, `feeling`, `belief`
- starting state, desired outcome, starting belief, emerging truth, internal and external conflict, stakes, notes
- `milestones`: `MilestoneLink[]` with optional book, chapter, scene, passage pin, story event, Weave beat, and reference

A Relationships-section arc is any arc whose `template === "relationship"`, or that has a `relationId`, or that has perceptions. Adding an arc from Relationships starts `template: "relationship"` and includes the originating character once (`newRelationshipParticipantIds`). Adding an arc from Character development keeps `positive_change` and empty participants.

The character-profile Relationships editor (`CharacterDevelopmentPanel`) lists same-book and series-shared characters from `loadSeriesDevelopment`. Institutions are absent from that participant catalog. Perceptions currently capture feeling and belief only. Empty feeling or belief is stored as `""`. The catalog `relations` list is `RecordRelation` rows for the open character in the current project.

The same arc is not stored on the other participants' dossiers. Opening another participant's profile does not open that originating arc. `CharacterProfileView` lists local arcs only.

Series-shared dossiers are edited only in the home book (`CharacterDevelopmentSection`). Overlay version stays 1. Variants cannot inherit arcs or state history.

Saves go through `saveCharacterDevelopment` and `updateRecord`. Participant IDs are uniqued on save. Current remap already rewrites `participantRecordIds`, perception `recordId`, and `relationId` inside character-development JSON (`backupIdRemap.ts`).

### 4.2 Simple World links

`RecordRelation` is a binary from-to row among characters, organizations, and places, with kinds `parent_of`, `sibling_of`, `spouse_of`, `member_of`, `leads`, `serves`, `allied_with`, `rival_of`, and `custom`. Self-links are refused. Scope is `book` or `series`. `PlaceRelation` covers place-to-place kinds. `RecordLink` covers manuscript-to-reference links.

These rows are audited structural links. They are not revisioned prose. They do not store directional feelings, beliefs, trust, or group dynamics.

### 4.3 Existing graph

`/projects/[projectId]/world/relationships` uses `WorldToolHeader`, which reuses `ProjectPageHeader`. The explorer draws existing edges. Edge families are `place`, `record`, `link`, and `mention`. This surface stays the current simple graph.

### 4.4 History already present

Character `StateChange` and Living World Profile `fieldHistory` already resolve by `NarrativePoint` and `OrderEdge`. `NarrativePoint` carries `bookProjectId`, `storyEventId`, `sequence`, optional boundary, chapter, and scene. A3 Slice 1 `narrativeContextService` assembles those inputs for reads. SL2-037 reuses that resolution. It does not create a second history store.

Portable backup format version is 3. Versions 1 and 2 stay readable.

## 5. Target architecture

### 5.1 Shared relationship identity

**Requirement.** SL2-037 owns one shared relationship ID. Creating a relationship from a character profile yields that one ID, and that profile's character is a participant. The same relationship opens from every participant profile. A repeated participant ID is kept once.

**Unaccepted recommendation R1.** Persist the shared relationship as its own stable identity, independent of any one participant dossier and independent of `RecordRelation.id`. Profile pages read that identity. They do not keep a second authoritative copy of the relationship on each dossier.

**Unaccepted recommendation R2.** Keep an optional citation from the shared relationship to an existing `RecordRelation.id` when the author already recorded a simple edge. The citation does not convert the simple edge into the shared relationship, and deleting or keeping the simple edge does not silently rewrite the shared relationship.

Rejected alternatives, recorded so they are not treated as decided:

- Store the shared relationship only on the originating dossier. Other participants cannot open the same identity.
- Copy the same arc onto every participant dossier. That duplicates authoritative data (ADR-052).
- Widen `RecordRelation` into a multi-participant semantic entity. That store is the A2 simple-link graph.

Physical persistence (new tables, Record-backed identity, or another additive store) is an author decision. Schema remains unauthorized.

### 5.2 Participants

**Requirement.** Pair relationships and groups of more than two are both valid. Institutions remain valid participants under ADR-026. Participants are stable record IDs (ADR-047). Name matching is insufficient.

Character participants use SL2-006 `Record.id`. Relationship membership does not inherit across identity variants (ADR-023). A variant is a distinct participant when the author adds that variant's ID.

**Unaccepted recommendation R3.** Eligible participants are:

- `character_dossier` records available to the current book
- institution records: `worldbuilding` records whose kind is `organization`, available to the current book

Places stay on `PlaceRelation` and current `RecordRelation` endpoints. This specification does not add places as SL2-037 participants unless the author later decides that.

**Unaccepted recommendation R4.** A live shared relationship keeps at least two participants. Removing a participant is an explicit author action. If Trash, restore, or remap leaves fewer than two resolvable participants, the relationship stays stored, is reported unresolved, and is not auto-deleted.

Creating from a character profile includes that character once. Creating from an institution profile, if a later institution host is authorized, includes that institution once. SL2-040 hosts the character-profile editor. Institution-profile hosting is an author decision.

Availability follows existing series rules (ADR-007): book-local participants stay in that book; series-shared participants keep one `Record.id`. Availability is not knowledge.

Standalone books keep the same capability without series setup (ADR-004).

### 5.3 Collective dynamic and directional perspectives

**Requirement.** A group has a shared collective dynamic and, separately, directional perspectives between specific participants. The collective dynamic is not copied into a participant's perspective.

Each perspective names:

- the holding participant
- the participant or group toward whom it is directed

The profile owner can hold a perspective. Perspectives need not match. One participant may be unaware of another's perspective.

Recording one direction stores only that direction. Reciprocal feelings, beliefs, attraction, trust, knowledge, and consent exist only when the author records that reverse direction.

**Unaccepted recommendation R5.** A pair is a group of two. The pair may still have a collective dynamic (the relationship as a shared fact) and two directional perspectives. The collective dynamic is optional. An empty collective dynamic stays unrecorded.

**Unaccepted recommendation R6.** Perspective targets may be one other participant or the relationship group. A perspective from A toward B is distinct from a perspective from A toward the group.

Institution participants may appear as holders or targets. Whether an institution holds feelings, or only participates in the collective dynamic, is an author decision. Until that decision, the store must be able to record an institution as a participant without inventing a reverse perspective.

### 5.4 Optional facets

**Requirement.** Facets are optional:

- feelings
- beliefs
- trust
- desires
- fears
- misconceptions
- unspoken feelings
- boundaries
- conflicts
- relevant knowledge
- development milestones
- supporting evidence

No numeric relationship score is required (ADR-039). Completeness stays author-defined. A missing facet is not a quality finding.

Relevant knowledge and misconceptions belong to the holding participant (ADR-033, ADR-066). They do not transfer to another participant (ADR-067). SL2-037 may cite SL2-010 knowledge items. It does not create a second knowledge store.

Development milestones may cite existing `MilestoneLink` evidence: book, chapter, scene, passage revision and hash, story event, Weave beat, and reference. Supporting evidence reuses SL2-003 and SL2-012. Saving a plan does not establish canon (ADR-021, ADR-022, ADR-065).

**Unaccepted recommendation R7.** Current-state facets may start as optional author text, matching today's feeling and belief notes. Structured SL2-010 citations can follow after those contracts are the accepted consumer path. The first later slice does not need every facet editor.

### 5.5 Presence and resolution states

**Requirement.** Unknown, unrecorded, neutral, intentionally unresolved, and not applicable stay distinct (ADR-043, ADR-034, ADR-039). An empty field stays unrecorded. Empty is not a feeling, a belief, or a neutral value.

| State | Meaning |
|---|---|
| unrecorded | The author has not stored a value. Default for a missing or empty field. |
| unknown | The author recorded that the value is unknown. |
| neutral | The author recorded a neutral stance. |
| unresolved | The author recorded that the matter stays intentionally unresolved. |
| not applicable | The author recorded that the facet does not apply. |
| recorded | The author stored content for that facet. |

These states apply per facet, per perspective, and per collective-dynamic field. One participant's unknown trust does not set another participant's trust.

Current `RelationshipPerception` empty strings map to unrecorded on conversion preview. They do not map to neutral.

Current character `StateChange.presence` of `set` versus `unknown`, and omitted facets as unset, is the nearest existing pattern. SL2-037 needs the fuller set above. Exact stored tokens are an author decision at schema time.

### 5.6 Story-point history

**Requirement.** Historical and story-point-specific perspectives stay independent for each participant. An author-reviewed change keeps the earlier state (ADR-051, ADR-072). SL2-037 reuses SL2-004. It does not create a second history store.

Resolution uses existing `NarrativePoint` and `OrderEdge` rules already used by character state and world-profile `fieldHistory`. Series order is not story chronology. Manuscript position is not story order.

Established canon, a participant's belief, a proposed development, and unresolved information stay distinct. Corrections keep the earlier entry and point at it, matching current `supersedesId` practice on character state.

**Unaccepted recommendation R8.** Store dated relationship changes as SL2-004-addressable history on the shared relationship identity, with holder and direction on each perspective change. Current undated values are not earlier story truth. As-of views call the SL2-004 resolver. A3 incompleteness does not authorize a parallel chronology.

Until a later authorized history slice, current-state editing may exist without as-of relationship views. History remains required for SL2-037 completion.

### 5.7 Authority, protection, and writes

Canon is never inferred from a relationship, a conversion, a picker selection, or a graph edge.

Relationship writes, when later authorized, need one writer with stale checks, audit, availability, and protection rules consistent with existing record and relation writers. Assistant apply, import, and MCP stay off this writer unless a later authorization says otherwise.

Protected manuscript text stays on the existing unlock or manuscript-scope package path. Relationship evidence may cite a passage revision and hash. Citation does not edit prose.

Approved relationship content refuses silent bulk overwrite, matching current approved-field practice.

### 5.8 Profile editor (SL2-040)

SL2-040 hosts the editor inside the character profile. The editor:

- identifies the profile owner
- edits each directional perspective on its own, including the owner's
- navigates by the shared relationship ID
- keeps fields optional
- reveals advanced facets progressively (ADR-112, ADR-118)
- requires no numeric score

The page keeps the existing project header. Nested navigation uses breadcrumbs. This specification does not add a second header.

Until SL2-037 identity exists, the current profile-local Relationships editor stays the live surface.

### 5.9 Later SL2-018 consumer

SL2-018 later supplies the participant picker and the backlink from each participant profile to the same relationship. That use is a B1 consumer. It does not extend the A2 minimum slice or A-G11. The picker returns stable record IDs and continues to use existing availability resolvers.

## 6. Conversion of existing profile-local arcs

**Requirement.** Existing profile-local arcs stay until author-reviewed conversion. Conversion preserves author content, participant identities, feelings, beliefs, history, and evidence. Potential duplicate relationship arcs are presented for author-reviewed reconciliation. Existing arcs are not automatically merged, deleted, or overwritten (ADR-026). Conversion is author-reviewed and non-destructive (ADR-125).

### 6.1 What conversion reads

Conversion inventory, when later authorized, reads live character dossiers available to the book or series and collects arcs that are relationship arcs by the current rule: `template === "relationship"`, or `relationId` set, or `perceptions.length > 0`.

For each such arc it records:

- originating dossier `Record.id` and home book
- arc `id`, title, description, template, approval, movement, scope, book, parent
- `participantRecordIds`
- `relationId`
- perceptions (`recordId`, `feeling`, `belief`)
- starting state, desired outcome, starting belief, emerging truth, conflicts, stakes, notes
- milestones and evidence pins

Non-relationship development arcs stay on the dossier. Conversion does not move `positive_change` or other non-relationship arcs.

### 6.2 Duplicate presentation

**Unaccepted recommendation R9.** Present a potential duplicate group when two or more inventoried arcs share the same unordered participant-ID set, or share the same `relationId`, or one arc's participants are a subset of another's and titles or perceptions overlap. The preview shows each source arc in full. The author chooses keep separate, convert one, convert selected, or defer. The default is keep existing.

Name similarity alone does not group duplicates. Unresolved participant IDs stay visible and block silent grouping.

### 6.3 Apply rules

When conversion apply is later authorized:

- Preview, confirm, one transaction, stale-preview refusal, idempotent rerun.
- Create shared relationship identities only for author-selected arcs.
- Copy feelings and beliefs onto the originating holder's perspective toward the recorded other participant or group. Empty feeling or belief stays unrecorded.
- Keep original arc IDs, dossier revisions, and overlay JSON until the author separately chooses to retire a converted local arc.
- Retirement of a local arc, if offered, is a later explicit action after the shared identity is confirmed present. Default is keep the local arc.
- Do not delete `RecordRelation` rows cited by `relationId`.
- Do not rewrite manuscript prose, canon, protection, or simple links.
- Failed or cancelled conversion writes nothing.

**Unaccepted recommendation R10.** After conversion, the character profile lists the shared relationship by its shared ID and may still show the unconverted local arc until the author retires it. Dual listing is labeled so the author can see both sources.

Conversion does not run on read, backup, restore, or dossier save.

## 7. Recovery

**Requirement.** Backup, restore, ID remap, and unresolved participants are part of SL2-037. Recovery follows ADR-126: verified full and portable recovery, preserved relationships, recoverable interruptions, no destructive downgrade assumption.

### 7.1 Backup and restore

When a shared store is later authorized:

- Full backup and portable backup carry shared relationship identities, participants, collective dynamics, perspectives, facet states, history citations, evidence pins, optional `RecordRelation` citations, and conversion provenance.
- Restore into an isolated database recovers those rows with the same IDs when the restore keeps IDs.
- Portable format versions 1, 2, and 3 stay readable. Those versions do not invent shared relationships from profile-local arcs.
- A new portable format version is required if the payload gains shared-relationship rows. Older applications refuse the unsupported version before writing.
- Versions stay readable; unsupported versions refuse before writing.

Profile-local arcs continue to travel inside `fields.characterDevelopment` as they do today.

### 7.2 ID remap

Remap rewrites known ID keys only. Prose, notes, and unknown extension keys stay.

Keys that later SL2-037 storage must remap include:

- shared relationship IDs
- participant record IDs
- perspective holder and target IDs
- optional `relationId` citations
- milestone and evidence record, event, beat, and book IDs
- conversion provenance pointing at originating dossier and local arc IDs

Current `backupIdRemap.ts` already remaps `participantRecordIds`, perception `recordId`, and `relationId` inside character development. Shared-relationship remap extends that typed-key approach. Literal strings that happen to equal an old ID stay put.

### 7.3 Unresolved participants

If a participant ID cannot be resolved after restore, remap, Trash, series detachment, or availability change:

- keep the stored ID
- report the participant as unresolved
- keep the relationship readable to remaining resolvable participants
- refuse silent drop, silent merge, and silent retarget by name

Trash of a participant hides that participant from live lists (`trashedAt`) and does not cascade-delete the shared relationship. Restore of the participant restores live resolution of the same ID.

Permanent deletion stays in `trashService` after backup, and only under existing Trash rules. A later SL2-037 deletion contract must name blocking dependents. This specification does not authorize permanent deletion behavior beyond that existing boundary.

### 7.4 Isolated verification

Later recovery verification uses invented fixtures and private isolated restored copies. The author database stays closed. Existing backups are not overwritten. A sole recovery copy is not used for fault injection.

## 8. C1 graph presenter

ROADMAP.md, MASTER-BACKLOG.md, and REFERENCE-CONNECTIVITY.md leave the C1 relationship-graph presenter unresolved among SL2-020 and SL2-023 through SL2-027. No accepted decision in those sources assigns the presenter. This specification leaves that assignment open.

The current `RelationshipExplorer` remains the simple graph of existing links. A later C1 presenter may visualize SL2-037 relationships. It does not own identity, perspectives, or history. Architecture v1.0 requires no graph database.

## 9. Out of scope

This specification does not:

- change schema or application source
- convert existing arcs
- widen `RecordLink`, `RecordRelation`, or `PlaceRelation`
- implement SL2-040, SL2-018 B1 picker or backlinks, or C1 visualization
- complete A2, A3, SL2-006, SL2-018, or SL2-037
- certify A-G01 through A-G16
- update Help, `PROGRESS.md`, or governance records
- open the author database or use ports 2112, 2154, or 2156

Help and `PROGRESS.md` update in the same later change that implements behavior. Planned features stay undocumented as available.

## 10. Recommended later slices (unaccepted)

These slices are sequencing recommendations only. None is authorized.

**First later implementation slice: SL2-037-S1, shared identity and current-state perspectives.**

After specification acceptance, `PROJECT_RULES.md` amendment if required, schema authorization, and implementation authorization:

- create one shared relationship ID from a character profile, including that character
- add further character or institution participants by stable ID, uniqued
- open the same relationship from each participant profile
- store optional collective dynamic and independent directional perspectives
- optional current-state feelings, beliefs, and the other named facets as unrecorded-by-default text or state
- recording one direction does not create the reverse
- existing profile-local arcs remain readable and unconverted
- A2 simple links stay unchanged
- backup, restore, remap, and unresolved-participant reporting for the new identities
- no conversion apply, no C1 graph, no numeric score, no second history store

**Later slices, still unauthorized:**

- SL2-037-S2: SL2-040 profile editor with progressive disclosure
- SL2-037-S3: SL2-004 story-point history for perspectives and collective dynamics
- SL2-037-S4: read-only conversion inventory and duplicate preview
- SL2-037-S5: author-confirmed conversion apply, local arcs kept by default
- SL2-037-S6: SL2-018 B1 participant picker and backlinks
- C1 visualization after the presenter package is decided

A read-only conversion inventory can be specified as a preparatory slice, but identity must exist before conversion apply. The first write slice is S1.

## 11. Author decisions

The author needs to decide the following. Until then they stay open. Recommendations above stay unaccepted.

1. Persistence shape for the shared relationship identity (dedicated store, Record-backed identity, or another additive store).
2. Whether places may be SL2-037 participants, or only characters and institutions.
3. Whether an institution may hold a directional perspective, or only participate in the collective dynamic.
4. Whether a live relationship may remain with fewer than two resolvable participants, and how Trash of a participant is presented.
5. Home and availability of a shared relationship: creating book, series scope when all participants are series-shared, or another rule.
6. Whether shared relationship content is revisioned author content, structural audited metadata, or a split of both.
7. Whether conversion may later retire a local arc, and the default keep-versus-retire choice.
8. Duplicate-group matching rules beyond same participant set and same `relationId`.
9. Stored tokens for unrecorded, unknown, neutral, unresolved, not applicable, and recorded.
10. Whether the first write slice includes every optional facet editor or only identity, participants, and feeling/belief.
11. Portable backup format bump timing.
12. Institution-profile host for creating and opening relationships, versus character-profile host only (SL2-040).
13. `PROJECT_RULES.md` amendment of the `RecordRelation` canonical-graph sentence before implementation.
14. C1 graph presenter among SL2-020 and SL2-023 through SL2-027.
15. Whether SL2-004 as-of views are required in the first write slice or in a later history slice.

## 12. Blockers

Actual blockers for implementation, not for this specification:

- Specification is unaccepted.
- Schema change is unauthorized.
- Implementation is unauthorized.
- SL2-037 remains B1 and incomplete. Current increment records do not authorize B1 writes.
- `PROJECT_RULES.md` still names `RecordRelation` as the canonical relationship graph. Implementation needs an explicit amendment if a new store is chosen.
- SL2-004 / A3 history contracts remain incomplete for full story-point relationship views. Current-state S1 can be specified without those views; SL2-037 completion cannot.
- SL2-040 editor is unimplemented.
- SL2-018 B1 picker and backlinks are unimplemented. A2 picker return of `Record.id` is reusable later.
- C1 presenter is unresolved. That blocks C1 visualization only.
- Authoritative database migration, publication, and deploy stay separately gated.

This specification work had no execution blocker. The isolated worktree was readable at the named baseline. The author database was not opened.

## 13. Future acceptance notes

These notes apply only to a later authorized increment. They are unverified.

- One shared relationship ID from every participant profile.
- Originating character included once when created from that profile.
- Pairs and 2+ groups valid. Institutions valid under ADR-026.
- Collective dynamic separate from directional perspectives.
- Reverse direction stored only when recorded.
- Optional facets. Empty stays unrecorded. Unknown, unrecorded, neutral, unresolved, and not applicable stay distinct.
- No required numeric score.
- Story-point history reuses SL2-004.
- Existing arcs stay until author-reviewed conversion. Duplicates presented. No automatic merge, delete, or overwrite.
- Backup, restore, remap, and unresolved participants preserve stored IDs and report gaps.
- A2 simple links unchanged.
- C1 presenter remains a separate decision.

## 14. Confirmation

This file is the specification deliverable. Schema, application source, tests, Help, `PROGRESS.md`, and governance records were not edited by this work. No conversion, migration, backup, restore, commit, push, publication, or deploy was performed.
