import { errorIssue, type Issue } from "@/domain/issues";
import { isWorldType } from "@/ui/world";

/** Dedicated audit action for a reviewed World-record home change. Ordinary audit rows are not lineage. */
export const OWNERSHIP_TRANSFER_ACTION = "record.ownership_transfer";
export const OWNERSHIP_TRANSFER_KIND = "ownership_transfer";

const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

export interface OwnershipTransferPayload {
  kind: typeof OWNERSHIP_TRANSFER_KIND;
  eventId: string;
  sequence: number;
  recordId: string;
  recordRevision: number;
  fromProjectId: string;
  toProjectId: string;
  workspaceId: string;
  imageIds: string[];
  proofreadRunIds: string[];
  transferredAt: string;
  previewToken: string;
}

export interface TransferAuditRow {
  id: string;
  projectId: string;
  action: string;
  detailsJson: string;
}

export interface TransferRecordRow {
  id: string;
  projectId: string;
  type: string;
  currentRevision: number;
}

export interface TransferRevisionRow {
  id: string;
  recordId: string;
  revisionNumber: number;
  sourceId: string;
}

export interface TransferSourceRow {
  id: string;
  projectId: string;
}

export interface TransferProjectRow {
  id: string;
  workspaceId: string;
}

export interface OwnershipTransferBackupView {
  workspace: { id: string };
  projects: TransferProjectRow[];
  records: TransferRecordRow[];
  revisions: TransferRevisionRow[];
  sources: TransferSourceRow[];
  auditEntries: TransferAuditRow[];
}

export interface ValidatedTransferLineage {
  issues: Issue[];
  /** Records whose transfer lineage reconstructed a home change and matched historical sources. */
  validatedRecordIds: Set<string>;
  historicalHome: (recordId: string, revisionNumber: number) => string | undefined;
}

function integrity(message: string): Issue {
  return errorIssue("BACKUP_INTEGRITY", message);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string" && item.length > 0);
}

function parseDetails(detailsJson: string): unknown {
  return JSON.parse(detailsJson) as unknown;
}

function looksLikeTransferObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export function isTransferAuditAction(action: string): boolean {
  return action === OWNERSHIP_TRANSFER_ACTION;
}

export function detailsLookLikeOwnershipTransfer(details: unknown): boolean {
  if (!looksLikeTransferObject(details)) return false;
  if (details.kind === OWNERSHIP_TRANSFER_KIND) return true;
  return (
    "eventId" in details &&
    "sequence" in details &&
    "recordId" in details &&
    "fromProjectId" in details &&
    "toProjectId" in details &&
    "recordRevision" in details
  );
}

export function parseOwnershipTransferPayload(
  details: unknown,
): { ok: true; payload: OwnershipTransferPayload } | { ok: false; message: string } {
  if (!looksLikeTransferObject(details)) {
    return { ok: false, message: "Ownership-transfer details must be a JSON object." };
  }
  if (details.kind !== OWNERSHIP_TRANSFER_KIND) {
    return { ok: false, message: `Ownership-transfer kind must be "${OWNERSHIP_TRANSFER_KIND}".` };
  }
  if (!isNonEmptyString(details.eventId)) return { ok: false, message: "Ownership-transfer eventId is missing." };
  if (!Number.isInteger(details.sequence) || (details.sequence as number) < 1) {
    return { ok: false, message: "Ownership-transfer sequence must be an integer starting at 1." };
  }
  if (!isNonEmptyString(details.recordId)) return { ok: false, message: "Ownership-transfer recordId is missing." };
  if (!Number.isInteger(details.recordRevision) || (details.recordRevision as number) < 1) {
    return { ok: false, message: "Ownership-transfer recordRevision must be an integer of 1 or greater." };
  }
  if (!isNonEmptyString(details.fromProjectId)) return { ok: false, message: "Ownership-transfer fromProjectId is missing." };
  if (!isNonEmptyString(details.toProjectId)) return { ok: false, message: "Ownership-transfer toProjectId is missing." };
  if (details.fromProjectId === details.toProjectId) {
    return { ok: false, message: "Ownership-transfer fromProjectId and toProjectId must differ." };
  }
  if (!isNonEmptyString(details.workspaceId)) return { ok: false, message: "Ownership-transfer workspaceId is missing." };
  if (!isStringArray(details.imageIds)) return { ok: false, message: "Ownership-transfer imageIds must be an array of ids." };
  if (!isStringArray(details.proofreadRunIds)) {
    return { ok: false, message: "Ownership-transfer proofreadRunIds must be an array of ids." };
  }
  if (!isNonEmptyString(details.transferredAt) || !ISO_TIMESTAMP.test(details.transferredAt)) {
    return { ok: false, message: "Ownership-transfer transferredAt must be an ISO timestamp." };
  }
  if (!isNonEmptyString(details.previewToken)) return { ok: false, message: "Ownership-transfer previewToken is missing." };
  return {
    ok: true,
    payload: {
      kind: OWNERSHIP_TRANSFER_KIND,
      eventId: details.eventId,
      sequence: details.sequence as number,
      recordId: details.recordId,
      recordRevision: details.recordRevision as number,
      fromProjectId: details.fromProjectId,
      toProjectId: details.toProjectId,
      workspaceId: details.workspaceId,
      imageIds: details.imageIds,
      proofreadRunIds: details.proofreadRunIds,
      transferredAt: details.transferredAt,
      previewToken: details.previewToken,
    },
  };
}

