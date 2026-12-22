import {
  scanSensoryText,
  sensorySavedBodyIdentity,
  type SensoryOccurrence,
  type SensoryTextReport,
} from "./sensoryAnalysis";

export interface SensoryWritePanelPin {
  revision: number;
  body: string;
  bodyIdentity: string;
}

export interface SensoryWritePanelLive {
  revision: number;
  body: string;
  unsaved: boolean;
}

export interface SensoryWritePanelState {
  pin: SensoryWritePanelPin;
  report: SensoryTextReport;
  stale: boolean;
  canJump: boolean;
}

/** Read-only scan of one saved chapter or scene. Reuses the shared sensory engine. */
export function buildSensoryWritePanelReport(body: string): SensoryTextReport {
  return scanSensoryText(body);
}

export function sensoryWritePanelPin(revision: number, body: string): SensoryWritePanelPin {
  return {
    revision,
    body,
    bodyIdentity: sensorySavedBodyIdentity(body),
  };
}

/** True when the open chapter or scene body no longer matches the saved manuscript body. */
export function sensoryWriteManuscriptBodyUnsaved(liveBody: string, savedBody: string): boolean {
  return sensorySavedBodyIdentity(liveBody) !== sensorySavedBodyIdentity(savedBody);
}

/**
 * Keep results bound to saved revision identity. Unsaved manuscript body text
 * is not scanned. Dirty notes or title-only edits do not stale saved results.
 * After a save or coalesced autosave, recompute from the new saved body.
 */
export function resolveSensoryWritePanelState(
  pin: SensoryWritePanelPin,
  live: SensoryWritePanelLive | null,
): SensoryWritePanelState {
  if (!live) {
    return {
      pin,
      report: buildSensoryWritePanelReport(pin.body),
      stale: false,
      canJump: true,
    };
  }

  if (live.unsaved) {
    return {
      pin,
      report: buildSensoryWritePanelReport(pin.body),
      stale: true,
      canJump: false,
    };
  }

  const liveIdentity = sensorySavedBodyIdentity(live.body);
  if (live.revision !== pin.revision || liveIdentity !== pin.bodyIdentity) {
    const nextPin = sensoryWritePanelPin(live.revision, live.body);
    return {
      pin: nextPin,
      report: buildSensoryWritePanelReport(nextPin.body),
      stale: false,
      canJump: true,
    };
  }

  return {
    pin,
    report: buildSensoryWritePanelReport(pin.body),
    stale: false,
    canJump: true,
  };
}

export function sensoryWriteOccurrenceHref(
  projectId: string,
  recordId: string,
  pin: SensoryWritePanelPin,
  occurrence: Pick<SensoryOccurrence, "start" | "end">,
): string {
  const query = new URLSearchParams({
    sensoryStart: String(occurrence.start),
    sensoryEnd: String(occurrence.end),
    sensoryRevision: String(pin.revision),
    sensoryBody: pin.bodyIdentity,
  });
  return `/projects/${encodeURIComponent(projectId)}/records/${encodeURIComponent(recordId)}?${query}`;
}

export function sensoryBookReportHref(projectId: string): string {
  return `/projects/${encodeURIComponent(projectId)}/write/sensory`;
}
