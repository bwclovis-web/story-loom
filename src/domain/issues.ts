export const ISSUE_CODES = [
  "INVALID_JSON",
  "SCHEMA_INVALID",
  "UNSUPPORTED_FORMAT",
  "UNSUPPORTED_FORMAT_VERSION",
  "UNSUPPORTED_OPERATION",
  "APPROVAL_MISSING",
  "NOT_APPROVED",
  "TARGET_MISMATCH",
  "PACKAGE_ID_CONFLICT",
  "EMPTY_BATCH",
  "RECORD_NOT_FOUND",
  "RECORD_ID_CONFLICT",
  "DUPLICATE_TARGET",
  "STALE_REVISION",
  "STALE_PREVIEW",
  "SCOPE_VIOLATION",
  "PROTECTED_RECORD",
  "PROTECTED_CONFIRMATION_REQUIRED",
  "CANON_CONFIRMATION_REQUIRED",
  "PROPOSAL_MISMATCH",
  "INVALID_CHANGE",
  "INVALID_REFERENCE",
  "INVALID_PARENT",
  "NO_EFFECTIVE_CHANGE",
  "UNUSED_PROTECTED_OVERRIDE",
  "FIELD_NOT_PRESENT",
  "BACKUP_CHECKSUM_MISMATCH",
  "BACKUP_COUNT_MISMATCH",
  "BACKUP_INTEGRITY",
  "BACKUP_ID_COLLISION",
  "SERIES_SCHEMA_REQUIRED",
  "EDITORIAL_SCHEMA_REQUIRED",
  "UNSUPPORTED_STORE_VERSION",
  "EDITORIAL_UNAVAILABLE",
  "IMPORT_DECISION_REQUIRED",
  "IMPORT_INVALID",
  "IMAGE_INVALID",
  "IN_TRASH",
  "DELETE_BLOCKED",
] as const;

export type IssueCode = (typeof ISSUE_CODES)[number];

export interface Issue {
  code: IssueCode;
  severity: "error" | "warning";
  message: string;
  /** JSON path within the submitted document, e.g. "operations.2.expectedRevision". */
  path?: string;
  operationIndex?: number;
  recordId?: string;
}

export function errorIssue(code: IssueCode, message: string, extra: Partial<Issue> = {}): Issue {
  return { code, severity: "error", message, ...extra };
}

export function warningIssue(code: IssueCode, message: string, extra: Partial<Issue> = {}): Issue {
  return { code, severity: "warning", message, ...extra };
}

export function hasErrors(issues: readonly Issue[]): boolean {
  return issues.some((i) => i.severity === "error");
}