export function backupContainsTransferLineage(auditEntries: TransferAuditRow[]): boolean {
  for (const entry of auditEntries) {
    if (isTransferAuditAction(entry.action)) return true;
    try {
      if (detailsLookLikeOwnershipTransfer(parseDetails(entry.detailsJson))) return true;
    } catch {
      // Unreadable details are reported by the ordinary audit JSON check.
    }
  }
  return false;
}

interface ParsedTransferEvent {
  auditId: string;
  auditProjectId: string;
  payload: OwnershipTransferPayload;
}

function homeAfterEvents(originalHome: string, events: ParsedTransferEvent[], revisionNumber: number): string {
  let home = originalHome;
  for (const event of events) {
    if (event.payload.recordRevision < revisionNumber) home = event.payload.toProjectId;
    else break;
  }
  return home;
}

/**
 * Validate dedicated ownership-transfer audit rows. Ordinary audit actions stay
 * non-authoritative. A workspace with no transfer-shaped rows keeps the current
 * source/home rule in the caller.
 */
export function validateOwnershipTransferLineage(backup: OwnershipTransferBackupView): ValidatedTransferLineage {
  const issues: Issue[] = [];
  const validatedRecordIds = new Set<string>();
  const homesByRecord = new Map<string, { originalHome: string; events: ParsedTransferEvent[] }>();
  const projectIds = new Set(backup.projects.map((project) => project.id));
  const projectWorkspace = new Map(backup.projects.map((project) => [project.id, project.workspaceId]));
  const records = new Map(backup.records.map((record) => [record.id, record]));
  const sources = new Map(backup.sources.map((source) => [source.id, source]));
  const revisionsByRecord = new Map<string, TransferRevisionRow[]>();
  for (const revision of backup.revisions) {
    const list = revisionsByRecord.get(revision.recordId) ?? [];
    list.push(revision);
    revisionsByRecord.set(revision.recordId, list);
  }

  const parsedEvents: ParsedTransferEvent[] = [];
  const eventIds = new Set<string>();

  for (const entry of backup.auditEntries) {
    let details: unknown;
    try {
      details = parseDetails(entry.detailsJson);
    } catch {
      if (isTransferAuditAction(entry.action)) {
        issues.push(integrity(`Audit entry ${entry.id} has unreadable ownership-transfer details.`));
      }
      continue;
    }

    const transferAction = isTransferAuditAction(entry.action);
    const transferShaped = detailsLookLikeOwnershipTransfer(details);
    if (!transferAction && !transferShaped) continue;
    if (!transferAction && transferShaped) {
      issues.push(
        integrity(
          `Audit entry ${entry.id} carries an ownership-transfer payload on action ${entry.action}, which is not transfer lineage.`,
        ),
      );
      continue;
    }

    const parsed = parseOwnershipTransferPayload(details);
    if (!parsed.ok) {
      issues.push(integrity(`Audit entry ${entry.id} has a malformed ownership-transfer payload. ${parsed.message}`));
      continue;
    }
    const payload = parsed.payload;
    if (eventIds.has(payload.eventId)) {
      issues.push(integrity(`Ownership-transfer event ${payload.eventId} is duplicated.`));
    }
    eventIds.add(payload.eventId);
    if (payload.workspaceId !== backup.workspace.id) {
      issues.push(integrity(`Ownership-transfer event ${payload.eventId} belongs to another workspace.`));
    }
    if (entry.projectId !== payload.toProjectId) {
      issues.push(
        integrity(
          `Ownership-transfer event ${payload.eventId} is attached to ${entry.projectId}, not destination ${payload.toProjectId}.`,
        ),
      );
    }
    for (const projectId of [payload.fromProjectId, payload.toProjectId, entry.projectId]) {
      if (!projectIds.has(projectId)) {
        issues.push(integrity(`Ownership-transfer event ${payload.eventId} names missing project ${projectId}.`));
      } else if (projectWorkspace.get(projectId) !== backup.workspace.id) {
        issues.push(integrity(`Ownership-transfer event ${payload.eventId} names project ${projectId} in another workspace.`));
      }
    }
    parsedEvents.push({ auditId: entry.id, auditProjectId: entry.projectId, payload });
  }

  const eventsByRecord = new Map<string, ParsedTransferEvent[]>();
  for (const event of parsedEvents) {
    const list = eventsByRecord.get(event.payload.recordId) ?? [];
    list.push(event);
    eventsByRecord.set(event.payload.recordId, list);
  }

  for (const [recordId, events] of eventsByRecord) {
    const record = records.get(recordId);
    if (!record) {
      // Permanent record deletion keeps unused transfer events until their owning
      // project is deleted. Leftover events are not lineage for a surviving record.
      continue;
    }
    if (!isWorldType(record.type)) {
      issues.push(integrity(`Ownership-transfer lineage names record ${recordId}, which is not a World reference.`));
      continue;
    }

    const ordered = [...events].sort((left, right) => left.payload.sequence - right.payload.sequence);
    const sequences = ordered.map((event) => event.payload.sequence);
    const uniqueSequences = new Set(sequences);
    if (uniqueSequences.size !== sequences.length) {
      issues.push(integrity(`Record ${recordId} has duplicate ownership-transfer sequence numbers.`));
      continue;
    }
    if (sequences[0] !== 1 || sequences.some((sequence, index) => sequence !== index + 1)) {
      issues.push(integrity(`Record ${recordId} ownership-transfer sequence is incomplete or out of order.`));
      continue;
    }

    let previousRevision = 0;
    let expectedFrom = ordered[0].payload.fromProjectId;
    let chainOk = true;
    for (const event of ordered) {
      if (event.payload.recordRevision < previousRevision) {
        issues.push(integrity(`Record ${recordId} ownership-transfer recordRevision moved backwards.`));
        chainOk = false;
        break;
      }
      if (event.payload.recordRevision > record.currentRevision) {
        issues.push(integrity(`Record ${recordId} ownership-transfer names a revision that does not exist.`));
        chainOk = false;
        break;
      }
      if (event.payload.fromProjectId !== expectedFrom) {
        issues.push(integrity(`Record ${recordId} ownership-transfer chain does not continue from the previous home.`));
        chainOk = false;
        break;
      }
      previousRevision = event.payload.recordRevision;
      expectedFrom = event.payload.toProjectId;
    }
    if (!chainOk) continue;

    const lastHome = ordered[ordered.length - 1].payload.toProjectId;
    if (lastHome !== record.projectId) {
      issues.push(
        integrity(`Record ${recordId} ownership-transfer lineage ends at ${lastHome}, not current home ${record.projectId}.`),
      );
      continue;
    }

    const revisions = [...(revisionsByRecord.get(recordId) ?? [])].sort((a, b) => a.revisionNumber - b.revisionNumber);
    const firstRevision = revisions.find((revision) => revision.revisionNumber === 1);
    const firstSourceProject = firstRevision ? sources.get(firstRevision.sourceId)?.projectId : undefined;
    if (!firstSourceProject || firstSourceProject !== ordered[0].payload.fromProjectId) {
      issues.push(integrity(`Record ${recordId} revision 1 provenance does not match the first ownership-transfer home.`));
      continue;
    }

    const originalHome = ordered[0].payload.fromProjectId;
    let sourcesMatch = true;
    for (const revision of revisions) {
      const sourceProject = sources.get(revision.sourceId)?.projectId;
      const expectedHome = homeAfterEvents(originalHome, ordered, revision.revisionNumber);
      if (!sourceProject || sourceProject !== expectedHome) {
        issues.push(
          integrity(
            `Revision ${revision.id} provenance does not match reconstructed historical home for record ${recordId}.`,
          ),
        );
        sourcesMatch = false;
      }
      if (sourceProject && !projectIds.has(sourceProject)) {
        issues.push(integrity(`Revision ${revision.id} provenance names missing project ${sourceProject}.`));
        sourcesMatch = false;
      }
    }
    if (!sourcesMatch) continue;

    const reconstructedChange = originalHome !== record.projectId;
    const sourcesAlreadyMatchHome = revisions.every((revision) => sources.get(revision.sourceId)?.projectId === record.projectId);
    if (!reconstructedChange || sourcesAlreadyMatchHome) {
      issues.push(integrity(`Record ${recordId} has unused ownership-transfer lineage with no reconstructed home change.`));
      continue;
    }

    validatedRecordIds.add(recordId);
    homesByRecord.set(recordId, { originalHome, events: ordered });
  }

  return {
    issues,
    validatedRecordIds,
    historicalHome: (recordId, revisionNumber) => {
      const lineage = homesByRecord.get(recordId);
      if (!lineage) return undefined;
      return homeAfterEvents(lineage.originalHome, lineage.events, revisionNumber);
    },
  };
}

