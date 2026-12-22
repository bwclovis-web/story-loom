"use client";

import { Banner } from "@/components/ui/Banner";
import { ELIGIBLE_FIELD_PATHS, type InheritanceResolution } from "@/domain/characterInheritance";
import { characterFieldGroupLabel, characterFieldLabel } from "./characterFieldLabel";

const COPY = {
  heading: "Baseline inspection",
  lead: "Read-only field inspection. This view does not write, merge, reset, or approve records.",
  unavailable: "Foundation unavailable. Local values stay. Inherited values are not shown.",
  origin: "Originating record",
  baseline: "Foundational baseline",
  effective: "Current effective value",
  state: "Value state",
  approval: "Approval",
  provenance: "Provenance",
  established: "Established approval",
  notEstablished: "Not established",
  empty: "No eligible fields to inspect.",
};

export function CharacterBaselineInspection({ resolution }: { resolution: InheritanceResolution }) {
  return (
    <section className="stack" aria-labelledby="character-baseline-inspection">
      <h3 id="character-baseline-inspection">{COPY.heading}</h3>
      <p className="small muted">{COPY.lead}</p>
      {!resolution.foundationAvailable && resolution.mode !== "none" ? <Banner tone="error">{COPY.unavailable}</Banner> : null}
      {resolution.fields.length ? (
        <div className="stack">
          {(["identity", "psychology", "voice", "behavior"] as const).map((group) => {
            const known = new Set(
              ELIGIBLE_FIELD_PATHS.filter((item) => item.group === group).map((item) => item.path),
            );
            const fields = resolution.fields.filter((field) => known.has(field.path));
            if (!fields.length) return null;
            return (
              <details key={group} className="stack">
                <summary>{characterFieldGroupLabel(group)}</summary>
                {fields.map((field) => (
                  <details key={field.path} className="stack">
                    <summary className="small">
                      {characterFieldLabel(field.path)} · {field.state.replaceAll("_", " ")}
                      {field.effectiveDisplay ? ` · ${field.effectiveDisplay.slice(0, 80)}` : ""}
                    </summary>
                    <dl className="world-profile-facts">
                      <div className="world-profile-fact">
                        <dt>{COPY.baseline}</dt>
                        <dd>{field.baselineDisplay || "—"}</dd>
                      </div>
                      <div className="world-profile-fact">
                        <dt>{COPY.effective}</dt>
                        <dd>{field.effectiveDisplay || "—"}</dd>
                      </div>
                      <div className="world-profile-fact">
                        <dt>{COPY.origin}</dt>
                        <dd>
                          {field.originTitle || "—"}
                          {field.originRecordId ? ` (${field.originRecordId})` : ""}
                        </dd>
                      </div>
                      <div className="world-profile-fact">
                        <dt>{COPY.state}</dt>
                        <dd>{field.state.replaceAll("_", " ")}</dd>
                      </div>
                      <div className="world-profile-fact">
                        <dt>{COPY.approval}</dt>
                        <dd>
                          {field.localApproval === "approved" || field.originApproval === "approved"
                            ? COPY.established
                            : COPY.notEstablished}{" "}
                          · local {field.localApproval}
                          {field.originApproval ? ` · origin ${field.originApproval}` : ""}
                        </dd>
                      </div>
                      <div className="world-profile-fact">
                        <dt>{COPY.provenance}</dt>
                        <dd>{field.provenanceOrigin}</dd>
                      </div>
                    </dl>
                  </details>
                ))}
              </details>
            );
          })}
        </div>
      ) : (
        <p className="small muted">{COPY.empty}</p>
      )}
    </section>
  );
}
