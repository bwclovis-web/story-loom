import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AppShell } from "@/components/shell/AppShell";
import {
  LAYOUT_COOKIE,
  NAV_COOKIE,
  parseLayoutPreference,
  parseNavPreference,
  PROJECT_COOKIE,
} from "@/components/shell/preferences";
import { getDb } from "@/server/db";
import { listProjectSummaries } from "@/server/services/projectService";
import { listRecordNav } from "@/server/services/recordService";
import { parseTextAppearance, TEXT_COOKIE, textAppearanceVars } from "@/ui/textAppearance";
import { APP_NAME } from "@/ui/labels";
import {
  ATMOSPHERE_COOKIE,
  DENSITY_COOKIE,
  FAMILY_COOKIE,
  parseAppearancePreferences,
} from "@/ui/appearancePreferences";
import { parseTheme, THEME_COOKIE } from "@/ui/theme";
import "./globals.css";
import "./appearance.css";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Local project store for manuscript and reference records",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const db = getDb();
  const [projects, records] = await Promise.all([listProjectSummaries(db), listRecordNav(db)]);
  const lastProject = cookieStore.get(PROJECT_COOKIE)?.value;
  const theme = parseTheme(cookieStore.get(THEME_COOKIE)?.value);
  const appearance = parseAppearancePreferences({
    family: cookieStore.get(FAMILY_COOKIE)?.value,
    density: cookieStore.get(DENSITY_COOKIE)?.value,
    atmosphere: cookieStore.get(ATMOSPHERE_COOKIE)?.value,
  });

  return (
    <html
      lang="en"
      data-theme={theme}
      data-family={appearance.family}
      data-density={appearance.density}
      data-atmosphere={appearance.atmosphere}
      style={textAppearanceVars(parseTextAppearance(cookieStore.get(TEXT_COOKIE)?.value)) as React.CSSProperties}
    >
      <body>
        <AppShell
          projects={projects}
          recordTypes={records.map((r) => [r.id, r.type])}
          initialNav={parseNavPreference(cookieStore.get(NAV_COOKIE)?.value)}
          initialProjectId={projects.some((p) => p.id === lastProject) ? lastProject! : null}
          initialLayout={parseLayoutPreference(cookieStore.get(LAYOUT_COOKIE)?.value)}
          initialTheme={theme}
          initialAppearance={appearance}
        >
          {children}
        </AppShell>
      </body>
    </html>
  );
}