export interface LiveTransferAuditRow {
  id: string;
  projectId: string;
  action: string;
  detailsJson: string;
}

export interface ParsedLiveTransferEvent {
  auditId: string;
  auditProjectId: string;
  recordId: string | null;
  namedProjectIds: string[];
  malformed: boolean;
}

/** Parse live audit rows for Trash preservation. Malformed transfer rows fail closed. */
export function parseLiveTransferEvents(rows: LiveTransferAuditRow[]): ParsedLiveTransferEvent[] {
  const events: ParsedLiveTransferEvent[] = [];
  for (const row of rows) {
    let details: unknown = null;
    let unreadable = false;
    try {
      details = parseDetails(row.detailsJson);
    } catch {
      unreadable = true;
    }
    const transferAction = isTransferAuditAction(row.action);
    const transferShaped = !unreadable && detailsLookLikeOwnershipTransfer(details);
    if (!transferAction && !transferShaped) continue;
    if (unreadable || !transferAction) {
      events.push({
        auditId: row.id,
        auditProjectId: row.projectId,
        recordId: looksLikeTransferObject(details) && isNonEmptyString(details.recordId) ? details.recordId : null,
        namedProjectIds: [row.projectId],
        malformed: true,
      });
      continue;
    }
    const parsed = parseOwnershipTransferPayload(details);
    if (!parsed.ok) {
      const named = [row.projectId];
      if (looksLikeTransferObject(details)) {
        if (isNonEmptyString(details.fromProjectId)) named.push(details.fromProjectId);
        if (isNonEmptyString(details.toProjectId)) named.push(details.toProjectId);
      }
      events.push({
        auditId: row.id,
        auditProjectId: row.projectId,
        recordId: looksLikeTransferObject(details) && isNonEmptyString(details.recordId) ? details.recordId : null,
        namedProjectIds: [...new Set(named)],
        malformed: true,
      });
      continue;
    }
    events.push({
      auditId: row.id,
      auditProjectId: row.projectId,
      recordId: parsed.payload.recordId,
      namedProjectIds: [...new Set([row.projectId, parsed.payload.fromProjectId, parsed.payload.toProjectId])],
      malformed: false,
    });
  }
  return events;
}
