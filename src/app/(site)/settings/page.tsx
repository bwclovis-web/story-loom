import { HelpHint } from "@/components/HelpHint";
import { getAssistantConfig } from "@/server/assistantConfig";
import { APPEARANCE, SETTINGS } from "@/ui/labels";
import { loadSettingsViewAction } from "./actions";
import { RollingBackupPanel } from "../backup/RollingBackupPanel";
import { AppearanceSettings } from "./AppearanceSettings";
import { AssistantSettingsForm, LibrarySettingsForm, MirrorSettingsForm, SettingsLinks } from "./SettingsForms";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const view = await loadSettingsViewAction();
  const { status } = getAssistantConfig();

  return (
    <>
      <h1>{SETTINGS.heading}</h1>
      <p className="muted">{SETTINGS.lead}</p>
      <HelpHint anchor="settings" topic="Settings">
        Appearance, your own OpenAI API key, and optional library and backup mirror folders are on this page.
      </HelpHint>
      <SettingsLinks />

      <section className="panel stack" aria-labelledby="settings-appearance">
        <h2 id="settings-appearance" style={{ marginTop: 0 }}>
          {APPEARANCE.heading}
        </h2>
        <HelpHint anchor="settings-appearance" topic="appearance">
          Family, light or dark appearance, density, and atmosphere stay in this browser. Reset returns to the current
          appearance and Light.
        </HelpHint>
        <AppearanceSettings />
      </section>

      <section className="panel stack" aria-labelledby="settings-ai">
        <h2 id="settings-ai" style={{ marginTop: 0 }}>
          {SETTINGS.aiHeading}
        </h2>
        <HelpHint anchor="assistant-setup" topic="assistant setup">
          The key stays on this computer. Settings overrides .env when a value is saved here.
        </HelpHint>
        {status.configured ? (
          <p className="small muted">
            Assistant is configured ({status.provider}
            {status.model ? `, model ${status.model}` : ""}).
          </p>
        ) : (
          <ul className="small muted">
            {status.problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        )}
        <AssistantSettingsForm
          provider={view.provider}
          keySaved={view.keySaved}
          model={view.model}
          baseUrl={view.baseUrl}
          secretsPath={view.secretsPath}
          keySource={view.keySource}
        />
      </section>

      <section className="panel stack" aria-labelledby="settings-library">
        <h2 id="settings-library" style={{ marginTop: 0 }}>
          {SETTINGS.libraryHeading}
        </h2>
        <LibrarySettingsForm
          libraryDir={view.libraryDir}
          fromEnv={view.libraryFromEnv}
          settingsPath={view.librarySettingsPath}
          databasePath={view.databasePath}
          lockStatus={view.lockStatus}
          lockDetail={view.lockDetail}
        />
      </section>

      <section className="panel stack" aria-labelledby="settings-mirror">
        <h2 id="settings-mirror" style={{ marginTop: 0 }}>
          {SETTINGS.mirrorHeading}
        </h2>
        <MirrorSettingsForm
          mirrorDir={view.mirrorDir}
          fromEnv={view.mirrorFromEnv}
          settingsPath={view.mirrorSettingsPath}
        />
      </section>

      <section className="panel stack" aria-labelledby="settings-schedule">
        <h2 id="settings-schedule" style={{ marginTop: 0 }}>
          {SETTINGS.scheduleHeading}
        </h2>
        <p className="small muted">{SETTINGS.scheduleLead}</p>
        <RollingBackupPanel
          scheduleEnabled={view.scheduleEnabled}
          retentionCount={view.retentionCount}
          lastScheduledBackupAt={view.lastScheduledBackupAt}
          mirrorConfigured={Boolean(view.mirrorDir)}
          fromEnv={view.mirrorFromEnv}
        />
      </section>
    </>
  );
}
