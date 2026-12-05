# Unified Narrative Architecture v1.0
Approved 2026-12-05. Read PROJECT_RULES.md and AGENTS.md first for current implementation constraints. This is the approved target, not a claim of implementation. The [ADR register](ADR-REGISTER.md) indexes detailed consolidated requirements. No architecture approval authorizes a write.

Eight logical domains: platform/ownership; manuscripts; characters; worldbuilding/terminology; shared narrative infrastructure; knowledge; planning; contextual intelligence. Retain the existing modular Next.js/TypeScript/Prisma/SQLite/Electron application. No mandatory microservices, graph or vector database.

Shared context dimensions: ownership and availability; editorial draft/revision; fictional history; event/time; reader presentation cutoff; identity/perspective; authority/resolution/protection; operation permissions. Resolve independently; unknown, restricted, conflicting and absent are different. Do not duplicate authoritative data in derived views.

Records own reference and character identity; manuscript drafts own prose; revisions own saved evidence; events own occurrence; chronology owns order; knowledge owns holder understanding; revelation owns reader access; plans own intentions; findings own advisory observations; proposals own unapplied changes. Stable IDs and provenance survive compatible changes. Never infer canon or creative mappings. Deterministic policy checks precede AI transmission and mutation.

Navigation follows author intent: Library, Overview, Write, Read, World, Plan, Assist, Publish. Preserve existing headers, components and layouts; advanced capabilities optional. Source-level evidence is not a runtime pass.

Existing legacy contracts remain binding until a specifically authorized increment changes them compatibly. If a target requirement conflicts with current PROJECT_RULES.md, report the conflict and seek explicit amendment rather than silently overriding either. See ../development/CURRENT-INCREMENT.md for the current authorization. See ../development/MASTER-BACKLOG.md and ROADMAP.md for scope.
