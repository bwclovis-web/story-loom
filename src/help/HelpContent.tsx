import Link from "next/link";
import { CopyButton } from "@/components/CopyButton";
import { contentClassOf, RECORD_TYPE_LABELS, RECORD_TYPES } from "@/domain/recordTypes";
import { AUTHORITY_STATUSES } from "@/domain/statuses";
import { formatBytes, MAX_IMAGE_BYTES, MAX_IMAGES_PER_RECORD } from "@/images/imageFormat";
import {
  ANALYZE,
  ASSISTANT,
  BACKUP,
  BOOK_ORDER,
  CHAPTER_IMPORT,
  COMPILE_PROFILE,
  CONNECTIONS,
  CONTINUE_WRITING,
  DICTIONARY,
  GLOSSARY,
  DOCX_REVIEW,
  DRAFT,
  EXPORT,
  INFOBOX,
  KIND_TEMPLATE,
  REFERENCE_META,
  SERIES,
  SERIES_ORDER,
  SERIES_LIFECYCLE,
  SERIES_BOOK_CREATE,
  SERIES_TRASH,
  SERIES_DETACH,
  SERIES_MAPPING,
  SETTINGS,
  CONTINUITY,
  FILE,
  HISTORY,
  HOME,
  IMAGES,
  MANUSCRIPT_REPLACE,
  MANUSCRIPT_SEARCH,
  MARKDOWN_IMPORT,
  MENTIONED_BY,
  NAV,
  ONBOARDING,
  PACKAGE_IMPORT,
  PDF,
  PROJECT_SEARCH,
  PROMPT_PRESETS,
  PROOFREAD,
  READ_BOOK,
  RECORD,
  CHARACTER_ANALYSIS,
  CHARACTER_DEVELOPMENT,
  CHARACTER_DOSSIER_UPGRADE,
  CHARACTER_MIGRATION_HOLD,
  RECORD_RENAME,
  RELATIONSHIP,
  REFERENCE_FORM,
  REVIEW,
  SHELL,
  SELECTION_ASSIST,
  SPELLING,
  SMART_COLLECTIONS,
  SENSORY_ANALYSIS,
  MANUSCRIPT_REVIEW,
  STYLE_CHECK,
  EDITORIAL,
  TEXT_APPEARANCE,
  TAXONOMY_FIELDS,
  TAXONOMY_ORGANIZE,
  THEME,
  APPEARANCE,
  TRASH,
  UPGRADE,
  WEAVE,
  REFERENCE_LINKS,
  REFERENCE_PICKER,
  REFERENCE_COPY,
  OWNERSHIP_TRANSFER,
  WORLD,
  WORLD_KIND,
  WORLD_PROFILE,
  WORLD_PROFILE_UPGRADE,
  WRITE,
  WRITING,
  WRITING_GOALS,
  MANUSCRIPT_ANNOTATIONS,
  MANUSCRIPT_STRUCTURE,
  SCENE_META,
  XREF,
  XREF_CHECK,
} from "@/ui/labels";
import { WORLD_CATEGORY_LABELS, WORLD_TYPES } from "@/ui/world";
import { SPELL_CHECKERS, SPELLING_LANGUAGES } from "@/writing/spelling";
import { APP_URL, HELP_SECTIONS, helpHref, STATUS_DESCRIPTIONS, type HelpAnchor, type HelpScript } from "./outline";

/*
 * Text of the "How to use" page. Describe only what the app does today and
 * quote interface labels through src/ui/labels.ts. PROJECT_RULES.md requires
 * updating this file whenever a documented workflow or label changes.
 */

export const CHATGPT_INSTRUCTION =
  "Use this Story Loom context export as the current source. Keep proposed ideas separate from approved decisions. " +
  "When I ask you to prepare updates, follow the included package format and use the supplied record IDs and " +
  "saved-version numbers. Do not change manuscript prose unless I explicitly request it.";

const REFERENCE_TYPES = RECORD_TYPES.filter((t) => contentClassOf(t) === "reference");

function titleOf(id: HelpAnchor): string {
  for (const s of HELP_SECTIONS) {
    if (s.id === id) return s.title;
    const child = "children" in s ? s.children.find((c) => c.id === id) : undefined;
    if (child) return child.title;
  }
  return id;
}

/** An interface label, shown the way the author sees it on screen. */
function L({ children }: { children: React.ReactNode }) {
  return <strong>{children}</strong>;
}

function Cmd({ script, args }: { script: HelpScript; args?: string }) {
  return <code>{`pnpm ${script}${args ? ` ${args}` : ""}`}</code>;
}

function See({ anchor }: { anchor: HelpAnchor }) {
  return <Link href={helpHref(anchor)}>{titleOf(anchor)}</Link>;
}

function Section({ id, children }: { id: HelpAnchor; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="panel">
      <h2 id={`${id}-heading`}>{titleOf(id)}</h2>
      {children}
      <p className="help-back">
        <a href="#contents">Back to contents</a>
      </p>
    </section>
  );
}

function Sub({ id, children }: { id: HelpAnchor; children: React.ReactNode }) {
  return (
    <>
      <h3 id={id}>{titleOf(id)}</h3>
      {children}
    </>
  );
}

export function HelpContent() {
  return (
    <div className="help-body">
      <Section id="quick-start">
        <ol>
          <li>Open a terminal in the Story Loom folder.</li>
          <li>
            Run <Cmd script="dev" />. Leave this terminal open while you work.
          </li>
          <li>
            Open <a href={APP_URL}>{APP_URL}</a> in your browser.
          </li>
          <li>
            Choose <L>{HOME.newWorkspaceHeading}</L>, type a name, and choose <L>{HOME.createWorkspace}</L>.
          </li>
          <li>
            In that workspace, choose <L>{HOME.newProject}</L>, pick a <L>{HOME.startLegend}</L>, type a title, and
            create the project. World-first opens World. Planning-first opens Weave. Manuscript-first opens Write.
          </li>
          <li>
            Choose <L>{NAV.importMarkdown}</L> to bring in your notes, or use <L>{RECORD.newRecordHeading}</L> to write
            one yourself.
          </li>
          <li>
            Before big changes, open <L>{SHELL.settings}</L> at the bottom of the left navigation, choose{" "}
            <L>{SHELL.backups}</L>, and download a backup.
          </li>
        </ol>
        <p>
          To stop the app, press <kbd>Ctrl</kbd>+<kbd>C</kbd> in the terminal. Your work is already saved.
        </p>
        <p>
          After a project opens, an on-demand guided checklist offers one real task at a time (continue writing, keep a
          reference handy, board, map, plot beat, assistant). See <See anchor="optional-features" />. You can skip it;
          nothing is required.
        </p>

        <Sub id="whats-new">
          <p>
            Recent Story Loom additions are optional: nothing turns on until you use it, and older backups still restore.
            Jump to the topic you care about:
          </p>
          <h4>Manuscript and tools</h4>
          <ul>
            <li>
              <See anchor="saved-versions" />: save an earlier version again as a new revision (restore).
            </li>
            <li>
              <See anchor="manuscript-replace" /> and <See anchor="record-rename" />: reviewed replace and character
              rename across the manuscript.
            </li>
            <li>
              <See anchor="panels-focus" />, <See anchor="draft-comparison" />, and <See anchor="local-recovery" />: layout,
              side-by-side drafts, and an unsaved copy kept in this browser. Unlocked chapters and scenes also autosave
              while you pause (<See anchor="protection" />).
            </li>
            <li>
              <See anchor="manuscript-style-check" />, <See anchor="manuscript-sensory" />, <See anchor="manuscript-review" />,{" "}
              <See anchor="writing-goals" />,{" "}
              <See anchor="manuscript-annotations" />, and <See anchor="manuscript-outliner" />: style insights, sensory
              counts, goals, synopsis, corkboard, and the Outliner table.
            </li>
            <li>
              <See anchor="live-markdown" /> and <See anchor="named-snapshots" />: live Markdown, Scrivenings, named
              snapshots, and read aloud.
            </li>
            <li>
              <See anchor="pdf-export" />: shared compile settings; export PDF, DOCX, EPUB, or a beta reader DOCX.
            </li>
            <li>
              <See anchor="selection-assist" />: optional AI assist on a selection (suggestion only).
            </li>
            <li>
              <See anchor="settings" />: paste your own OpenAI API key; optional library folder and desktop shell (
              <Cmd script="desktop:dev" />).
            </li>
            <li>
              <See anchor="dictionary" />: multi-word phrase entries; <See anchor="project-search" />: search the whole
              project; <See anchor="mentioned-by" />: backlinks on reference pages.
            </li>
          </ul>
          <h4>World and codex</h4>
          <ul>
            <li>
              <See anchor="world-kinds" /> and <See anchor="world-series" />: optional kinds, custom field lists, and series
              references you can read in a sibling book.
            </li>
            <li>
              <See anchor="world-continuity" />: open questions and items that need a recheck, in one list.
            </li>
            <li>
              <See anchor="weave-templates" />: premade beat sheets, and a scene created from a beat.
            </li>
            <li>
              <See anchor="record-relations" /> and <See anchor="relationship-views" />: explicit relationships and graph
              or tree views.
            </li>
            <li>
              <See anchor="world-calendar" /> and <See anchor="story-events" />: in-world calendar and optional structured
              event dates.
            </li>
            <li>
              Reference <See anchor="reference-page" />: <L>{INFOBOX.heading}</L> summary at the top when reading.
            </li>
            <li>
              <See anchor="world-maps" />: author map layers, labelled scale bar, geography from <em>part_of</em>.
            </li>
            <li>
              <See anchor="world-names" />: suggest names from language patterns (dictionary or dossier only when you ask).
            </li>
          </ul>
          <h4>Backups</h4>
          <ul>
            <li>
              <See anchor="backup-mirror" />: optionally copy each full backup to a folder (for example Dropbox).
            </li>
          </ul>
        </Sub>
      </Section>

      <Section id="getting-started">
        <p>
          Story Loom keeps your novel&apos;s working material in one place: manuscript chapters, outlines, character
          dossiers, worldbuilding, canon decisions, continuity notes, and reference notes. Each item is called a{" "}
          <em>record</em>. Every time you save a record, the earlier saved versions are kept.
        </p>
        <Sub id="starting-workflows">
          <p>
            On the library home, <L>{HOME.newProject}</L> asks for a <L>{HOME.startLegend}</L> and a title. The three
            starts appear as selectable cards with a short description of each opening choice. These starts are opening
            choices, not permanent project types. After any start, Write, Weave, World, and Assistant stay available. A
            book designation is optional and stays on Upgrade this project. When a workspace has a confirmed live series
            and the Series schema is ready, that series group also shows <L>{SERIES_BOOK_CREATE.action}</L>.
          </p>
          <ul>
            <li>
              <L>{HOME.startWorld}</L> asks for a <L>{HOME.projectTitle}</L> and opens World. It creates the project
              only. It does not add a manuscript, draft, chapter, scene, starter place, or starter character.
            </li>
            <li>
              <L>{HOME.startPlan}</L> asks for a <L>{HOME.projectTitle}</L> and opens Weave. It creates the project
              only. You can add a Weave grid from the existing Weave library.
            </li>
            <li>
              <L>{HOME.startManuscript}</L> asks for a <L>{HOME.projectTitlePlaceholder}</L>, keeps the current
              templates, and opens Write.
            </li>
          </ul>
          <p>
            You can add a manuscript later from Write with <L>{CONTINUE_WRITING.createChapter}</L>, or from{" "}
            <See anchor="import-chapters" />. Later manuscript work keeps existing reference, profile, timeline, Weave,
            and series identifiers.
          </p>
        </Sub>
        <Sub id="project-templates">
          <p>
            <L>{HOME.startManuscript}</L> asks for a title and a <L>{HOME.templateLegend}</L>: novel, series, fantasy,
            science fiction, mystery, romance, or screenplay-style. Templates add invented starter records into that new
            manuscript only (a first chapter, and for some genres a Weave beat sheet or draft World place and character).
            They never rewrite other projects. After create, Story Loom opens Write so you can keep going. World-first
            and planning-first starts skip these templates.
          </p>
        </Sub>
        <Sub id="guided-tasks">
          <p>
            <L>{ONBOARDING.gettingStarted}</L> and <L>{ONBOARDING.heading}</L> walk through Write, chapter import, pinning
            references, Weave, World, maps, boards, Story Health, the assistant, and compile/backup. Tasks are cookie-only
            in this browser; Skip for now pauses, and Don&apos;t show again dismisses until the tour version changes.
            Empty Write and Story Health screens also point to the next useful action instead of only saying nothing is
            there.
          </p>
        </Sub>
        <Sub id="sample-manuscript">
          <p>
            {HOME.exampleLead} It appears under <L>{HOME.examples}</L> on the library home when present. Your own
            workspaces stay separate.
          </p>
        </Sub>
        <h3>Where your work is stored</h3>
        <p>
          Everything is stored in one database file on this computer. By default it is <code>prisma/dev.db</code>{" "}
          inside the Story Loom folder. The <code>.env</code> file says which file is used. To see the exact path,
          run <Cmd script="db:info" />. It only reads; it changes nothing.
        </p>
        <p>
          There is no cloud sync and no account. The app only answers on this computer (<code>127.0.0.1</code>), so
          other devices cannot open it. ChatGPT cannot see or change anything in the app.
        </p>
        <h3>Opening the app</h3>
        <p>The app must be running before the page will load.</p>
        <ol>
          <li>Open a terminal in the Story Loom folder.</li>
          <li>
            Run <Cmd script="dev" /> (<code>npm run dev</code> also works).
          </li>
          <li>Wait until the terminal says it is ready.</li>
          <li>
            Open <a href={APP_URL}>{APP_URL}</a>.
          </li>
        </ol>
        <p>
          If port 2112 is already taken, the terminal says so and the app does not start on another port. Stop whatever
          is using 2112, then run the command again.
        </p>
        <p>
          If the terminal says another dev server is already running, the app is already open from an earlier start.
          Open the address it shows, or press Ctrl+C in that server&apos;s terminal and start again.
        </p>
        <p>Use the same steps every time you come back.</p>
        <details>
          <summary>First-time setup on a new computer</summary>
          <p>You need Node 24 or later and pnpm 10 or later.</p>
          <ol>
            <li>
              Copy <code>.env.example</code> to a new file named <code>.env</code>.
            </li>
            <li>
              Run <code>pnpm install</code>.
            </li>
            <li>
              Run <Cmd script="db:setup" />. It backs up any existing database first, prepares the database, and adds a
              demo project called &ldquo;The Salt Archive&rdquo; if it is missing. It never deletes your work, so it is
              safe to run again.
            </li>
            <li>
              Run <Cmd script="dev" />.
            </li>
          </ol>
        </details>
      </Section>

      <Section id="optional-features">
        <p>
          When a project is open, Story Loom can show an on-demand checklist titled <L>{ONBOARDING.heading}</L>. It walks
          one task at a time: <L>{ONBOARDING.taskWrite}</L>, <L>{ONBOARDING.taskCodex}</L>, <L>{ONBOARDING.taskBeats}</L>,{" "}
          <L>{ONBOARDING.taskWorld}</L>, <L>{ONBOARDING.taskTimeline}</L>, <L>{ONBOARDING.taskSeries}</L>, and{" "}
          <L>{ONBOARDING.taskPublish}</L>.{" "}
          <L>{ONBOARDING.skip}</L> pauses and keeps your place so <L>{ONBOARDING.resume}</L> can restore it.{" "}
          <L>{ONBOARDING.dismiss}</L> hides the guide permanently until you choose <L>{ONBOARDING.showAgain}</L>. Nothing
          is written to your records; progress is stored in this browser only.
        </p>
        <p>
          Older projects open and edit as before until you use these features. Change packages, backups and history keep
          working the same way.
        </p>

        <Sub id="optional-upgrade">
          <p>
            <L>{NAV.upgradeProject}</L> under <L>{SHELL.projectTools}</L> is optional Book and Draft metadata, plus World
            scopes. A stored series name is a leftover label and does not join or leave a Series. Preview first, then
            apply; text, revisions, images and links stay unchanged. Full steps: <See anchor="upgrade-project" />.
          </p>
        </Sub>

        <Sub id="optional-pins">
          <p>
            On <L>{SHELL.write}</L>, the <L>{WRITE.references}</L> tab&apos;s <L>{WRITE.pinnedReferences}</L> list keeps
            dossiers and world notes handy beside the draft. Pins are not scene links and do not by themselves authorize
            sending text to the assistant. Details: <See anchor="scene-context" />.
          </p>
        </Sub>

        <Sub id="optional-boards">
          <p>
            <L>{WORLD.boards}</L> under <L>{SHELL.world}</L> place references, images and freeform notes on a board.
            Selecting a card opens its source in the rail. Ask about a board previews linked records before the
            assistant. Details: <See anchor="world-boards" />.
          </p>
        </Sub>

        <Sub id="optional-maps">
          <p>
            <L>{WORLD.maps}</L> lists an atlas of cards (or a list view) and creates maps from a dialog. Use an uploaded
            image or an existing reference image as a backdrop. Optional map type is author-chosen only. Markers can be
            points, routes, areas, or labels; they can link a reference, another map, or both. Author-defined{" "}
            <L>{WORLD.mapLayers}</L>, an optional <L>{WORLD.mapScale}</L> bar, and a{" "}
            <L>{WORLD.mapGeography}</L> list from place relationships are optional.{" "}
            <L>{WORLD.mapModeBrowse}</L> pans; <L>{WORLD.mapModeEdit}</L> places and edits markers. Details:{" "}
            <See anchor="world-maps" />.
          </p>
        </Sub>

        <Sub id="optional-calendar">
          <p>
            <L>{WORLD.worldCalendar}</L> on <L>{SHELL.world}</L> defines months, day counts, and eras once per project.
            After a calendar is saved, <L>{WORLD.worldCalendarYearView}</L> and <L>{WORLD.worldCalendarMonthView}</L> show
            that definition and list story events whose complete structured dates fall on the visible day or slot. On{" "}
            <L>{WORLD.storyTimeline}</L> you can still use free-text times; structured dates are
            optional and never override explicit earlier/later links by themselves. Details:{" "}
            <See anchor="world-calendar" /> and <See anchor="story-events" />.
          </p>
        </Sub>

        <Sub id="optional-relationships">
          <p>
            Place and record relationships are explicit rows you add on reference pages—not inferred from mentions or pin
            positions. <L>{WORLD.relationships}</L> on <L>{SHELL.world}</L> graphs them and offers family, organization,
            and geography trees plus a list view. Details: <See anchor="record-relations" />,{" "}
            <See anchor="place-relations" />, and <See anchor="relationship-views" />.
          </p>
        </Sub>

        <Sub id="optional-names">
          <p>
            On a worldbuilding record with kind <em>language</em>, optional syllable and pattern fields feed{" "}
            <L>{WORLD.nameGenerator}</L> on <L>{SHELL.world}</L>. The tool only suggests names; you choose{" "}
            <L>{WORLD.nameGeneratorAddDictionary}</L> or <L>{WORLD.nameGeneratorCreateDossier}</L> for each one. Details:{" "}
            <See anchor="world-names" /> and <See anchor="world-kinds" />.
          </p>
        </Sub>

        <Sub id="optional-rewrites">
          <p>
            <L>{DRAFT.startRewrite}</L> keeps a Zero draft and adds an Author manuscript beside it. Set{" "}
            <L>{DRAFT.setDefaultReading}</L> and <L>{DRAFT.setDefaultExport}</L> explicitly so Read and PDF export use the
            draft you intend. Details: <See anchor="author-rewrite" /> and <See anchor="pdf-export" />.
          </p>
        </Sub>
      </Section>

      <Section id="navigation">
        <p>
          The dark column on the left is the main navigation. <L>{SHELL.write}</L>, <L>{SHELL.plan}</L>,{" "}
          <L>{SHELL.world}</L> and <L>{SHELL.assistant}</L> stay in the rail.           <L>{SHELL.help}</L>, the theme button, <L>{SHELL.settings}</L>, and <L>{SHELL.collapse}</L> are at the bottom.{" "}
          <L>{SHELL.settings}</L> holds the project switcher, <L>{SHELL.backups}</L>, <L>{SHELL.connections}</L> and{" "}
          <L>{SHELL.trash}</L>.
          URLs are unchanged.
        </p>
        <ul>
          <li>
            <L>{SHELL.write}</L>: the project&apos;s manuscript chapters, scenes and scene notes. See{" "}
            <See anchor="write" />.
          </li>
          <li>
            <L>{SHELL.plan}</L>: story grids. Chapter outlines and story architecture are under{" "}
            <L>{WEAVE.planningReferences}</L> on that page. The address is still <code>/plan</code>.
          </li>
          <li>
            <L>{SHELL.world}</L>: character dossiers, worldbuilding, canon decisions, continuity notes and reference
            notes.
          </li>
          <li>
            <L>{SHELL.assistant}</L>: the optional assistant. See <See anchor="assistant" />.
          </li>
          <li>
            <L>{SHELL.settings}</L> → <L>{SHELL.backups}</L>: the <L>{BACKUP.heading}</L> page.
          </li>
          <li>
            <L>{SHELL.settings}</L> → <L>{SHELL.connections}</L>: the <L>{CONNECTIONS.heading}</L> page. See{" "}
            <See anchor="chatgpt-direct" />.
          </li>
          <li>
            <L>{SHELL.settings}</L> → <L>{SHELL.trash}</L>: what you have moved to the Trash. See <See anchor="trash" />.
          </li>
          <li>
            <L>{NAV.projectSearch}</L> in project tools (or settings): search saved text across World, the manuscript,
            maps, events, and more. See <See anchor="project-search" />.
          </li>
          <li>
            <L>{SHELL.help}</L> at the bottom of the left column: this page.
          </li>
        </ul>
        <p>
          <L>{SHELL.write}</L>, <L>{SHELL.plan}</L>, <L>{SHELL.world}</L> and <L>{SHELL.assistant}</L> open pages of one
          project: the project you are in, or the last one you opened. Before you have opened a project they are greyed
          out. <L>{NAV.brand}</L> at the top goes to the home page with all workspaces.
        </p>
        <h3>Switch project</h3>
        <ol>
          <li>
            Open <L>{SHELL.settings}</L> at the bottom of the left column and choose a project. The list shows each
            project&apos;s title, its workspace, its number of manuscript chapters, and the saved word count of its
            manuscript chapters and scenes.
          </li>
          <li>
            Choose a project from the list. Each entry also shows how many records the project has.{" "}
            <L>{SHELL.allWorkspaces}</L> opens the home page.
          </li>
        </ol>
        <p>The counts use saved text. Changes you have not saved yet are not included.</p>
        <h3>Project pages</h3>
        <p>Inside a project, a second column lists:</p>
        <ul>
          <li>
            <L>{NAV.records}</L>, with the number of records.
          </li>
          <li>
            On a chapter outline or story architecture record, the records of that part by type. Choose a type heading,
            such as <L>{RECORD_TYPE_LABELS.chapter_outline}</L>, to show or hide its list, then choose a title to open
            it. The <L>{SHELL.plan}</L> landing does not show that second column.{" "}
            <L>{WEAVE.planningReferences}</L> on the page lists the same records, and <L>{SHELL.projectTools}</L> stays
            on the page. Grid editors, templates, and analysis keep the project column. On{" "}
            <L>{SHELL.world}</L> and its records, <L>{WORLD.worldSections}</L> (see <See anchor="world-nav" />
            ). On <L>{SHELL.write}</L> and its records, the chapters and scenes (see <See anchor="manuscript-panel" />
            ).
          </li>
          <li>
            <L>{SHELL.projectTools}</L>, grouped as <L>{SHELL.toolsBringIn}</L> (
            <L>{NAV.importPackage}</L>, <L>{NAV.importMarkdown}</L>, <L>{NAV.importChapters}</L>),{" "}
            <L>{SHELL.toolsReadExport}</L> (<L>{NAV.readBook}</L>, <L>{NAV.exportContext}</L>, <L>{NAV.exportPdf}</L>), and{" "}
            <L>{SHELL.toolsMaintain}</L> (<L>{NAV.history}</L>, <L>{NAV.dictionary}</L>, <L>{NAV.crossRefCheck}</L>,{" "}
            <L>{NAV.upgradeProject}</L>; see <See anchor="cross-reference-check" />
            ). A number beside <L>{NAV.history}</L> is how many open review items the project has.
          </li>
        </ul>
        <h3>Smaller windows</h3>
        <p>
          Choose <L>{SHELL.collapse}</L> at the bottom of the left column to show icons only. Point at an icon, or move
          to it with <kbd>Tab</kbd>, to see its name. Choose <L>{SHELL.expand}</L> to bring the names back. On
          medium-width windows the column shows icons only until you expand it.
        </p>
        <h3>Light and dark theme</h3>
        <p>
          The theme button at the bottom of the left column, above <L>{SHELL.settings}</L>, shows the current theme. Each
          time you choose it, it moves to the next one: <L>{THEME.names.light}</L>, <L>{THEME.names.dark}</L>, then{" "}
          <L>{THEME.names.system}</L>, which follows your computer&apos;s light or dark setting. The theme changes the
          colours of every page. It does not change your text, the saved records, printed pages or PDF exports, which
          always use light colours. Family, density, and atmosphere are chosen on <L>{SETTINGS.heading}</L>. See{" "}
          <See anchor="settings-appearance" />.
        </p>
        <p>
          On a narrow window, such as a phone-sized one, both columns are hidden. Choose the menu button (three lines,
          top left) for the main navigation, and <L>{SHELL.openProjectMenu}</L> above the page for the project&apos;s
          pages. On World, that button is labeled <L>{WORLD.worldSections}</L> and names the surface you are on.
          Choose a page, press <kbd>Esc</kbd>, or choose the close button to close them again. Focus returns to the
          button that opened the menu.
        </p>
        <p>
          This browser remembers whether the navigation is collapsed, the theme, the appearance family, density,
          atmosphere, and which project you opened last. It keeps them as small cookies. No record text is stored in
          them.
        </p>
      </Section>

      <Section id="settings">
        <p>
          Open <L>{SETTINGS.heading}</L> from the gear menu in the left column. It holds appearance, your own OpenAI API
          key, an optional library folder for the desktop app, and the optional backup mirror folder.{" "}
          <L>{SHELL.connections}</L> stays focused on the ChatGPT adapter grant; put credentials on Settings.
        </p>
        <Sub id="settings-appearance">
          <p>
            <L>{APPEARANCE.heading}</L> chooses <L>{APPEARANCE.family}</L>, <L>{APPEARANCE.appearance}</L>,{" "}
            <L>{APPEARANCE.density}</L>, and <L>{APPEARANCE.atmosphere}</L>. The available families are{" "}
            <L>{APPEARANCE.authorsStudy}</L> and <L>{APPEARANCE.literaryAtelier}</L>. <L>{APPEARANCE.currentFamily}</L>{" "}
            keeps the colours already used by this application. Density changes spacing. Atmosphere changes surface
            ornament only. Manuscript text stays undecorated. Changes apply at once. <L>{APPEARANCE.reset}</L> returns
            to <L>{APPEARANCE.currentFamily}</L>, <L>{THEME.names.light}</L>, <L>{APPEARANCE.currentDensity}</L>, and{" "}
            <L>{APPEARANCE.currentAtmosphere}</L>. These choices stay in this browser. They do not change saved records.
          </p>
        </Sub>
        <Sub id="settings-ai">
          <p>
            <L>{SETTINGS.aiHeading}</L>: paste a key (optional for a local loopback URL), a model ID, and optional{" "}
            <L>{SETTINGS.aiBaseUrlLabel}</L>, then choose <L>{SETTINGS.aiSave}</L>. The form never shows a saved key
            again—only that a key is saved. <L>{SETTINGS.aiClearKey}</L> removes the Settings copy (any{" "}
            <code>.env</code> key still applies after that). <L>{SETTINGS.aiTest}</L> sends one small request to the
            configured endpoint. Details: <See anchor="assistant-setup" />.
          </p>
        </Sub>
        <Sub id="settings-library">
          <p>
            <L>{SETTINGS.libraryHeading}</L> is optional. When set, the database is <code>storyloom.db</code> inside that
            folder. Restart after changing it so every process opens the same file. A lock file (
            <code>storyloom.lock.json</code>) warns if another session may already have the library open—do not run two
            copies against the same database. The backup mirror on Settings matches{" "}
            <See anchor="backup-mirror" />.
          </p>
          <p>
            Desktop developers can run <Cmd script="desktop:dev" /> after <code>pnpm build</code> to open an Electron
            window around the local server. First launch asks for a library folder.
          </p>
        </Sub>
      </Section>

      <Section id="workspaces">
        <p>
          A <em>workspace</em> holds one or more projects. A <em>project</em> is one book (the home page calls it a manuscript).
          Every record belongs to one project. The home page is <L>{HOME.heading}</L>. The featured manuscript is the
          project you opened last in this browser, or otherwise the first of your own projects. It shows the series name
          when you have set one, otherwise the workspace name, then the chapter count and the saved word count of the
          manuscript chapters and scenes. <L>{HOME.openManuscript}</L> opens <L>{SHELL.write}</L>. It does not resume a
          saved place in the book.
        </p>
        <h3>Cover image</h3>
        <p>
          Each manuscript starts with a drawn cover. The drawing is chosen from the manuscript itself, so renaming it
          does not change the picture. The words on a drawn cover follow the series name, or the workspace name when no
          series is set, and the manuscript title.
        </p>
        <ol>
          <li>
            On the home page, choose the actions button (three dots) on that manuscript, then <L>{HOME.changeCover}</L>.
          </li>
          <li>
            Use <L>{FILE.chooseFile}</L> to pick a PNG, JPEG, GIF or WebP file, up to 10 MB. The best size is 440 ×
            620 pixels (220:310). A different shape is cropped from the center. Then <L>{HOME.saveCover}</L>. The same
            picture is used for the large cover and the small one. The title stays beside the picture.
          </li>
          <li>
            Choose <L>{HOME.useDrawnCover}</L> in that same dialog to remove the picture and return to the drawing.
          </li>
        </ol>
        <p>
          Moving the manuscript to the Trash hides its cover with it. Restoring the manuscript brings the picture back.
          Deleting the manuscript permanently removes the picture. A cover is not part of the manuscript text, and
          changing it does not create a revision.
        </p>
        <h3>Create a workspace</h3>
        <ol>
          <li>
            Choose <L>{NAV.brand}</L> at the top of the left navigation to go to the home page.
          </li>
          <li>
            Choose <L>{HOME.newWorkspaceHeading}</L> and type a name.
          </li>
          <li>
            Choose <L>{HOME.createWorkspace}</L>. The workspace appears under <L>{HOME.yourWorkspaces}</L>.
          </li>
        </ol>
        <h3>Create a project</h3>
        <ol>
          <li>
            In the workspace, choose <L>{HOME.newProject}</L>.
          </li>
          <li>
            Choose a <L>{HOME.startLegend}</L>, type a title, and create the project. See{" "}
            <See anchor="starting-workflows" />.
          </li>
        </ol>
        <h3>Open a project</h3>
        <p>
          On the home page, choose <L>{HOME.open}</L> beside the manuscript, or <L>{HOME.openManuscript}</L> on the
          featured one. <L>{SHELL.write}</L>, <L>{SHELL.plan}</L>, <L>{SHELL.world}</L>, and <L>{SHELL.assistant}</L> in
          the left navigation open that featured manuscript as soon as it exists. You can also choose a manuscript from{" "}
          <L>{SHELL.settings}</L> at the bottom of the left navigation. The project&apos;s pages are listed in the second
          column. See <See anchor="navigation" />.
        </p>
        <p>
          The invented demo workspace, when it is present, is grouped under <L>{HOME.examples}</L>. Each of those
          manuscripts shows <L>{HOME.exampleManuscript}</L> under the title. Your own workspaces stay under{" "}
          <L>{HOME.yourWorkspaces}</L> and show their chapter and word counts. A title that contains words such as
          &ldquo;Demo&rdquo; or &ldquo;Archive&rdquo; does not move a workspace into <L>{HOME.examples}</L>. On this
          page, <L>{SHELL.write}</L> is marked in the left column.
        </p>
        <h3>Try things in a separate trial workspace</h3>
        <p>
          Create a workspace called, for example, &ldquo;Trial&rdquo;, and add a test project to it. Imports and updates in
          one project never change another project. This is a safe place to try an import or a change package first.
        </p>
        <p className="warning">
          Rename a workspace or manuscript from its menu on the home page. The new name is written to History for each
          live manuscript in that workspace, or for that manuscript. Record text is not changed. (A record&apos;s title can
          still be changed when you edit it and
          save.) When you no longer need a trial workspace, open its actions menu (the … button) and choose{" "}
          <L>{TRASH.moveWorkspace}</L>. See <See anchor="trash" />.
        </p>

        <Sub id="upgrade-project">
          <p>
            Under <L>{SHELL.projectTools}</L>, <L>{NAV.upgradeProject}</L> lets you optionally name the book, choose Zero
            draft or Author manuscript, put chapters into named groups, and say whether each World record applies to this
            book or the whole series. A stored series name stays visible as a leftover label. Changing the book
            designation does not create, join, or leave a Series. Projects with none of these assignments open and edit
            exactly as before. A project with no manuscript, draft, chapter, or scene can still use this page.
          </p>
          <ol>
            <li>
              Open the project and choose <L>{NAV.upgradeProject}</L>.
            </li>
            <li>
              Fill in the book designation and any other assignment you want. Leave fields blank to keep them unassigned.
              Chapters left out of every group stay ungrouped; their scenes stay with them. Use{" "}
              <L>{SERIES_LIFECYCLE.create}</L>, <L>{SERIES_LIFECYCLE.join}</L>, <L>{SERIES_LIFECYCLE.convert}</L>, or{" "}
              <L>{SERIES_MAPPING.open}</L> to change Series membership.
            </li>
            <li>
              Choose <L>{UPGRADE.preview}</L> for a read-only summary. Nothing is written yet.
            </li>
            <li>
              If the summary is right, choose <L>{UPGRADE.apply}</L>. The change is applied all at once. Chapter text,
              revisions, images and links are not changed.
            </li>
          </ol>
          <p>
            If the project changes between preview and apply (for example another edit updates assignments, or a chapter
            is removed), apply is refused and you preview again. Applying the same assignments a second time writes
            nothing.
          </p>
          <p>
            Changing a series-shared World reference to book scope is refused when another book still cites it on a map,
            board, or series-scoped relationship, because that would leave a portable backup unrestorable. Keep the
            reference shared, or resolve those dependents first with reviewed removal, copy, or remapping. Dedicated
            unshare also refuses while those sibling dependents remain. Upgrade does not silently remove, remap, or copy
            those dependents. Book designation and a leftover series name stay as they are.
          </p>
          <p>
            Upgrading does not change how change packages apply: stale revisions, protection and idempotency still
            refuse or accept packages the same way. See <See anchor="change-package-import" />.
          </p>
        </Sub>

        <Sub id="series-mapping-preview">
          <p>
            <L>{SERIES_MAPPING.open}</L> on a workspace, or the same control on <L>{NAV.upgradeProject}</L>, opens the
            series mapping page at <code>/workspaces/&lt;workspace&gt;/series-mapping</code>. It groups the series names
            already stored on that workspace&apos;s projects. The grouping is a preview of those stored names. It does
            not change the names, the book designations, or the project ids.
          </p>
          <ul>
            <li>Projects with the same leftover series name and no live membership are one proposed series.</li>
            <li>
              A project with live Series membership is listed with that confirmed Series. A blank leftover series name
              does not make a member standalone.
            </li>
            <li>A blank or whitespace-only series name with no membership stays a standalone project.</li>
            <li>An already confirmed mapping is not shown again as a new unconfirmed proposal.</li>
            <li>Names that differ by case or spaces stay separate and are listed as ambiguous. They are not merged.</li>
            <li>The same series name in another workspace is a different proposal.</li>
            <li>The book name stays the book designation. It is not turned into a series position.</li>
            <li>Projects in the Trash stay visible and are not proposed as members.</li>
          </ul>
          <p>
            When the database already has the series tables, you can confirm that preview. Confirmation creates one
            series for each exact stored name and a membership for each proposed project. It leaves series position
            unset. Standalone projects and projects in the Trash are not given a membership. Similar names stay
            separate. The stored series name and the book designation are not changed. After confirmation, the page
            shows the updated proposal counts, membership classifications, and confirmed Series. Sibling sharing follows
            confirmed membership. A stored series name with no membership does not add siblings.
          </p>
          <p>
            If the projects or their assignment revisions change after the preview, confirmation is refused and nothing
            is written. Confirming the same mapping again writes nothing. Confirmation does not rename a Series and does
            not detach a book. A database without the series tables can still show the preview. Confirmation there is
            refused, and the page does not migrate the database.
          </p>
        </Sub>

        <Sub id="series-plan-inspection">
          <p>
            On the same series overview, <strong>Series plan inspection</strong> lists the same live member books shown in
            Books in this series and each member&apos;s existing Weave grids. It does not drop a book because stored
            series names differ. Sibling listing uses confirmed membership only. Each book keeps its own grids. Links open that
            book&apos;s Weave library or a specific grid. Story Loom does not create grids from the overview and does not
            add a separate series Plan route. Series position on that list is presentation only; it is not story
            chronology.
          </p>
          <p>
            When the series has no live books, plan inspection shows that empty explanation. A member book with no grids
            shows the no-grids empty state instead. Open Weave on that book when you want to plan. Planning beat counts
            follow the same confirmed-membership sibling listing used in book Weave. A missing Series schema returns no
            siblings. An incomplete Series schema fails safely and does not invent membership. Counts do not claim
            chronology or promote canon.
          </p>
        </Sub>

        <Sub id="series-order">
          <p>
            After membership is confirmed, open <code>/workspaces/…/series/…</code> for that series to set series
            order. Series position is independent of book designation, publication order, chapter order, and story
            chronology. Ordering does not change membership. Book designation stays on Upgrade this project.
          </p>
          <p>
            A valid series position is a whole number beginning at 1. A book with no series position says that series
            position is not set. A stored 0 or negative value stays visible and is named as an invalid legacy series
            position until you correct that book. Opening the page, restoring a backup, or listing the books does not
            change those stored values.
          </p>
          <p>
            Place at end is available only when series position is not set. Move earlier and Move later are available
            only for a valid position, and they exchange that book with its neighbor. Correct this book's series
            position is available only for an invalid legacy value, and it assigns the next valid end position to that
            book only. If the stored position changed after the page loaded, the action is refused and nothing is
            written. Mapping confirmation is a separate action. After a book has a series position, confirming the
            same mapping again is refused.
          </p>
        </Sub>

        <Sub id="series-workspace">
          <p>
            When a workspace has a confirmed series, the library lists that series by name. The series name opens
            <code>/workspaces/…/series/…</code>. Live member books appear under the series. Those rows show compact
            designation and series position, and they do not repeat a designation that matches the book title. Books with
            no membership stay in the workspace list. A Standalone heading appears only when that workspace also has a
            confirmed series. A stored series name with no membership does not create a series group. When the Series
            schema is ready, each live series group also shows <L>{SERIES_BOOK_CREATE.action}</L>, which opens the same
            create path as the overview control.
          </p>
          <p>
            A live series with no live books still appears in the library and opens the overview. The overview shows
            that the series has no live books. Opening it does not create a manuscript or a membership.
          </p>
          <p>
            The overview lists each live member with its book designation, series position, and links to that
            book&apos;s Write, Weave, World, and Assistant pages. Series plan inspection on the same page lists each
            member&apos;s existing Weave grids with links into that book&apos;s plan. Series order controls stay on the
            overview. A member
            project page shows the series name as the eyebrow and, where that page already has breadcrumbs, a series
            crumb back to the overview. Designation and series position appear after the page title. A designation that
            matches the book title is not repeated. A book with no membership shows the workspace name and has no series
            crumb. Membership is not the same thing as Whole series availability.
          </p>
        </Sub>

        <Sub id="series-lifecycle">
          <p>
            <L>{SERIES_LIFECYCLE.create}</L> on a workspace opens
            <code>/workspaces/…/series/new</code>. You name the series, preview the change, and confirm it. The new
            series can start with no books. Creating it does not create a manuscript.
          </p>
          <p>
            <L>{SERIES_LIFECYCLE.rename}</L> on the series overview changes the series name only. The series id and the
            member books stay. <L>{SERIES_LIFECYCLE.join}</L> adds one standalone book from the same workspace. The new
            membership starts with series position unset. Use Place at end later if you want a position.
            <L>{SERIES_LIFECYCLE.convert}</L> on a standalone book creates a new series and adds that book. The book id,
            drafts, references, and plans stay.
          </p>
          <p>
            Join and convert show which series-shared references would become available to another live book. Stored
            World, relation, and template scopes stay as they are. Stored series names and book designations stay as
            they are. A stored series name does not join a book. A book that already belongs to a series is refused. A
            book or series in the Trash is refused. If the preview is stale, nothing is written. Mapping confirmation
            cannot overwrite a confirmed membership.
          </p>
        </Sub>

        <Sub id="series-book-create">
          <p>
            <L>{SERIES_BOOK_CREATE.action}</L> on a live series overview, or on that series group in the library when the
            Series schema is ready, opens
            <code>/workspaces/…/series/…/books/new</code>. You choose Build a world, Plan a story, or Write a manuscript,
            enter a project title, and optionally enter a book designation. Designation is independent of series
            position. Series position stays unset. The Series template is not offered on this path. Join a standalone
            book stays a separate action.
          </p>
          <p>
            <L>{SERIES_BOOK_CREATE.preview}</L> shows the series, title, optional designation, starting workflow, and any
            series-shared references that would become available. <L>{SERIES_BOOK_CREATE.confirmApply}</L> writes one new
            project, the applicable start initialization, and one confirmed membership together. A leftover series name,
            a matching title, or a template label does not create membership. Failed creation leaves no partial project
            and no orphaned membership. A trashed series or workspace is refused.
          </p>
          <p>
            An optional designation is saved after that create, through the existing Upgrade assignment writer. If the
            book and membership were saved and the designation was not, the page says the book was created and that the
            designation was not saved. <L>{SERIES_BOOK_CREATE.openCreatedBook}</L> opens the new book.
            <L>{UPGRADE.heading}</L> can finish the designation. <L>{SERIES_BOOK_CREATE.retryDesignation}</L> on the same
            review retries the designation for that same create request and keeps the one created book.
          </p>
        </Sub>

        <Sub id="series-trash">
          <p>
            <L>{SERIES_TRASH.moveToTrash}</L> on the series overview opens a preview. The preview lists member books that
            stay and series-shared references that stop being available to other live books. Confirming sets the series
            Trash state only. Memberships, series positions, stored series names, and stored scopes stay. Member books
            stay open. A trashed series is omitted from the library and supplies no siblings.
          </p>
          <p>
            The Trash page lists trashed series. <L>{TRASH.restore}</L> opens a restore preview. Restore needs a live
            workspace and refuses an exact name already used by another series in that workspace. Restore returns the
            same series id and memberships. It does not restore member books that are themselves in the Trash.
          </p>
          <p>
            <L>{TRASH.deletePermanently}</L> is available only for a trashed series with no memberships, including
            memberships of trashed books. A full backup is written first. Member books are never deleted because a series
            is emptied. Permanent deletion of a book that still belongs to a series is refused and names that series.
            Permanent deletion of a workspace is refused while any series remains in it and names those series. This
            package does not detach a book.
          </p>
        </Sub>

        <Sub id="series-detach">
          <p>
            <L>{SERIES_DETACH.heading}</L> on the series overview opens a preview for one live member. Opening the
            preview writes nothing. The preview lists blocking dependencies, availability changes, dependencies that
            remain valid, and informational consequences. Each row names the record or definition, the home book, the
            viewing book when they differ, the stored scope, current availability, and availability after membership
            would end.
          </p>
          <p>
            Same-book manuscript links, scene locations, facts, and reading pins stay valid. A Weave citation of a
            record in the same book also stays valid. Cross-book pins, cards, map images, series-scoped relations, and
            Weave citations of another member are blocking, because detach would make a version 2 portable backup
            unrestorable while those rows remain. A citation that is already unrestorable is also blocking, including a
            leftover sibling citation after a reference was unshared. An unavailable citation is not permission to ignore
            it. Detach is refused while a blocking dependency remains. Each blocking row names the dependent, the
            affected book, the container, the dependent type, and the cited reference. Pins, cards, relationships, and
            Weave citations are not Trash items; the page says the dependent is still present, and separately says
            whether the cited reference is in the Trash. Internal identifiers stay under Technical details. A board card
            that cites both a record and an image is one Keep or Remove decision.
            Series-shared references that siblings can open today are availability changes. Those changes are shown and
            must be confirmed. They do not by themselves refuse detach. Leave-shared cannot keep sibling availability
            after membership ends. Identity-preserving ownership transfer is a separate reviewed step on{" "}
            <L>{WORLD.transferReferences}</L>. Keep ownership in the current home is the default.
          </p>
          <p>
            Under <L>{SERIES_DETACH.resolveHeading}</L>, every blocking dependent starts as <L>{SERIES_DETACH.keepChoice}</L>.
            A board card that cites both a record and an image is one decision. Choose <L>{SERIES_DETACH.removeChoice}</L> only
            for a pin, card, or series-scoped relation you want gone. A blocking Weave citation is removed on that
            book&apos;s Weave grid. This leave page does not delete Weave citations.
            Confirm <L>{SERIES_DETACH.resolveConfirmLabel}</L> and choose <L>{SERIES_DETACH.resolveConfirmApply}</L>.
            That removes only the selected dependents. The cited records, images, maps, boards, and membership stay.
            A map image cannot be removed on this page, because a map must keep its image. After a successful removal,
            the preview refreshes and the book is still in the series. <L>{SERIES_DETACH.resolveCancel}</L> returns every
            choice to Keep and writes nothing.
          </p>
          <p>
            If no blocking dependency remains, confirm <L>{SERIES_DETACH.confirmLabel}</L> and choose{" "}
            <L>{SERIES_DETACH.confirmApply}</L>. That removes only the confirmed membership. The book keeps its project
            identity, manuscript, revisions, record ownership, stored scopes, and leftover series name. Other books keep
            their stored positions. The detached book remains openable as a standalone book. A stale confirmation, a
            changed availability consequence, or a backup that would become unrestorable writes nothing. Detach does not
            copy, unshare, or relocate anything. Removal of a blocking dependent is a separate reviewed step. Dedicated
            unshare is a separate reviewed step on this page and keeps membership. Keep shared is the default. Unshare
            refuses when a remaining sibling dependent would make a version 2 backup unrestorable. Dependents stay.
          </p>
        </Sub>
      </Section>

      <Section id="importing">
        <p>
          You can bring in notes written elsewhere as Markdown files (<code>.md</code> or <code>.markdown</code>). Each
          file becomes one reference record. You can import up to 200 files at once, up to 5 MB each. Chapter files are
          imported separately, with <L>{NAV.importChapters}</L>; see <See anchor="import-chapters" />.
        </p>
        <ol>
          <li>
            Open the project and choose <L>{NAV.importMarkdown}</L>.
          </li>
          <li>
            Use the file picker to choose the files you want to import. You can check them before anything is saved.
          </li>
          <li>
            Read each file&apos;s preview. Open <L>{MARKDOWN_IMPORT.previewContent}</L> to see the start of the text.
          </li>
          <li>
            Check each title. The app suggests the file&apos;s first <code># heading</code>, or the filename. You can
            change it.
          </li>
          <li>
            For each file, choose a type, a canon status, and protection. Nothing is chosen for you, and nothing is
            guessed from the filename.
          </li>
          <li>
            To give many files the same choices, use <L>{MARKDOWN_IMPORT.setForAll}</L>, then choose{" "}
            <L>{MARKDOWN_IMPORT.applyToAll}</L>. You can still change single files afterwards.
          </li>
          <li>
            If a file is marked as a possible duplicate, choose what to do in its action menu. See{" "}
            <See anchor="duplicates" />.
          </li>
          <li>
            Optionally, type where the files came from in <L>{MARKDOWN_IMPORT.provenanceLabel}</L>. It is kept in each
            record&apos;s history.
          </li>
          <li>
            Choose <L>{MARKDOWN_IMPORT.importFiles("N")}</L>.
          </li>
        </ol>
        <p>
          The button stays unavailable until every file has all its choices. Until then you see:{" "}
          <em>{MARKDOWN_IMPORT.incomplete}</em>
        </p>
        <p>
          After importing, you see <em>{MARKDOWN_IMPORT.done}</em> and a table linking to each record. If anything is
          wrong, you see <em>{MARKDOWN_IMPORT.rejected}</em> with the problems listed beside each file. The files are
          saved together or not at all, so fix the problems and import again.
        </p>
        <details>
          <summary>Which types can be imported</summary>
          <ul>
            {REFERENCE_TYPES.map((t) => (
              <li key={t}>{RECORD_TYPE_LABELS[t]}</li>
            ))}
          </ul>
          <p>
            {RECORD_TYPE_LABELS.manuscript_chapter} cannot be imported. To add a chapter, use{" "}
            <L>{RECORD.newRecordHeading}</L> on the project page and paste the text.
          </p>
        </details>

        <Sub id="canon-status">
          <p>
            <em>Canon</em> is an established fact about the story. A record&apos;s canon status says how settled it is:
          </p>
          <dl>
            {AUTHORITY_STATUSES.map((s) => (
              <div key={s}>
                <dt>{s}</dt>
                <dd>{STATUS_DESCRIPTIONS[s]}</dd>
              </div>
            ))}
          </dl>
          <p>
            Only <L>approved</L> means canon. You always choose the status; the app never decides it.
          </p>
          <p>
            The status covers the whole record. If a file mixes approved facts with ideas you have not settled, mark its
            sections in the headings, such as <code>[APPROVED FRAMEWORK]</code> or <code>[WORKING PROPOSAL]</code>: the app
            shows those tags and tells the assistant and ChatGPT that they govern their sections (see{" "}
            <See anchor="section-status" />). Otherwise choose <L>proposed</L> for the whole file, or split it into two
            files before importing so each part gets its own status.
          </p>
        </Sub>

        <Sub id="duplicates">
          <p>
            A file is marked as a possible duplicate when it has the same text or title as an existing record, the same
            filename as an earlier import, a filename that differs only by version, date, status words or a number prefix
            (<em>same document, another version</em>; see <See anchor="new-versions" />), or matches another file in the
            same batch. Use the link to open the existing record in a new tab and compare.
          </p>
          <p>For each such file, choose one action:</p>
          <ul>
            <li>
              <L>{MARKDOWN_IMPORT.createNew}</L> keeps both. The file becomes a separate record.
            </li>
            <li>
              <L>{MARKDOWN_IMPORT.replacePrefix} &ldquo;title&rdquo; (rev N)</L> saves the file as a new saved version
              of that record. The earlier versions are kept.
            </li>
            <li>
              <L>{MARKDOWN_IMPORT.skip}</L> leaves this file out.
            </li>
          </ul>
          <p>Nothing is saved until you choose the import button.</p>
          <details>
            <summary>What a replacement changes, and what it keeps</summary>
            <p>A replacement changes the record&apos;s title, its text, and its canon status.</p>
            <p>It keeps:</p>
            <ul>
              <li>The record ID, so links and earlier ChatGPT references still point to it.</li>
              <li>
                The type. Choose the record&apos;s current type, or the import will be refused.
              </li>
              <li>
                The structured fields. A Markdown file only brings text, so fields such as aliases are left as they
                were. Edit them on the record page if needed.
              </li>
              <li>
                Protection. A protected record stays protected, and you must tick the box that starts{" "}
                <em>I confirm replacing</em> before importing. Choosing <L>Protected</L> protects a record that was
                not protected. Choosing <L>Not protected</L> never removes protection.
              </li>
            </ul>
            <p>If the file is identical to the record, the import is refused and suggests skipping it.</p>
          </details>
        </Sub>
      </Section>

      <Section id="editing">
        <h3>Find a record</h3>
        <p>
          The project&apos;s <L>{NAV.records}</L> page lists records grouped by type, in title order. Choose a type
          heading to show or hide that group. Each row shows the
          record ID, its canon status, <L>rev N</L> (the number of its current saved version), and{" "}
          <L>manuscript</L> or <L>protected</L> labels where they apply. Choose a title to open it.
        </p>
        <p>
          <L>{SHELL.write}</L> and <L>{SHELL.world}</L> in the left navigation show lists for their record types.{" "}
          <L>{SHELL.plan}</L> opens the grid library. Chapter outlines and story architecture are under{" "}
          <L>{WEAVE.planningReferences}</L> there, and in the second column when one of those records is open.
        </p>
        <h3>Create a record</h3>
        <ol>
          <li>
            On the <L>{NAV.records}</L> page, or on <L>{SHELL.write}</L> or <L>{SHELL.world}</L>, go to{" "}
            <L>{RECORD.newRecordHeading}</L>. On <L>{SHELL.plan}</L>, <L>{RECORD.newRecordHeading}</L> is inside{" "}
            <L>{WEAVE.planningReferences}</L>. The type starts as the first type of that part, for example{" "}
            <L>{RECORD_TYPE_LABELS.manuscript_chapter}</L> on <L>{SHELL.write}</L> and{" "}
            <L>{RECORD_TYPE_LABELS.chapter_outline}</L> on <L>{SHELL.plan}</L>. In a World category, it starts as that
            category&apos;s type.
          </li>
          <li>
            Choose a <L>Type</L> and a <L>Status</L>. The status starts as <L>draft</L>.
          </li>
          <li>
            Type a <L>Title</L> and the text in <L>{RECORD.bodyLabel}</L>.
          </li>
          <li>
            Choose <L>{RECORD.createRecord}</L>. The new record opens.
          </li>
        </ol>
        <p>
          The text is stored exactly as you type it. Markdown formatting such as <code>**bold**</code> is kept. In the
          editor you see the Markdown itself; outside the editor, a reference document&apos;s page shows it formatted
          (see <See anchor="reference-page" />
          ).
        </p>
        <details>
          <summary>What are structured fields?</summary>
          <p>
            Structured fields are optional extra details written in a strict format called JSON, for example{" "}
            <code>{`{"name": "Mara Venn", "aliases": ["Mara"]}`}</code>. The app uses <code>name</code> and{" "}
            <code>aliases</code> to find other records that mention this one when a change package is applied. Leave the
            box empty if you do not need it. If the format is wrong, the save is refused with a message.
          </p>
        </details>
        <h3>Edit a record</h3>
        <ol>
          <li>
            Open the record. On a reference document&apos;s page, choose <L>{WORLD.edit}</L>.
          </li>
          <li>
            In <L>{RECORD.editHeading}</L>, change the <L>Title</L>, the text, or the structured fields.
          </li>
          <li>
            Choose <L>{RECORD.saveAsRevision("N")}</L>.
          </li>
        </ol>
        <p>
          Nothing is stored as a revision until you choose that button. This browser may keep a local copy of unsaved
          text until you save or discard it. After saving you see{" "}
          <em>Saved as revision N.</em> If the save is refused, your typing stays on screen and the reason is shown.
        </p>
        <p>
          Spelling, word counts, and find and replace are in the <L>{WRITING.toolsHeading}</L> box above the text. See{" "}
          <See anchor="writing-tools" />.
        </p>
        <h3>Change the canon status</h3>
        <ol>
          <li>
            In <L>{RECORD.statusHeading}</L>, choose a new <L>Status</L>.
          </li>
          <li>
            For <L>superseded</L>, you can type the ID of the record that replaces it in{" "}
            <L>{RECORD.supersededByLabel}</L>.
          </li>
          <li>
            Choose <L>{RECORD.updateStatus}</L>. This saves a new version.
          </li>
        </ol>

        <Sub id="saved-versions">
          <p>
            Every manual save creates a new saved version. The app calls these <em>revisions</em> and numbers them 1, 2,
            3, and so on. Earlier versions are never removed. Unlocked chapters and scenes also{" "}
            <L>{WRITE.autosaving}</L> while you pause (see <See anchor="protection" />); rapid autosaves update the same
            tip revision for a few minutes so the history stays readable, and a manual <L>{WRITE.save}</L> starts a new
            numbered version.
          </p>
          <ul>
            <li>
              <L>{RECORD.historyHeading}</L> lists every version with its status, where it came from (typed in the app,
              autosaved, a Markdown import, or a change package), and when.
            </li>
            <li>Choose a version number there to see what changed since the version before it.</li>
            <li>
              In <L>{RECORD.compareHeading}</L>, pick any two versions and choose <L>{RECORD.compare}</L>. Pick the same
              number twice to read one version in full.
            </li>
            <li>
              To bring back an earlier version, choose <L>{RECORD.restoreVersion("N")}</L> on that row in{" "}
              <L>{RECORD.historyHeading}</L>, or in <L>{RECORD.compareHeading}</L> after you show that version (same number
              in both boxes, or as the &ldquo;to&rdquo; version when comparing). {RECORD.restoreHelp} Optionally tick{" "}
              <L>{RECORD.restoreIncludeFields}</L>. Protected records need <L>{RECORD.unlockProtected}</L> on the confirm
              step. The new version appears in the list as restored; nothing is deleted.
            </li>
          </ul>
        </Sub>

        <Sub id="protection">
          <p>
            Protection guards a record against accidental changes. Manuscript chapters and scenes are protected
            automatically when created. Any record can be protected. Autosave runs only when protection is off (
            <L>{WRITE.autosaveHint}</L>).
          </p>
          <p>To change a protected record on its page:</p>
          <ol>
            <li>Make your changes.</li>
            <li>
              Tick <L>{RECORD.unlockProtected}</L>
            </li>
            <li>Save.</li>
          </ol>
          <p>Without the tick, the save is refused and your typing stays on screen. Autosave never unlocks a record.</p>
          <p>
            In <L>{RECORD.protectionHeading}</L>, <L>{RECORD.protect}</L> and <L>{RECORD.unprotect}</L> switch
            protection on or off. Neither creates a new saved version.
          </p>
          <p>
            <L>{RECORD.unprotect}</L> asks for a second confirmation before it takes effect.
          </p>
          <p>
            Imports and change packages can only change a protected record after you tick a confirmation box. See{" "}
            <See anchor="duplicates" /> and <See anchor="change-package-import" />.
          </p>
        </Sub>

        <h3>Manuscript chapters and scenes</h3>
        <p>
          Chapters and scenes open on their own writing page, with a <L>{WRITE.save}</L> button instead of{" "}
          <L>{RECORD.saveAsRevision("N")}</L>. Saving works the same way. See <See anchor="write" />. On a chapter,
          turn on <L>{WRITE.nestedScenes}</L> to show each scene’s text after the next scene break (<L>---</L>,{" "}
          <L>***</L>, or <L>* * *</L>), in book order. Nested scene text is off by default so long chapters stay
          quicker to edit, and it is never saved into the chapter. The scene marker — the label when nested scenes
          are on, and the break itself when they are off — opens that scene. While nested scenes are on, those
          passages stay locked in the chapter editor (labelled by scene title) — open the scene to edit, or turn{" "}
          <L>{WRITE.nestedScenes}</L> off. Nested ranges are editor locks only (not record protection). If a lock
          can no longer be placed in the document, Story Loom warns, blocks saving until you rebuild locks from the
          live scene list, and does not silently attach the range to nearby chapter prose. Chapter prose stays
          editable while that warning is up; only the nested scene passages are meant to stay locked.
        </p>
        <p>
          <L>{WRITE.storyTimeHappens}</L> is the optional story-time anchor on a chapter or scene (at, before, or after
          a timeline event). <L>{WRITE.storyTimeReveals}</L> is separate: linking a scene to an event only records what
          the reader learns there. Revealed events never become the writing-context clock. When no anchor applies, the
          companion rail shows <L>{WRITE.storyTimeUnresolved}</L> instead of guessing from manuscript order. A chapter
          with differently anchored scenes shows <L>{WRITE.storyTimeMultiple}</L> so you can open a scene or set a
          chapter reference point without treating that point as every passage’s time.{" "}
          <L>{WRITE.storyTimeAtBoundaryNote}</L> Scene and chapter titles in At this point, the timeline, and evidence
          lists are real links to Write. Pinned evidence opens the saved revision in Compare;{" "}
          <L>{WRITE.editCurrentScene}</L> is separate so historical pins are never replaced by the live tip. Event
          titles open the timeline; <L>{WRITE.editTimeAnchor}</L> returns to the manuscript anchor controls.
        </p>
      </Section>

      <Section id="write">
        <p>
          <L>{SHELL.write}</L> holds the manuscript: {RECORD_TYPE_LABELS.manuscript_chapter.toLowerCase()}s,{" "}
          {RECORD_TYPE_LABELS.manuscript_scene.toLowerCase()}s inside them, and{" "}
          {RECORD_TYPE_LABELS.scene_note.toLowerCase()}s. A scene always belongs to one chapter. A scene note belongs to
          a chapter or a scene.
        </p>

        <Sub id="manuscript-panel">
          <p>
            On <L>{SHELL.write}</L> and on any chapter, scene or scene note, the second column shows{" "}
            <L>{WRITE.manuscript}</L>: the book&apos;s chapters with their scenes underneath. The open chapter or scene
            is highlighted. Long titles are shortened on screen; point at one to read it in full.
          </p>
          <ul>
            <li>
              Choose the arrow beside a chapter to show or hide its scenes. Each scene row has a page icon. Selecting
              a chapter also opens that list, and the side panel names the scenes. The number beside a chapter is how
              many scenes it has. Scenes belong
              to the draft you are viewing: a scene on the Zero draft does not appear under the Author manuscript copy
              of the same chapter.
            </li>
            <li>
              Type in <L>{WRITE.searchManuscript}</L> to show only chapters and scenes whose titles contain that text.
              Clear the box to see everything again. Press Enter to search the text as well (see{" "}
              <See anchor="manuscript-search" />
              ).
            </li>
            <li>
              Chapters and scenes are in book order. To change it, see <See anchor="book-order" />.
            </li>
            <li>
              Under the heading, <L>{NAV.readBook}</L> opens the whole book on one page (see <See anchor="read-book" />) and{" "}
              <L>{NAV.importChapters}</L> turns files into chapters (see <See anchor="import-chapters" />). The same two
              links are at the top of <L>{SHELL.write}</L> and under <L>{SHELL.projectTools}</L>.
            </li>
          </ul>
          <h4>Add a chapter or scene</h4>
          <ol>
            <li>
              Choose <L>{WRITE.newChapter}</L> or <L>{WRITE.newScene}</L>.
            </li>
            <li>
              Type a <L>{WRITE.titleLabel}</L>. For a scene, choose its <L>{WRITE.chapterLabel}</L>; it starts as the
              chapter you are in.
            </li>
            <li>
              Choose <L>{WRITE.create}</L>. The new chapter or scene opens with empty text, status <L>draft</L>, and
              protection on.
            </li>
          </ol>
          <p>
            A scene needs a chapter, so create a chapter first. Scenes and scene notes cannot be added with{" "}
            <L>{RECORD.newRecordHeading}</L>, imports or change packages. A new chapter goes at the end of the book, and a
            new scene at the end of its chapter. When the project has manuscript drafts, new chapters and scenes join the
            draft selected under <L>{DRAFT.writeDraft}</L>.
          </p>
        </Sub>

        <Sub id="author-rewrite">
          <p>
            <L>{DRAFT.startRewrite}</L> creates an Author manuscript beside the Zero draft in the same project. Projects
            without drafts yet promote the current chapters and scenes into a Zero draft first, then create blank Author
            manuscript pages with the same titles, hierarchy and book order. Each new page is pinned to the exact source
            revision at that moment. The author writes the rewrite prose and marks completion; nothing is filled in
            automatically.
          </p>
          <ul>
            <li>
              Choosing <L>{DRAFT.startRewrite}</L> again opens the existing Author manuscript and does not create a second
              copy.
            </li>
            <li>
              Starting a rewrite opens <L>{SHELL.write}</L> on the Author manuscript. It does not change the default
              reading or export draft.
            </li>
            <li>
              After creation, add, omit (Trash), reorder, or attach more Zero draft sources to one rewrite scene under the{" "}
              <L>{DRAFT.sourceTab}</L> tab. A combined scene can pin several source revisions. A chapter imported after
              the rewrite exists is added to the Zero draft, and a blank Author manuscript page with the same title is
              added and pinned to that chapter, so it shows under <L>{DRAFT.authorManuscript}</L>.
            </li>
            <li>
              <L>{DRAFT.markComplete}</L> / <L>{DRAFT.markIncomplete}</L> set a draft-level completion mark only; they do
              not change record text or status.
            </li>
            <li>
              <L>{NAV.readBook}</L>, word counts, open review items for manuscript records, and manuscript PDF export use
              the selected draft. Set defaults explicitly with <L>{DRAFT.setDefaultReading}</L> and{" "}
              <L>{DRAFT.setDefaultExport}</L>. On <L>{NAV.exportPdf}</L>, the manuscript draft picker (or the project
              default export draft) chooses which chapters and scenes go into the PDF.
            </li>
            <li>
              Both drafts travel in workspace backups. Restoring a backup that includes them brings Zero draft and Author
              manuscript back with their source pins.
            </li>
            <li>
              Projects that never start a rewrite keep a single manuscript and open and export as before.
            </li>
          </ul>
        </Sub>

        <Sub id="book-order">
          <p>
            <L>{BOOK_ORDER.heading}</L> is under <L>{WRITE.more}</L> on <L>{SHELL.write}</L>. It lists every chapter with
            its scenes underneath, with each one&apos;s status, protection and saved word count, and the whole book&apos;s
            word count at the top. The same order is used by the manuscript outline, the manuscript panel on a chapter or
            scene, <L>{NAV.readBook}</L> and the PDF export.
          </p>
          <ul>
            <li>
              Choose <L>{BOOK_ORDER.moveUp}</L> or <L>{BOOK_ORDER.moveDown}</L> beside a chapter to move it one place
              among the chapters, with all its scenes. Beside a scene, they move it one place within its chapter.
            </li>
            <li>
              To move a scene into a different chapter, pick the chapter in the list beside the scene (it starts as{" "}
              <L>{BOOK_ORDER.chooseChapter}</L>), then choose <L>{BOOK_ORDER.moveTo}</L>. The scene goes to the end of that
              chapter, and its scene notes go with it.
            </li>
            <li>
              Tick <L>{MANUSCRIPT_STRUCTURE.unlock}</L> before merging or converting. <L>{MANUSCRIPT_STRUCTURE.mergePrevious}</L>{" "}
              joins a scene onto the scene above it in the same chapter: the earlier scene keeps its title, the later text
              follows after a blank line, and notes, links, locations, and story-event reveals move with the text. The later
              scene goes to the Trash.
            </li>
            <li>
              <L>{MANUSCRIPT_STRUCTURE.makeChapter}</L> turns a scene into a chapter placed just after its old chapter.{" "}
              <L>{MANUSCRIPT_STRUCTURE.makeSceneDo}</L> turns a chapter that has no scenes into a scene at the end of the
              chapter you pick. Neither changes the text or its saved version.
            </li>
            <li>
              On a chapter in Write, <L>{MANUSCRIPT_STRUCTURE.extractScene}</L> turns a selected passage into a new scene
              under that chapter and leaves a <L>***</L> break at the cut so the scene nests there. Save first, and tick
              protection when the chapter is locked. You stay on the chapter afterward.
            </li>
          </ul>
          <p>
            Moving changes no text and makes no new saved version, so it does not need the protection tick. Merging,
            converting, and extracting a selection into a scene do, because they change protected records. Every move,
            split, merge, extract, and conversion is listed in the <L>{HISTORY.auditLog}</L> on <L>{NAV.history}</L>. A
            chapter you create or import later goes at the end of the book. Backups keep the order.
          </p>
        </Sub>

        <Sub id="manuscript-search">
          <p>
            The search box on <L>{SHELL.write}</L> filters the outline by title as you type. Press Enter to search the
            saved titles and text of every chapter, scene and scene note in the selected draft (<L>{MANUSCRIPT_SEARCH.label}</L>).
            That search ignores capitals. The <L>{WRITE.chaptersTab}</L> and <L>{WRITE.scenesTab}</L> tabs change which
            records the title filter shows; a text search lists matches for the whole draft. <L>{WRITE.newChapter}</L>,{" "}
            <L>{WRITE.newScene}</L>, <L>{NAV.importChapters}</L>, and <L>{NAV.readBook}</L> sit on the row under the draft
            and search, and again beside the selected chapter. Choosing a chapter marks that row and shows it under{" "}
            <L>{WRITE.selectedChapter}</L>, with <L>{WRITE.openChapter}</L>.
          </p>
          <ol>
            <li>
              Type a word or phrase and choose <L>{MANUSCRIPT_SEARCH.submit}</L>. Capitals are ignored. The text is
              matched exactly as typed, the same way as <L>{WRITING.find}</L> in the editor.
            </li>
            <li>
              Results are in book order, each scene note after the chapter or scene it is on. Each shows how many matches
              its text has and up to three of them with the matching words highlighted, then how many more there are.{" "}
              <L>{MANUSCRIPT_SEARCH.titleOnly}</L> means only the title matched.
            </li>
            <li>
              Choose <L>{MANUSCRIPT_SEARCH.openWithFind}</L> beside a chapter or scene to open it with{" "}
              <L>{WRITING.find}</L> already filled in and the first match selected. Choose the title to open it normally.
            </li>
          </ol>
          <p>
            Searching never changes anything. It reads saved text only, so unsaved changes in an open editor are not
            searched. From the results you can open <L>{MANUSCRIPT_SEARCH.replaceAcross}</L>, or open{" "}
            <L>{MANUSCRIPT_REPLACE.heading}</L> from project tools on <L>{SHELL.write}</L>.
          </p>
        </Sub>

        <Sub id="editorial-vocabulary">
          <p>
            <L>{EDITORIAL.heading}</L> is on <L>{SHELL.write}</L> under project tools, or open{" "}
            <code>/projects/…/write/vocabulary</code>. You can record avoid and preferred words or phrases for this book.
            Series lists are edited on the series overview and appear here as read-only inherited preferences. Matching is
            case-insensitive whole-word or whole-phrase by default. The occurrence report scans saved chapter and scene
            bodies in the selected draft, labels reliable dialogue separately, and never rewrites the manuscript.
            Exceptions, dismissals, and overuse thresholds stay advisory. Portable backups that carry these lists use
            format version 3. Versions 1 and 2 stay readable and restore with empty editorial lists when those arrays
            are absent. A version 3 restore refuses a database that does not already have the editorial tables. Restore
            does not create those tables and does not migrate the database. Restore keeps optional unresolved citations
            and reports them.
          </p>
        </Sub>

        <Sub id="manuscript-style-check">
          <p>
            <L>{STYLE_CHECK.heading}</L> is on <L>{SHELL.write}</L> under project tools (
            <L>{SHELL.moreActions}</L>), or open <code>/projects/…/write/style</code>. It never stores results and never
            changes the manuscript. The page uses the same active draft as Write.
          </p>
          <h4>
            <L>{STYLE_CHECK.insightsHeading}</L>
          </h4>
          <p>
            Near the top of that page, <L>{STYLE_CHECK.insightsHeading}</L> is a read-only dashboard for the saved draft:
          </p>
          <ul>
            <li>
              <L>{STYLE_CHECK.pacing}</L> — bar chart of chapter and scene word counts. A chapter bar includes that
              chapter’s linked scenes. Each scene still has its own bar, so the columns are not a sum of the book. A
              target mark appears when a chapter has a word target (see <See anchor="writing-goals" />).
            </li>
            <li>
              <L>{STYLE_CHECK.povSequence}</L> — chapters and scenes in book order with the saved{" "}
              <L>{SCENE_META.pov}</L> field (set in the editor or <See anchor="manuscript-outliner" />).
            </li>
            <li>
              <L>{STYLE_CHECK.characterMatrix}</L> — how often tracked character names appear in each chapter (and its
              scenes). Cells and titles link into the manuscript.
            </li>
            <li>
              <L>{STYLE_CHECK.weaveSpans}</L> — setup→payoff links from Weave grids, with beat or chapter distance when
              those links resolve.
            </li>
            <li>
              <L>{STYLE_CHECK.dialogue}</L> and <L>{STYLE_CHECK.pov}</L> (name-mention balance) summarize the same pass.
            </li>
          </ul>
          <h4>
            <L>{STYLE_CHECK.resultsHeading}</L>
          </h4>
          <p>
            Below the insights, deterministic checks flag echoed words, common filter words, many <code>-ly</code>{" "}
            adverbs, long sentences, names repeated close together, possible passive voice, and a short list of weak
            verbs. Each hit opens that chapter or scene and selects the passage (offsets match the saved revision;
            unsaved edits can shift them).
          </p>
          <p>
            On a chapter or scene, open <L>{STYLE_CHECK.toolbar}</L> beside <L>{WRITE.spellcheck}</L>. That panel reads
            the text in the editor (including unsaved changes) and does not show the manuscript-wide insights dashboard.
          </p>
          <p className="small muted">
            This complements <L>{WRITE.proofread}</L> and Analyze chapter, which stay spelling, grammar, punctuation and
            story interpretation.
          </p>
        </Sub>

        <Sub id="manuscript-sensory">
          <p>
            <L>{SENSORY_ANALYSIS.heading}</L> is on <L>{SHELL.write}</L> under project tools (
            <L>{SHELL.moreActions}</L>), or open <code>/projects/…/write/sensory</code>. A chapter or scene also has a
            closed-by-default <L>{SENSORY_ANALYSIS.heading}</L> panel above the editor. It never stores results and never
            changes the manuscript. The book-wide page uses the same active draft as Write and reads saved chapter and
            scene text only. The Write panel reads the saved revision of the open chapter or scene.
          </p>
          <p>
            The report counts eight built-in senses: <L>{SENSORY_ANALYSIS.sight}</L>, <L>{SENSORY_ANALYSIS.sound}</L>,{" "}
            <L>{SENSORY_ANALYSIS.smell}</L>, <L>{SENSORY_ANALYSIS.taste}</L>, <L>{SENSORY_ANALYSIS.touch}</L>,{" "}
            <L>{SENSORY_ANALYSIS.temperature}</L>, <L>{SENSORY_ANALYSIS.internal}</L>, and{" "}
            <L>{SENSORY_ANALYSIS.proprioception}</L> (movement and balance sit with proprioception). Author-defined
            sensory categories are not available yet.
          </p>
          <p>
            Each sense shows a count and a density per 1,000 saved words, with distribution by manuscript, chapter, and
            scene. A missing sense is a count of zero. {SENSORY_ANALYSIS.noQuota} {SENSORY_ANALYSIS.limitation}
          </p>
          <p>
            Each occurrence opens that chapter or scene and selects the passage without opening{" "}
            <L>{STYLE_CHECK.heading}</L>. On the open Write page, choosing an occurrence in the panel jumps to and
            highlights that passage. Offsets match the Markdown source of the pinned saved revision and saved-body
            identity. If you edit the open chapter or scene body, the Write panel marks the results stale and does not
            jump to those offsets. Unsaved notes, or a title-only or fields-only edit, do not stale those saved results
            while the saved body still matches. After you save, or after a coalesced autosave, the Write panel recomputes from the new saved
            revision and saved-body identity. Book-wide occurrence links still pin the saved revision; a later save
            marks those links stale, and you open <L>{SENSORY_ANALYSIS.heading}</L> again to recompute them. The Write
            panel also links to the book-wide report.
          </p>
          <p className="small muted">
            This stays separate from <L>{STYLE_CHECK.heading}</L>, <L>{WRITE.proofread}</L>, and{" "}
            <L>{CONTINUITY.nav}</L>. It does not send manuscript text to an assistant.
          </p>
        </Sub>

        <Sub id="manuscript-review">
          <p>
            <L>{MANUSCRIPT_REVIEW.heading}</L> is on <L>{SHELL.write}</L> under project tools (
            <L>{SHELL.moreActions}</L>), or open <code>/projects/…/write/review</code>. It never stores results and never
            changes the manuscript. The page uses the same active draft as Write and reads saved chapter and scene text
            only.
          </p>
          <p>
            Measured statistics cover dialogue proportion and sentence rhythm. Heuristic findings cover echoed and
            near-repeated words, repeated phrases, repeated sentence openings, and long sentences. These findings are
            reported for inspection; nothing is rewritten automatically.
          </p>
          <p>
            Each finding opens that chapter or scene and selects the passage without opening <L>{STYLE_CHECK.heading}</L>
            . Offsets match the Markdown source of the pinned saved revision and saved-body identity. If you save again,
            or a coalesced autosave rewrites the saved text in place, the old link is marked stale and those offsets are
            not applied to the new text. Open <L>{MANUSCRIPT_REVIEW.heading}</L> again to recompute.
          </p>
          <p className="small muted">
            This stays separate from <L>{STYLE_CHECK.heading}</L>, <L>{SENSORY_ANALYSIS.heading}</L>,{" "}
            <L>{WRITE.proofread}</L>, and <L>{CONTINUITY.nav}</L>. It does not send manuscript text to an assistant.
            Dialogue tags and speaker clarity are not judged yet.
          </p>
        </Sub>

        <Sub id="writing-goals">
          <p>
            <L>{WRITING_GOALS.heading}</L> stores optional word targets for the book and for individual chapters. Open it from{" "}
            <L>{SHELL.write}</L> project tools or the <L>{WRITING_GOALS.editGoals}</L> link on the progress strip.
          </p>
          <p>
            {WRITING_GOALS.lead} On <L>{SHELL.write}</L> and the library home feature, the progress strip shows{" "}
            <L>{WRITING_GOALS.today}</L>, <L>{WRITING_GOALS.session}</L> (from your first visit to Write in this browser
            session, up to 24 hours), and <L>{WRITING_GOALS.book}</L> against the book target when one is set. Opening a
            chapter can show its chapter target on the same strip.             Targets and deadlines are listed in the audit log when you
            save or clear them. When both a book target and a deadline are set, the page shows{" "}
            <L>{WRITING_GOALS.dailyPace}</L> and <L>{WRITING_GOALS.streak}</L> from saved revisions, plus{" "}
            <L>{WRITING_GOALS.chartHeading}</L>. <L>{WRITING_GOALS.sprint}</L> on a chapter or scene is a local timer
            (15, 25, or 45 minutes). It does not save words.
          </p>
          <p className="small muted">
            Session counts need the Write page once per session so the app can start the timer. Unsaved typing is never
            counted until you save a new revision.
          </p>
        </Sub>

        <Sub id="manuscript-annotations">
          <p>
            Each chapter and scene can have a <L>{MANUSCRIPT_ANNOTATIONS.synopsis}</L> and open{" "}
            <L>{MANUSCRIPT_ANNOTATIONS.marginComments}</L>. Both are marked{" "}
            <L>{MANUSCRIPT_ANNOTATIONS.nonCanonBadge}</L>: they are private planning metadata, not manuscript body text,
            not canon status, and not AI review proposals. Saving them does not create a new revision or need the
            protection tick. Scene notes in the Reference Companion Notes tab are separate linked records with the same
            non-manuscript role. More actions on Write opens Notes, margin comments, named snapshots, and{" "}
            <L>{MANUSCRIPT_SEARCH.replaceAcross}</L> without leaving the chapter.
          </p>
          <p>
            Edit the synopsis under the text on a chapter or scene, or on the{" "}
            <L>{MANUSCRIPT_ANNOTATIONS.corkboardTab}</L> or <L>{WRITE.outlinerTab}</L> tab on <L>{SHELL.write}</L> (see{" "}
            <See anchor="manuscript-outliner" />). The corkboard lists every chapter and scene in book order, with{" "}
            <L>{SCENE_META.pov}</L> and <L>{SCENE_META.status}</L> when they are set. Save a synopsis on the card. Move a
            card with <L>{BOOK_ORDER.moveUp}</L>, <L>{BOOK_ORDER.moveDown}</L>, or <L>{MANUSCRIPT_STRUCTURE.drag}</L>.
            Reordering uses the same book order as <L>{BOOK_ORDER.heading}</L> and does not need the protection tick. Pin a
            margin comment to a saved passage by selecting text, saving if needed, then choosing{" "}
            <L>{MANUSCRIPT_ANNOTATIONS.pinSelection}</L>. When you save a new revision, older pins show{" "}
            <L>{MANUSCRIPT_ANNOTATIONS.needsRecheck}</L> until you resolve or remove them. Exports include synopses or
            margin comments only when the compile profile on <L>{NAV.exportPdf}</L> asks for them.
          </p>
        </Sub>

        <Sub id="manuscript-outliner">
          <p>
            On <L>{SHELL.write}</L>, open the <L>{WRITE.outlinerTab}</L> tab (beside <L>{WRITE.chaptersTab}</L>,{" "}
            <L>{WRITE.scenesTab}</L>, and <L>{MANUSCRIPT_ANNOTATIONS.corkboardTab}</L>). It shows chapters and scenes in a
            table. On a narrow screen each chapter or scene stacks into a labeled card, so every column stays
            reachable. {WRITE.outlinerLead}
          </p>
          <h4>What you can edit in the table</h4>
          <ul>
            <li>
              <L>{MANUSCRIPT_ANNOTATIONS.synopsis}</L> — change the box, then leave the field (blur saves). Same storage as
              the corkboard synopsis.
            </li>
            <li>
              <L>{SCENE_META.pov}</L> — type in the cell, then leave the field. Saved in the chapter or scene fields (same
              as on the writing page).
            </li>
            <li>
              <L>{SCENE_META.status}</L> — choose from the dropdown; it saves when you change it.
            </li>
            <li>
              <L>{WRITE.outlinerColTarget}</L> — chapters only. Enter a word target or clear the box to remove it (same as{" "}
              <See anchor="writing-goals" />).
            </li>
          </ul>
          <h4>What stays display-only here</h4>
          <ul>
            <li>
              <L>{WRITE.outlinerColLocation}</L> shows the primary scene location when one is set. Assign or change it on
              the chapter or scene page (see <See anchor="scene-locations" />), not in the Outliner.
            </li>
            <li>
              <L>{WRITE.outlinerColContinuity}</L> counts open Continuity Ledger items for that record; the number links to
              Continuity. It is not edited here.
            </li>
            <li>
              Word counts are from saved text. A chapter’s count includes its linked scenes; each scene row still shows
              that scene alone. Sorting and filtering on this tab never change book order — use{" "}
              <L>{BOOK_ORDER.heading}</L> under <L>{SHELL.moreActions}</L> or the corkboard for that (
              <See anchor="book-order" />).
            </li>
          </ul>
          <p>
            Protected rows stay read-only for <L>{SCENE_META.pov}</L> and <L>{SCENE_META.status}</L>. Open the chapter or
            scene, enable editing, then change those fields there (or return to the Outliner after unlocking). Synopsis
            and chapter word targets do not need the protection tick.
          </p>
        </Sub>

        <Sub id="smart-collections">
          <p>
            <L>{SMART_COLLECTIONS.heading}</L> are saved filters for this project. Manuscript collections open from project
            tools on <L>{SHELL.write}</L>. They never rewrite prose or change book order; they only name a set of predicates
            such as text query, point of view, word range, or open continuity findings. World Hub collections use the same
            storage with scope World (see <See anchor="world-collections" />). Collections travel in workspace backups when
            present; older backups without them restore cleanly with none.
          </p>
        </Sub>

        <Sub id="project-search">
          <p>
            <L>{PROJECT_SEARCH.heading}</L> ({<L>{NAV.projectSearch}</L>} in project tools or settings) searches saved text
            across the project: World and plan records, the manuscript for the same draft as Write, Weave beats, map titles
            and pins, story events, and established-fact statements. Each hit names where it matched and shows a short
            excerpt when the match is in body text.
          </p>
          <p>
            Matching is literal and case-insensitive, like <L>{MANUSCRIPT_SEARCH.submit}</L> on Write. Manuscript results
            open the chapter or scene with <L>{WRITING.find}</L> filled in. Nothing is changed; unsaved text in an open
            editor is not searched.
          </p>
        </Sub>

        <Sub id="manuscript-replace">
          <p>
            <L>{MANUSCRIPT_REPLACE.heading}</L> searches every saved chapter, scene and scene note in the draft you have
            selected, lists each match, and lets you replace the ones you tick in one step. Tick{" "}
            <L>{MANUSCRIPT_REPLACE.useRegex}</L> to search with a pattern. {MANUSCRIPT_REPLACE.regexNote} Canon status is not
            changed. Titles can be included when they match.
          </p>
          <ol>
            <li>
              Enter <L>{MANUSCRIPT_REPLACE.find}</L> and <L>{MANUSCRIPT_REPLACE.replaceWith}</L>. Optionally tick{" "}
              <L>{MANUSCRIPT_SEARCH.matchCase}</L> or <L>{MANUSCRIPT_REPLACE.wholeWord}</L>, then choose{" "}
              <L>{MANUSCRIPT_REPLACE.preview}</L>.
            </li>
            <li>
              Uncheck any match to keep it. <L>{MANUSCRIPT_REPLACE.selectAll}</L> and <L>{MANUSCRIPT_REPLACE.selectNone}</L>{" "}
              help with long lists. Each line shows the text before and after for that match only.
            </li>
            <li>
              Choose <L>{MANUSCRIPT_REPLACE.apply("N")}</L>. Protected records need <L>{RECORD.unlockProtected}</L>. Every
              affected record is saved in one transaction; if any record is out of date, nothing is saved.
            </li>
          </ol>
          <p className="small muted">{MANUSCRIPT_SEARCH.note}</p>
        </Sub>

        <Sub id="import-chapters">
          <p>
            If you write chapters in other programs as <code>.md</code>, <code>.markdown</code>, <code>.txt</code>, or Word{" "}
            <code>.docx</code> files, <L>{NAV.importChapters}</L> turns each file into a chapter. Heading 1 in a Word file
            starts a new chapter; Heading 2 and <code>***</code> stay as scene breaks in the chapter text. Only files you
            pick on that page become chapters; <L>{NAV.importMarkdown}</L> never creates chapters. A whole Scrivener
            project uses <See anchor="import-scrivener" />; an editor&apos;s marked-up Word file uses{" "}
            <See anchor="import-docx-review" />.
          </p>
          <ol>
            <li>
              Open <L>{NAV.importChapters}</L> and pick one or more files. Nothing is written yet.
            </li>
            <li>
              The list shows the files in the order they will be created: files whose names start with a number (
              <code>18-Chapter_One.md</code>) by that number, then the rest in the order you picked them. Each shows its
              word count and a suggested <L>{CHAPTER_IMPORT.titleLabel}</L> (the first <code># heading</code>, or the
              filename without number, version and status words). Change the title if you like.
            </li>
            <li>
              A file that matches a chapter already in the project (same filename, another version of the same file,
              same title or same text) shows <L>{CHAPTER_IMPORT.matches}</L> and needs your choice:{" "}
              <L>{CHAPTER_IMPORT.createNew}</L>, <L>{CHAPTER_IMPORT.replacePrefix} &ldquo;...&rdquo;</L> or{" "}
              <L>{CHAPTER_IMPORT.skip}</L>. Replacing keeps the chapter&apos;s title, scenes and notes and saves the
              file&apos;s text as a new version; earlier versions stay in its history. Chapters are protected, so
              replacing asks you to tick a confirmation box.
            </li>
            <li>
              <L>{CHAPTER_IMPORT.tidy}</L> is ticked to start with: each file&apos;s text is tidied before it becomes
              chapter text (see <See anchor="tidy-text" />
              ), and <L>{CHAPTER_IMPORT.previewTidied}</L> shows the result. Untick it to import the text as it is.
              Changing the tick works the list out again, so choose the actions after it.
            </li>
            <li>
              Choose <L>{CHAPTER_IMPORT.importFiles("N")}</L>. Everything is written together, or nothing is if any file
              has a problem.
            </li>
          </ol>
          <p>
            New chapters start as protected drafts. Each file&apos;s original name and exact content are kept with the
            chapter. Chapters already in the project keep their place: a new chapter is added after them, whatever its
            number. Move it afterwards under <L>{BOOK_ORDER.heading}</L> (see <See anchor="book-order" />). A replaced
            chapter keeps its place.
          </p>
          <p>
            <L>{CHAPTER_IMPORT.draftPlacement}</L> The uploaded text stays on the Zero draft. The Author manuscript page
            starts blank, the same way <L>{DRAFT.startRewrite}</L> does. Choose <L>{DRAFT.authorManuscript}</L> under{" "}
            <L>{DRAFT.writeDraft}</L> to see the new page. Projects that have not started a rewrite keep the new chapter
            on the single manuscript, or on the Zero draft if that draft already exists.
          </p>
        </Sub>

        <Sub id="import-scrivener">
          <p>
            <L>{NAV.importScrivener}</L> reads a zipped Scrivener project (the <code>.scriv</code> package that contains a{" "}
            <code>.scrivx</code> binder). Draft documents become manuscript chapters through the same create / replace /
            skip and protection gates as <See anchor="import-chapters" />. Nested Draft documents are folded into the
            parent chapter as <code>***</code> scene breaks and headings—imports still do not create scene records.
            Research and Notes folders become research notes (draft, unlocked) unless you skip or replace a match.
          </p>
          <p>
            The import report lists unsupported binder items (snapshots, PDFs, media) so nothing is dropped silently.
            Nothing is written until you review the report and choose import.
          </p>
        </Sub>

        <Sub id="import-docx-review">
          <p>
            After an editor returns a Word file, <L>{NAV.importDocxReview}</L> compares its final text to your live
            chapters. Export the manuscript as DOCX from Story Loom first so chapter bookmarks match. Each match shows
            whether it used a bookmark, title, or book order. Only bookmark matches are preselected; title and book-order
            matches need an explicit tick and confirmation. Ambiguous titles are not matched automatically. Tracked
            changes appear in the chapter diff; Word comments can become margin comments after you accept the text.
          </p>
          <ol>
            <li>Pick the edited <code>.docx</code>. Nothing is written yet. The preview pins the file and each chapter revision.</li>
            <li>Review each chapter diff. Accept only the chapters you want to update.</li>
            <li>
              Choose <L>{DOCX_REVIEW.applyModeFull}</L> or <L>{DOCX_REVIEW.applyModeCommentsOnly}</L>. Comments-only imports
              Word comments as margin comments and never replaces or unlocks chapter prose. Re-importing the same comments
              at the same place does not duplicate them; distinct passages with the same wording still import separately.
            </li>
            <li>
              Tick the protection confirmation when replacing protected chapters, and the uncertain-match confirmation
              when accepting title or book-order matches, then apply. Body replacements, selected comments, import
              provenance, and the success audit are one transaction. Comments must pin unambiguously to the resulting
              revision or the selection is refused with an explanation. If a chapter changed after the preview, apply is
              refused and you preview again. The original Word bytes are not kept; a small provenance record is. Earlier
              versions stay in history.
            </li>
          </ol>
        </Sub>

        <Sub id="read-book">
          <p>
            <L>{NAV.readBook}</L> shows every chapter and its scenes on one page, in the same order as the manuscript
            panel, in a book typeface. It shows the saved text; unsaved changes in an open editor are not included. When a
            text begins with a heading that repeats its title, that heading is shown only once. The
            list of chapters at the top jumps to each one, and <L>{READ_BOOK.edit}</L> beside a heading opens that chapter
            or scene for editing. Printing the page leaves out the list and the Edit links.
          </p>
          <p>
            When the project has Zero draft and Author manuscript trees, choose the <L>{DRAFT.readingDraft}</L> for this
            visit, or choose <L>{READ_BOOK.besideDrafts}</L> to show the zero draft and the author manuscript in two
            columns. <L>{DRAFT.setDefaultReading}</L> remembers the default for next time; starting a rewrite does not change
            it.
          </p>
        </Sub>

        <Sub id="tidy-text">
          <p>
            On the writing page, <L>{WRITE.more}</L> then <L>{WRITE.tidy}</L> cleans up the whole chapter or scene in the
            editor:
          </p>
          <ul>
            <li>one blank line between paragraphs, and none at the start or end;</li>
            <li>no spaces at the ends of lines;</li>
            <li>
              headings written the same way (<code>#Title</code> becomes <code># Title</code>), with a blank line before
              and after;
            </li>
            <li>
              scene breaks such as <code>***</code>, <code>---</code>, <code>#</code> or <code>⁂</code> on a line of
              their own all become <code>* * *</code>, with a blank line before and after;
            </li>
            <li>
              straight quotes become curly quotes and apostrophes, <code>--</code> becomes an em dash (—) and three dots
              become an ellipsis (…).
            </li>
          </ul>
          <p>
            Single line breaks inside a paragraph are kept, because the app shows them as line breaks. Code, link
            addresses, web addresses, HTML comments, table rules and front matter between <code>---</code> lines at the
            very top are left alone.
          </p>
          <p>
            The change appears in the editor with a summary of what was tidied. Nothing is saved until you choose{" "}
            <L>{WRITE.save}</L>, and <kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes it. On protected text, tick{" "}
            <L>{RECORD.unlockProtected}</L> first. If nothing needs tidying, the text is not changed. The same tidy-up is
            offered when importing chapters; see <See anchor="import-chapters" />.
          </p>
        </Sub>

        <Sub id="text-appearance">
          <p>
            <L>{TEXT_APPEARANCE.toolbar}</L> on the writing toolbar, and the <strong>Aa</strong> button on{" "}
            <L>{NAV.readBook}</L> and on reference documents, opens <L>{TEXT_APPEARANCE.button}</L>. It changes how text
            is shown: <L>{TEXT_APPEARANCE.font}</L>{" "}
            (fonts that come with Windows; Garamond only if installed), <L>{TEXT_APPEARANCE.size}</L>,{" "}
            <L>{TEXT_APPEARANCE.spacing}</L> and <L>{TEXT_APPEARANCE.width}</L>. Changes apply at once to chapter, scene
            and reference text on every page. Menus, buttons and headings are not changed.
          </p>
          <p>
            The choice is kept in this browser only. It does not change your text, the saved records or PDF exports.{" "}
            <L>{TEXT_APPEARANCE.reset}</L> returns to the app&apos;s own settings. For dark colours, see{" "}
            <See anchor="navigation" />.
          </p>
        </Sub>

        <Sub id="write-page">
          <p>At the top of a chapter or scene you see, from left to right:</p>
          <ul>
            <li>For a scene, its chapter (a link), and the title, which you can edit in place.</li>
            <li>
              The save status. <L>{WRITE.saving}</L> while the app is saving, <L>{WRITE.savedRevision("N")}</L> once the
              database has stored it, <L>{WRITE.unsaved}</L> when the text, title or fields differ from the saved
              version, and <L>{WRITE.notSaved}</L> when a save was refused (the reason is shown below).
            </li>
            <li>
              <L>{WRITE.save}</L>. Unlocked chapters and scenes also autosave while you pause; protected records still
              need Save (or <kbd>Ctrl</kbd>+<kbd>S</kbd>) with the protection tick. This browser keeps a local copy
              while the record is unsaved.
            </li>
            <li>
              <L>{WRITE.liveMarkdown}</L> hides Markdown markers outside the line you are editing. The saved text stays
              Markdown. See <See anchor="live-markdown" />.
            </li>
            <li>
              <L>{WRITE.versionHistory}</L>, which jumps to <L>{RECORD.historyHeading}</L> lower on the page.
            </li>
            <li>
              <L>{WRITE.layoutGroup}</L>: <L>{WRITE.modeDesk}</L>, <L>{WRITE.modeFocus}</L>, and{" "}
              <L>{WRITE.modeCompanion}</L>. See <See anchor="panels-focus" />.
            </li>
            <li>
              <L>{WRITE.more}</L>: jumps to <L>{RECORD.statusHeading}</L>, <L>{RECORD.protectionHeading}</L>,{" "}
              <L>{RECORD.historyHeading}</L>, <L>{RECORD.compareHeading}</L> and <L>{WRITE.structuredFields}</L>, and
              offers <L>{MANUSCRIPT_STRUCTURE.split}</L>, <L>{WRITE.loadFromFile}</L> (see <See anchor="load-from-file" />) and <L>{WRITE.tidy}</L> (see{" "}
              <See anchor="tidy-text" />
              ). The menu traps keyboard focus; <kbd>Escape</kbd> or a click outside closes it.
            </li>
          </ul>
          <p>
            Chapters and scenes are protected. The row under the title shows the draft and{" "}
            <L>{WRITE.protectedReadOnly}</L>. Choose <L>{WRITE.enableEditing}</L> before saving or formatting. That is
            the confirmation that you are intentionally changing protected text, and it clears after each save. Until
            you choose it, the formatting buttons are unavailable and a save is refused with your typing kept on
            screen. See <See anchor="protection" />.
          </p>
          <p>
            <L>{MANUSCRIPT_STRUCTURE.split}</L> is in that same menu. Put the cursor in saved text, with words on both
            sides, then name the new part. The text before the cursor stays; the rest becomes a new chapter or scene just
            after this one, with the same links and story-event reveals. On a chapter,{" "}
            <L>{MANUSCRIPT_STRUCTURE.extractScene}</L> (also beside Create reference from selection when text is selected)
            turns the selection into a child scene and leaves a scene break at the cut; you stay on the chapter. Save
            unsaved typing first, and choose <L>{WRITE.enableEditing}</L> when the record is protected. Under{" "}
            <L>{WRITE.structuredFields}</L>, <L>{SCENE_META.pov}</L>, <L>{SCENE_META.status}</L> (<L>{SCENE_META.outline}</L>,{" "}
            <L>{SCENE_META.rough}</L>, <L>{SCENE_META.revised}</L>, <L>{SCENE_META.final}</L>), and{" "}
            <L>{SCENE_META.storyDate}</L> are optional. They are stored in the same JSON as any other fields, and a blank
            value removes only that field.
          </p>
          <h4>Formatting toolbar</h4>
          <p>
            The buttons write Markdown symbols into the text, the same symbols you could type yourself (see{" "}
            <See anchor="formatting" />
            ). The text is not shown formatted. Each button acts on the selected text or the line with the cursor, and
            keeps your selection.
          </p>
          <ul>
            <li>
              <L>{WRITE.paragraphStyle}</L>: <L>{WRITE.paragraph}</L>, <L>{WRITE.heading(1)}</L> to{" "}
              <L>{WRITE.heading(3)}</L>, or <L>{WRITE.quote}</L> for the lines with the selection.
            </li>
            <li>
              <L>{WRITE.bold}</L> (<kbd>Ctrl</kbd>+<kbd>B</kbd>) and <L>{WRITE.italic}</L> (<kbd>Ctrl</kbd>+
              <kbd>I</kbd>). Choose again to remove them. A highlighted button means the cursor is already inside that
              formatting.
            </li>
            <li>
              <L>{WRITE.bulletList}</L> and <L>{WRITE.numberedList}</L> turn the selected lines into a list, or back.
            </li>
            <li>
              <L>{WRITE.link}</L> (<kbd>Ctrl</kbd>+<kbd>K</kbd>): type a <L>{WRITE.linkUrl}</L>, check the{" "}
              <L>{WRITE.linkText}</L> (it starts as the selected words), and choose <L>{WRITE.insertLink}</L>. With the
              cursor inside an existing link, the boxes show that link so you can change it.
            </li>
            <li>
              <L>{WRITE.undo}</L> and <L>{WRITE.redo}</L>: the same history as <kbd>Ctrl</kbd>+<kbd>Z</kbd> and{" "}
              <kbd>Ctrl</kbd>+<kbd>Y</kbd>. Each button press is one step.
            </li>
            <li>
              <L>{WRITE.find}</L> (<kbd>Ctrl</kbd>+<kbd>F</kbd>), <L>{WRITE.spellcheck}</L>, and{" "}
              <L>{TEXT_APPEARANCE.toolbar}</L> stay labeled on the toolbar in every desktop layout. They are not folded
              into <L>{WRITE.moreFormatting}</L>. On a narrow window the toolbar wraps onto a second row instead of
              cutting a control off. See <See anchor="find-replace" />, <See anchor="spelling" />, and{" "}
              <See anchor="text-appearance" />.
            </li>
            <li>
              <L>{WRITE.focus}</L> is the <L>{WRITE.modeFocus}</L> layout (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+
              <kbd>F</kbd>). See <See anchor="panels-focus" />.
            </li>
            <li>
              <L>{WRITE.moreFormatting}</L>: <L>{WRITE.quote}</L> and <L>{WRITE.sceneBreak}</L> (a line with{" "}
              <code>* * *</code>). Same focus trap and dismiss as <L>{WRITE.more}</L>.
            </li>
          </ul>
          <p>
            On a Mac, use <kbd>Cmd</kbd> instead of <kbd>Ctrl</kbd>. Point at a button, or move to it with{" "}
            <kbd>Tab</kbd>, to see its name and shortcut. In the toolbar, the arrow keys move between buttons. There is
            no underline, because Markdown has none.
          </p>
          <p>
            Below the text, the footer shows the word counts (<L>{WRITING.chapterCount}</L> or{" "}
            <L>{WRITING.sceneCount}</L>, <L>{WRITING.selectionCount}</L> and <L>{WRITING.bookCount}</L>), the{" "}
            <L>{WRITING.spellingLanguage}</L>, and the spelling result. <L>{SPELLING.footerClear}</L> appears only after
            the Story Loom checker has finished a check with nothing to report. While it is working the footer says{" "}
            <L>{SPELLING.footerChecking}</L>. <L>{SPELLING.footerDisabled}</L>, <L>{SPELLING.footerUnavailable}</L>, and{" "}
            <L>{SPELLING.footerFailed}</L> are separate. <L>{WRITE.spellcheck}</L> is this checker.{" "}
            <L>{WRITE.proofread}</L> in the side panel is the separate assistant proofreading tool. See{" "}
            <See anchor="word-counts" /> and <See anchor="spelling" />.
          </p>
          <h4>Leaving with unsaved changes</h4>
          <p>
            If you choose a link in the app while a chapter, scene or note has unsaved changes, the browser asks &ldquo;
            {WRITE.leaveUnsaved}&rdquo; Choose Cancel to stay; your typing is still there. Closing or reloading the tab
            shows the browser&apos;s own warning. The browser&apos;s Back button does not ask. If you leave without
            saving, the next open of that record in this browser can offer the local copy.
          </p>
        </Sub>

        <Sub id="scene-context">
          <p>
            <L>{WRITE.modeCompanion}</L> opens the panel to the right of the text, titled{" "}
            <L>{WRITE.besideManuscript}</L>. Its tabs include <L>{WRITE.references}</L>, <L>{DRAFT.sourceTab}</L>,{" "}
            <L>{WRITE.notes}</L>, <L>{WRITE.plot}</L>, <L>{ASSISTANT.tabAssistant}</L>, and <L>{WRITE.proofread}</L>.
            Choose a tab, or move between them with the arrow keys. Opening a source or reference in the panel does not
            leave the writing page, so unsaved text, the cursor and undo stay as they are. <L>{WRITE.proofread}</L> is
            not <L>{WRITE.spellcheck}</L>.
          </p>
          <h4>{DRAFT.sourceTab}</h4>
          <ul>
            <li>
              <L>{DRAFT.sourceHeading}</L> lists Zero draft chapters and scenes pinned to this rewrite page, each at the
              exact revision from when it was linked.
            </li>
            <li>
              <L>{DRAFT.openSourcePreview}</L> shows that pinned text in the panel. <L>{DRAFT.attachSource}</L> and{" "}
              <L>{DRAFT.detachSource}</L> add or remove pins so one rewrite scene can draw on several sources.
            </li>
          </ul>
          <h4>{WRITE.references}</h4>
          <ul>
            <li>
              <L>{WRITE.pinnedReferences}</L> keeps references handy beside this draft. <L>{WRITE.pinReference}</L> and{" "}
              <L>{WRITE.unpinReference}</L> never create or remove a scene link, and a pin alone never authorizes sending
              that text to the assistant.
            </li>
            <li>
              <L>{WRITE.linkedReferences}</L> lists the reference records linked to this chapter or scene.{" "}
              <L>{WRITE.linkToScene}</L> / <L>{WRITE.unlinkFromScene}</L> are separate from pin/unpin.{" "}
              <L>{WRITE.sceneLocations}</L> is also separate: it is a place for the chapter or scene, not a mention and
              not a link. See <See anchor="scene-locations" />.
            </li>
            <li>
              Under <L>{WRITE.findReference}</L>, search by title, name, alias, or section heading, then select a result
              to preview. In the preview, choose <L>{WRITE.pinReference}</L> or <L>{WRITE.linkToScene}</L>.{" "}
              <L>{WRITE.openFull}</L> opens its own page.
            </li>
            <li>
              <L>{WRITE.findRelevantContext}</L> opens the assistant with this scene as the seed so you can preview
              suggested passages before adding them to Include.
            </li>
          </ul>
          <p>
            Character dossiers, worldbuilding, outlines, canon decisions and the other reference types can be linked or
            pinned. Links and pins are saved at once, do not create a new saved version of your text, and do not need the
            protection tick. Links are included in backups and in context exports; pins are included in backups as an
            ordered list per draft (or project-wide when there are no drafts). Adding or removing a link or pin is
            recorded in <L>{NAV.history}</L>.
          </p>
          <p>
            After you start an author rewrite, each draft has its own pin list. Switching the Write draft shows that
            draft&apos;s pins. Soft-trashing a pinned reference hides it from the list until restore; permanently
            deleting it removes the pin.
          </p>
          <h4>{WRITE.notes}</h4>
          <ul>
            <li>
              The tab lists the {RECORD_TYPE_LABELS.scene_note.toLowerCase()}s of this chapter or scene. Choose{" "}
              <L>{WRITE.editNote}</L> to change one, then <L>{WRITE.saveNote}</L>.
            </li>
            <li>
              Under <L>{WRITE.newNote}</L>, type a <L>{WRITE.noteTitle}</L> and the <L>{WRITE.noteText}</L>, then choose{" "}
              <L>{WRITE.addNote}</L>.
            </li>
          </ul>
          <p>
            Notes are records like any other: every save keeps the earlier versions, and a note can be protected. Each
            note also has its own page, reached from the record lists.
          </p>
          <h4>{WRITE.plot}</h4>
          <p>
            Lists Weave beats linked to this chapter or scene — the same stable beat IDs as Plan → Weave (freeform or
            plot grid), including story thread when set. Open a grid from a beat without leaving the manuscript
            identity. Linking or unlinking a beat on Weave updates this list after refresh; it never reorders the book.
          </p>
          <h4>{WRITE.proofread}</h4>
          <p>
            The optional AI proofreading, described in <See anchor="proofreading" />. Until the assistant is set up, the
            tab says so and checks nothing.
          </p>
        </Sub>

        <Sub id="panels-focus">
          <p>
            <L>{WRITE.layoutGroup}</L> is <L>{WRITE.modeDesk}</L>, <L>{WRITE.modeFocus}</L>, and{" "}
            <L>{WRITE.modeCompanion}</L>. The header, protection row, toolbar, and footer stay the same control, in the
            same order, when you switch. What changes is whether the chapter list is open, whether{" "}
            <L>{WRITE.besideManuscript}</L> is open, and how wide the text column is.
          </p>
          <ul>
            <li>
              <L>{WRITE.modeDesk}</L> shows the chapter list and hides the side panel. <L>{WRITE.hideNavigation}</L> and{" "}
              <L>{WRITE.showNavigation}</L> still fold that list, and the main menu still collapses and opens, on this
              page and the others.
            </li>
            <li>
              <L>{WRITE.modeCompanion}</L> hides the chapter list and shows <L>{WRITE.besideManuscript}</L>.{" "}
              <L>{WRITE.close}</L> returns to <L>{WRITE.modeDesk}</L>.
            </li>
            <li>
              <L>{WRITE.modeFocus}</L> hides the chapter list, the icon rail, and the side panel, and keeps the text in
              a centered column. Press <kbd>Esc</kbd>, choose <L>{WRITE.exitFocus}</L>, or press <kbd>Ctrl</kbd>+
              <kbd>Shift</kbd>+<kbd>F</kbd>. Your text, selection, and undo history stay as they were. The focus bar
              shows the save status and <L>{WRITE.prevInBook}</L> / <L>{WRITE.nextInBook}</L>.{" "}
              <L>{WRITE.bookNavHint}</L>
            </li>
            <li>
              To change a panel&apos;s width, drag the line at its edge. Or move to that line with <kbd>Tab</kbd> and
              use the left and right arrow keys (with <kbd>Shift</kbd> for bigger steps), or <kbd>Home</kbd> and{" "}
              <kbd>End</kbd> for the narrowest and widest.
            </li>
            <li>
              <L>{WRITE.splitView}</L> turns on a second chapter or scene beside the one you are editing, including a
              chapter from another draft in the same manuscript. Pick which document in the split pane.{" "}
              <L>{WRITE.splitDiff}</L> shows word changes between the text you are editing and the saved text beside
              it. The split pane is <L>{WRITE.splitReadOnly}</L>; choose <L>{WRITE.splitEditHere}</L> to open that
              document in the editor. If you have unsaved changes, the usual leave warning appears first.{" "}
              <L>{WRITE.preview}</L> shows the chapter as rendered Markdown beside the text box. The text box stays in
              place, so spelling, proofreading, and comments still use the same offsets. Typing <code>[[</code> or{" "}
              <code>@</code> offers reference titles; inserting one writes the title as ordinary text. You can also
              link that reference. On <L>{NAV.readBook}</L>, <L>{READ_BOOK.besideDrafts}</L> shows the zero draft and
              the author manuscript in two columns when both exist.
            </li>
            <li>
              In <L>{WRITE.modeFocus}</L>, <L>{WRITE.typewriterScroll}</L> keeps the insertion point partway down the
              screen while you type. That choice is remembered in the same layout cookie.
            </li>
            <li>
              This browser remembers the widths, the layout, and the open tab, in a small cookie. No text is stored in
              it.
            </li>
          </ul>
          <p>
            On a medium-width window, <L>{WRITE.modeCompanion}</L> opens the panel over the text. <L>{WRITE.close}</L>{" "}
            or <kbd>Esc</kbd> closes it; choose <L>{WRITE.modeCompanion}</L> again to bring it back. On a narrow window,
            the chapter list is in <L>{SHELL.openProjectMenu}</L>, and the toolbar wraps onto a second row.
          </p>
        </Sub>

        <Sub id="draft-comparison">
          <p>
            <L>{WRITE.splitView}</L> opens a second chapter or scene beside the one you are editing, including one from
            another draft of the same manuscript. <L>{WRITE.splitDiff}</L> marks word changes against the saved text
            beside it. That pane is <L>{WRITE.splitReadOnly}</L>. <L>{WRITE.splitEditHere}</L> opens it in the editor.
            On <L>{NAV.readBook}</L>, <L>{READ_BOOK.besideDrafts}</L> shows the zero draft and the author manuscript in
            two columns when both exist. Comparing drafts does not copy text and does not create a revision.
          </p>
        </Sub>

        <Sub id="local-recovery">
          <p>
            Unlocked chapters and scenes also autosave while you pause; protected records still need{" "}
            <L>{WRITE.save}</L> with the protection tick. Separately, while a chapter, scene, or reference is open, this
            browser keeps a local copy of unsaved title, text, and structured fields. After a reload,{" "}
            <L>{WRITE.recoverHeading}</L> offers <L>{WRITE.recoverRestore}</L> or <L>{WRITE.recoverDiscard}</L> when that
            copy differs from the saved record. {WRITE.recoverNote} The copy is not in a workspace backup. Closing the
            tab warns when the editor has unsaved changes. The browser&apos;s Back button does not.
          </p>
        </Sub>

        <Sub id="live-markdown">
          <p>
            The writing editor stores exact Markdown. Turn on <L>{WRITE.liveMarkdown}</L> to paint formatted prose while
            you type (markers hide except on the caret line). <L>{WRITE.preview}</L> is a separate rendered view; Live
            Markdown and Preview are exclusive so you are not looking at two copies of the same scene. Footnotes use{" "}
            <code>[^id]</code> in the text and <code>[^id]: note</code> on their own lines.
          </p>
          <p>
            Hover a known character or place name (including common name forms) for a short peek, then choose{" "}
            <L>{WRITE.codexPeekOpen}</L> to load that reference in the side panel (Companion / References).{" "}
            {WRITE.codexPeekOpenHint} <L>{WRITE.createReferenceFromSelection}</L> turns selected text into a draft
            reference and can link or pin it without changing the manuscript. <L>{WRITE.scrivenings}</L> (from Write
            project tools or a chapter header) opens a chapter and its scenes in one continuous scroll; each block keeps
            its own protection, revision, and autosave. <L>{WRITE.readAloud}</L> is in the editor toolbar — see{" "}
            <See anchor="named-snapshots" />.
          </p>
        </Sub>

        <Sub id="named-snapshots">
          <p>
            <L>{WRITE.takeSnapshot}</L> in the writing toolbar (also under More actions) names the current tip. Unsaved
            changes are saved as a new revision first — protected text still needs <L>{WRITE.enableEditing}</L> — then
            the label is stored on that revision. When the tip already matches the editor, only the name is written.
            <L>{WRITE.namedSnapshots}</L> under the text lists labelled revisions with links into{" "}
            <L>{RECORD.compareHeading}</L> so you can diff or restore without hunting History first. In{" "}
            <L>{RECORD.historyHeading}</L>, <L>{WRITE.nameSnapshot}</L> can still rename any existing revision without
            rewriting its title or text. Named labels travel in workspace backups when present. Compare pickers list
            snapshot names beside revision numbers.
          </p>
          <p>
            <L>{WRITE.readAloud}</L> in the editor toolbar uses this browser&apos;s speech voice on the current selection,
            or the whole document when nothing is selected. It does not call a server and does not save. If speech is
            already speaking, Story Loom waits briefly, then starts the new passage so a second click is not usually
            needed.
          </p>
        </Sub>
      </Section>

      <Section id="plan">
        <p>
          <L>{SHELL.plan}</L> keeps the existing <code>/plan</code> route. The page is a grid library:{" "}
          <L>{WEAVE.libraryLead}</L> <L>{WEAVE.searchGrids}</L> filters the list, and <L>{WEAVE.newGridAction}</L> opens the
          same create form. A scope with no grid offers <L>{WEAVE.createGridAction}</L> and selects that scope; nothing
          is created until you submit, and <L>{HOME.cancel}</L> closes the form. Saved grids show their scope and beat
          count, and <L>{WEAVE.openGridAction}</L> opens that grid. <L>{WEAVE.movingBeatsNote}</L>{" "}
          <L>{WEAVE.templates}</L>, <L>{ANALYZE.heading}</L>, <L>{WEAVE.buildFromDraft}</L>, <L>{WORLD.boards}</L>, and{" "}
          <L>{WORLD.maps}</L> are links only. Opening this page does not send a model request or change the manuscript.{" "}
          The header shows the cover, the series when one is set, the book title, and a short description.{" "}
          <L>{ONBOARDING.gettingStarted}</L> is in that header and uses the same guided tasks. Dismissing them leaves
          the link in place and does not reopen the tasks. Write, World, and Assistant use the same header. The second project column is hidden here and on{" "}
          <code>/plan/weave</code>, which is the same library. Chapter outlines and story architecture are under{" "}
          <L>{WEAVE.planningReferences}</L>.
        </p>

        <Sub id="plan-weave">
          <p>
            Create separate <L>{WEAVE.viewOriginal}</L>, <L>{WEAVE.viewZeroDraft}</L>, and{" "}
            <L>{WEAVE.viewAuthorRewrite}</L> grids. <L>{WEAVE.viewOriginal}</L> is the intended story structure.{" "}
            <L>{WEAVE.viewZeroDraft}</L> maps what the zero draft contains. <L>{WEAVE.viewAuthorRewrite}</L> holds
            decisions for the author&apos;s rewrite. Add beats, link each beat to an existing chapter or scene, and cite
            World records with <L>{REFERENCE_PICKER.open}</L>. That dialog lists records available to this book,
            including a series-shared reference whose home is another confirmed member. A standalone book lists this
            book&apos;s records only. Glossary terms stay on <L>{GLOSSARY.heading}</L> and are not listed or cited on
            Weave. The citation stores the record id. Decisions include <L>{WEAVE.decisionKeep}</L>, <L>{WEAVE.decisionCut}</L>,{" "}
            <L>{WEAVE.decisionMove}</L>, <L>{WEAVE.decisionCombine}</L>, and <L>{WEAVE.decisionRebuild}</L>.
          </p>
          <p>
            Every book Weave grid includes <L>{WEAVE.planInspectionHeading}</L>. It is read-only.{" "}
            <L>{WEAVE.viewOriginal}</L> stays the intended plan. Manuscript links are the mapping, including extra
            placements on the same beat. Selected-draft evidence is a passage pinned to a saved revision of a chapter
            or scene on the Write draft you have selected. A zero-draft map and an author rewrite plan stay separate
            grids and are not copied onto the original plan. <L>{WEAVE.planInspectionProgress}</L> counts mapped
            original-plan beats, unmapped beats, open setup→payoff links, and planned events. Those counts do not
            approve canon, write prose, or close a link. Manuscript order, series order, story chronology, knowledge
            chronology, and planned revelation stay separate, and this inspection does not infer one from another.
          </p>
          <p>
            Each grid has two layouts. <L>{WEAVE.layoutFreeform}</L> is the original drag canvas: repositioning a beat
            never changes book order or a scene&apos;s chapter (see <See anchor="book-order" />).{" "}
            <L>{WEAVE.layoutPlotGrid}</L> shows scenes as rows grouped by collapsible chapters (for the current writing
            draft; chapter-only projects show chapter rows) and editable story-thread columns. Multiple beats can share
            a cell; blank cells stay valid and can receive a beat inline (subtle on desktop hover/focus; always
            available by keyboard Enter and on touch). Drag a beat onto another cell or the Unplaced tray to move it;
            drop position sets order within a cell. Sticky scene labels and thread headers stay visible while you
            scroll. A beat linked to the rewrite pair of a visible row stays on that row, marked{" "}
            <L>{WEAVE.otherDraftBeat}</L>, and cannot be dragged, so the stored link is not moved onto this draft.
            The collapsible Unplaced beats tray holds beats with no scene link, or a link that is neither this draft
            nor its rewrite pair. <L>{WEAVE.filterLinks}</L> keeps beats that cite a character dossier, cite a place, or
            carry a <L>{WEAVE.filterPov}</L> saved on the linked scene. <L>{WEAVE.filterPovAny}</L> shows every beat
            that has one; choosing a name keeps that name. <L>{WEAVE.filterStatus}</L> uses the linked scene&apos;s draft
            status; <L>{WEAVE.filterContinuity}</L> keeps beats whose linked manuscript has open Story Health findings (or
            none). Beat cards show setup/payoff, World cites, draft status, and open continuity counts without writing.
            <L>{WEAVE.seriesPanelToggle}</L> lists beats from confirmed sibling books in this series (read-only; open
            that book&apos;s grid to edit). A standalone book does not list beats from other books. One toolbar sits
            above the grid: Grid / Freeform, Threads visibility, decision filter,{" "}
            <L>{WEAVE.filterLinks}</L>, status and continuity filters, density, orientation, zoom, and gold{" "}
            <L>{WEAVE.addBeatPrimary}</L>.{" "}
            <L>{WEAVE.orientation}</L> starts as <L>{WEAVE.orientationScenesRows}</L>.{" "}
            <L>{WEAVE.orientationThreadsRows}</L> swaps the same beats so threads are rows and scenes are columns.
            Changing orientation stays in this session. It does not reorder the manuscript, rewrite beat placement, or
            save a preference. <L>{WEAVE.zoomIn}</L>, <L>{WEAVE.zoomOut}</L>, and <L>{WEAVE.zoomReset}</L> change the
            plot grid or freeform canvas for this session only. Compact scope chips show the project name as plain text; book switches among series siblings when more than
            one exists; plan switches the Write draft when drafts exist. On narrow screens the grid becomes a
            single-thread scene list. Switching layout keeps freeform positions and never reorders the manuscript — use
            Book order on Write for that. <L>{WEAVE.openSceneInWrite}</L> opens the linked scene; Write&apos;s{" "}
            <L>{WRITE.plot}</L> tab shows the same beats.
          </p>
          <p>
            Soft-trashed linked records, and citations that are no longer available to this book, stay on the beat as
            unavailable until the citation is removed or the record is available again. Selecting a
            beat opens the shared context rail with thread, scene, note, setup/payoff links,{" "}
            <L>{WEAVE.openSceneInWrite}</L>, and <L>{WEAVE.compareZeroDraft}</L> when the linked rewrite scene has pinned
            Zero-draft sources (a chooser appears when several are pinned). On the freeform canvas, filter by decision,
            use <L>{WEAVE.fitSelection}</L> / <L>{WEAVE.fitAll}</L>, <L>{WEAVE.zoomIn}</L>, <L>{WEAVE.zoomOut}</L>, or{" "}
            <L>{WEAVE.zoomReset}</L>, and move between beats with the arrow keys. Fit selection and Fit all stay
            available. Zoom does not persist. Setup→payoff
            links draw as lines between the beat cards, with an arrow toward the payoff. Moving a beat moves its line and
            does not change the link or the manuscript. On the plot grid, arrow keys move between cells; Shift+Arrow moves
            the selected beat into the neighbouring cell; Enter selects or adds in a blank cell; drag relocates beats
            without changing book order. When threads are rows, Left and Right follow scenes and Up and Down follow
            threads. Create scene from beat still goes through the usual manuscript create path.
            Unsaved title and notes stay across refreshes and draft switches on this grid. Older projects open in freeform
            with their existing canvas intact.
          </p>
        </Sub>

        <Sub id="plan-character-world">
          <p>
            <L>{WEAVE.characterWorldInspectionHeading}</L> on Plan is read-only. It inspects series plans, arcs,
            book plans, milestones, and planned state already stored on ordinary character dossiers, including stored
            Weave beat links. Planned arcs, planned and AI-suggested milestones, and planned state are labeled{" "}
            <L>{WEAVE.characterWorldIntention}</L>. An approved series plan stays intention on this page. It is not
            shown as established character state. Book plans name the stored book title when this inspection already
            has one; otherwise they keep the stored project identifier. Assistant, export, and profile
            established-state labels are unchanged.
          </p>
          <p>
            From a character plan, a milestone that stores a <code>weaveBeatId</code> opens that beat. On a Weave grid,{" "}
            <L>{WEAVE.characterWorldBeatMilestonesHeading}</L> lists milestones linked to that grid&apos;s beats. Variant
            dossiers are omitted. This inspection does not write knowledge, apply knowledge-aware filtering, or promote
            canon.
          </p>
          <p>
            The same page lists World records available to this book and planned Living World Profile history, labeled{" "}
            <L>{WEAVE.characterWorldPlannedUntilRealized}</L>. Series-scoped field history is visible from a sibling
            book. Book-scoped planned or realized history stays on the book that stored it. Realized character state
            is approved, unplanned, and not superseded. Draft and superseded unplanned rows stay distinct and keep
            their stored approval. Planned story events stay identifiable as planned. Maps and boards stay their own
            canvases. Opening the page does not change World records or manuscript prose.
          </p>
        </Sub>

        <Sub id="weave-build-from-draft">
          <p>
            <L>{WEAVE.buildFromDraft}</L> (Plan → Weave) uses the same optional assistant connection as discussion and
            proofreading. Choose a manuscript draft, optional chapter range, and a destination grid (new or existing).
            For an Author rewrite plan you may analyze pinned Zero-draft revisions instead of blank rewrite pages.
          </p>
          <p>
            The model proposes story threads, concise chapter/scene summaries (with optional goal / change / forward
            fields), optional scene-boundary suggestions for review only, and beats that each quote an exact source
            passage. It never rewrites manuscript prose and never splits chapters into scenes automatically. Preview
            suggestions beside the existing grid; <L>{WEAVE.buildAccept}</L>, <L>{WEAVE.buildSkip}</L>, or match a
            suggestion to an existing thread or beat. <L>{WEAVE.buildApplyAccepted}</L> writes Weave threads and beats
            only, in one transaction, with stale-source checks. Retrying an apply reuses stable suggestion identities so
            duplicates are not created. Applied grids remain in workspace backups like any other Weave content; build
            runs themselves are local review state.
          </p>
        </Sub>

        <Sub id="analyze-chapter">
          <p>
            <L>{ANALYZE.heading}</L> (Plan) starts with manuscript counts for the Zero draft, the Author manuscript, and
            any legacy chapters that have no draft. Choose one Zero-draft chapter, pin one of its revisions, and choose
            which categories to ask for. Showing the request does not send it. Sending is a separate button, and the
            pin is checked again at that moment. Author-manuscript pages and legacy chapters are counted and are not
            analyzed. Category choices are remembered in this browser and do not change a run you already saved.
          </p>
          <p>
            What leaves the app is the application instructions, the user message, the catalogs you can expand before
            sending (character titles, place titles, accepted fact statements with how many passages are pinned,
            story-event titles with their time text, and plot beats already linked to this chapter), and the full text
            of this pinned chapter, including the saved text of its linked scenes in book order. A quotation in a
            linked scene is checked against that scene and, if you apply it, is pinned to the scene rather than copied
            into the chapter. Other chapters&apos; prose is not included. Your Correct / Needs editing /
            Unsupported / Duplicate marks stay in the app. They are not sent, and they do not change canon.
          </p>
          <p>
            The preflight shows the character count of that request, an estimated input-token figure, the configured
            output-token allowance, and how much of the hourly and monthly allowance is left. A character count is not
            a token count, and the estimate is not a price. Chapter analysis uses its own output allowance (8,000
            tokens unless you set <L>ASSISTANT_ANALYSIS_OUTPUT_TOKENS</L>). Discussion and proofreading stay at their
            own output limit. All of them share the hourly request limit and the monthly token cap.
          </p>
          <p>
            Passage verified means the quotation is in the pinned revision at the offsets shown. It does not mean the
            interpretation is right. You still judge whether a mention is physical presence, whether presence is
            knowledge, whether the reader learning something is a character learning it, whether a revealed event
            happened in this chapter, and whether a plan or a line of dialogue is an established fact. Uncertain
            readings stay marked. A new fact stays pending. A new character or place stays a draft. A suggested beat
            stays planning. Zero-draft evidence does not become Author-manuscript evidence.
          </p>
          <p>
            If the same quotation appears more than once, the suggestion has to say which occurrence. The first match
            is not used silently. A chronology suggestion has to name both events in the quotation and say which is
            earlier. Words such as later, on their own, do not create an order, and chapter order does not either. An
            order that would contradict constraints already stored is refused, and that apply writes nothing.
          </p>
          <p>
            Review is grouped by passage. Open a suggestion to see a little of the surrounding text. Each one shows
            what the passage says, what the analysis proposes, the existing record or New record, the uncertainty, and
            what accepting it will change. <L>{ANALYZE.reviewIntro}</L> An info icon on the same line as{" "}
            <L>{ANALYZE.save}</L> and <L>{ANALYZE.assessment}</L> opens a short explanation. <L>{ANALYZE.save}</L> is Use
            existing, Edit
            suggestion, Create new, or Skip, and nothing is preselected. Use existing links a record already in the
            project. Edit suggestion changes the proposed details before saving and does not edit the manuscript.
            Create new adds the proposed item: a new reference record starts as a draft, and a new fact starts pending.
            A story event, a reader reveal, a planning beat, or an earlier/later order is that kind of record, not a
            new reference document. Skip leaves the suggestion out of the changes you apply.{" "}
            <L>{ANALYZE.assessment}</L> is separate. Correct, Needs editing, Unsupported, and Duplicate describe the
            original suggestion. A rating does not select a change, and editing a suggestion does not turn its rating
            into Correct. Using an existing record is not automatically a duplicate: new passage evidence on an
            existing fact can still be useful.
          </p>
          <p>
            When more than one record matches, choose which one. If a selected item depends on one you skipped, the
            page says what to resolve, and Apply will not create that dependency for you. Before Apply,{" "}
            <L>{ANALYZE.writes}</L> lists the records, links, evidence, events, and beats that this selection will
            write. <L>{ANALYZE.ratingsHeading}</L> are counted beside that list and are not part of it. A rating alone
            does not make Apply write story information.
          </p>
          <p>
            A response that stops early, is refused, or does not match the format has no suggestions and cannot be
            applied. The page says so in plain language and offers Try this chapter again. That link does not send a
            new request. Nothing is written to the manuscript. Applying checks the pin and the target records again,
            writes the selection in one step, and a repeat of the same selection does not create a second copy.
            Skipped suggestions stay available. The chapter text, its current revision, and book order stay as they
            were.
          </p>
        </Sub>

        <Sub id="weave-setup-payoff">
          <p>
            <L>{WEAVE.setupPayoff}</L> links an earlier setup beat to a later payoff. Cross-book links need confirmed
            shared series membership so you can work backward from a reveal in a later member book to a plant in an
            earlier one. A leftover series name does not authorize a cross-book link. A standalone book keeps setup and
            payoff in that book. Moving beats does not create or change these links.
          </p>
        </Sub>

        <Sub id="weave-templates">
          <p>
            Once a grid is stable, <L>{WEAVE.saveGridAsTemplate}</L> (or <L>{WEAVE.newTemplate}</L>) stores an editable
            beat layout. <L>{WEAVE.applyTemplate}</L> creates an independent Weave grid copy; later template edits do not
            change that copy.
          </p>
          <p>
            <L>{WEAVE.structuresHeading}</L> on Plan adopts one or more starters (for example{" "}
            <L>{WEAVE.presetSaveTheCat}</L>, <L>{WEAVE.presetHeroinesJourneyMurdock}</L>,{" "}
            <L>{WEAVE.presetHeroinesJourneyCarriger}</L>, <L>{WEAVE.presetMystery}</L>) onto a new or existing plan. Each
            adoption is an independent copy with source id, version, and attribution; later starter edits do not
            overwrite it. Murdock and Carriger are separate frameworks — do not blend their stage labels with the
            Hero&apos;s Journey. Framework stage names and guidance stay on the structure; your story ideas are separate
            and may link to several stages. Sharing an idea shares its description — unlink or make an independent copy
            when you need a private version. <L>{WEAVE.customStructureHeading}</L> adds author-defined ordered stages with
            optional section groups. Removing a structure clears stage links only; story ideas and manuscript records
            stay. Existing plans keep their current default view; new structure-based plans open on{" "}
            <L>{WEAVE.surfaceBeatSheet}</L>. The same plan also offers <L>{WEAVE.surfaceStoryGrid}</L>,{" "}
            <L>{WEAVE.surfaceChapterGrid}</L>, <L>{WEAVE.surfaceFreeform}</L>, and <L>{WEAVE.layoutOutline}</L>.{" "}
            <L>{WEAVE.layoutOutline}</L> is a read-only hierarchy of the same beat identities already on Beat sheet, Story
            grid, Chapter grid, and Freeform. It groups those beats by adopted structures, story threads, planning
            moments, and manuscript placements already stored on the plan. Sections expand and collapse from the keyboard.
            Opening a beat returns to the current plan view for that beat. Linked chapters and scenes open the existing
            record pages. Outline does not create, edit, reorder, or delete beats, and switching to Outline does not
            reorder the manuscript, series, or chronology. Outline stays in this session and is not saved as the plan
            view. <L>{WEAVE.breakdownExport}</L> lists
            Stage, your description, linked chapters/scenes (or <L>{WEAVE.breakdownNotLinked}</L>), and notes — it never
            invents page numbers. Jessica Brody&apos;s chapter-breakdown PDF is a reference for that readable layout only,
            not sample fiction to import.
          </p>
          <p>
            <L>{WEAVE.presetHeading}</L> on Plan and on <L>{WEAVE.templates}</L> still include <L>{WEAVE.presetThreeAct}</L>,{" "}
            <L>{WEAVE.presetSaveTheCat}</L>, <L>{WEAVE.presetHerosJourney}</L>,{" "}
            <L>{WEAVE.presetHeroinesJourneyMurdock}</L>, <L>{WEAVE.presetHeroinesJourneyCarriger}</L>,{" "}
            <L>{WEAVE.presetSevenPoint}</L>, <L>{WEAVE.presetRomance}</L>, and <L>{WEAVE.presetMystery}</L>.{" "}
            <L>{WEAVE.presetStartGrid}</L> opens a plot grid with that sheet&apos;s threads, beats, and setup→payoff
            links. <L>{WEAVE.presetSaveTemplate}</L> copies the same beats into a template you can edit. A beat&apos;s
            column is stored as a first line beginning with <L>{WEAVE.presetThreadPrefix}</L>; applying the template
            creates those threads and removes that line from the notes. The starter itself does not change when you edit
            the copy. Old beat prose is never reinterpreted as framework guidance.
          </p>
          <p>
            <L>{WEAVE.createSceneFromBeat}</L> is on a beat that is not yet linked to a chapter or scene. Choose a{" "}
            <L>{WEAVE.createSceneChapter}</L>. Story Loom adds a protected scene there, copies the beat notes into the
            synopsis, links each cited World record that this book can already link on a manuscript, and points the beat
            at the new scene. A series-shared citation whose home is another book stays on the beat and is not copied
            onto the scene. The scene body stays empty. This does not reorder the book (see <See anchor="book-order" />).
          </p>
          <p>
            Weave grids, story threads, planning moments, adopted structures, stage↔idea links, beats (including thread
            associations), setup→payoff links and templates are included in workspace backups. Older backups without
            those optional fields restore as before (freeform or chapter grid defaults; no silent structure adoption).
          </p>
        </Sub>
      </Section>

      <Section id="world">
        <Sub id="world-glossary">
          <p>
            <L>{GLOSSARY.heading}</L> is the structured term register. Open it from World. Each term keeps a stable
            identity, a canonical form, a definition, accepted alternatives, optional pronunciation, usage and dialogue
            examples, categories, professional, cultural, and regional associations, World citations, canon status, and
            author-only, restricted, or public visibility. New terms start as drafts and author-only. Approval is an
            explicit choice and needs a definition. Search finds the canonical form, alternatives, and definition.
            Alphabetical navigation lists terms by canonical form. Book-scoped terms stay in this book. Series-scoped
            terms are readable in a confirmed sibling book and edited in the home book. Citations use available World
            records; a missing citation stays unresolved.
          </p>
          <p>
            Glossary terms are not <L>{REFERENCE_FORM.typeRules}</L> documents, and they are not spelling-dictionary
            words. Creating a term does not add a dictionary entry. Generic reference forms, Markdown import, reference
            copy, assistant proposals, and new manuscript links do not create or attach glossary terms. The beta-reader
            approved-reference appendix still omits glossary terms.
          </p>
        </Sub>
        <p>
          <L>{SHELL.world}</L> holds the project&apos;s reference documents of these types:{" "}
          {WORLD_TYPES.filter((t) => t !== "glossary_term")
            .map((t) => RECORD_TYPE_LABELS[t])
            .join(", ")}. Glossary terms live on <L>{GLOSSARY.heading}</L>, not as hub document types. The World page is a hub: thematic categories
          (see <See anchor="world-taxonomy" />), search, recently opened and recently updated references, Cards or List
          discovery (see <See anchor="world-listing" />), <L>{WORLD.collectionsMenu}</L> (see{" "}
          <See anchor="world-collections" />), and{" "}
          <L>{WORLD.toolsAndSpaces}</L> for maps, boards, timeline, calendar, relationships, and the name
          generator. Opening a page does not change records. <L>{WORLD.organizeReferences}</L> opens an author-reviewed
          bulk classifier (see <See anchor="world-organize" />).           <L>{WORLD.newReference}</L> opens one form: title, any
          World hub document type except glossary terms, optional Book/Series scope, World Hub classification, an optional Worldbuilding kind,
          a profile definition when one is available, optional starting headings that are added only after you confirm
          a preview, writing, and optional details. Info icons beside document type, kind, where this applies, Hub
          classification, profile definition, starting headings, and canon status explain what each choice changes.
          Document type is how the reference is stored. Hub categories are optional discovery labels and do not change
          that type. Starting headings are an outline in the writing and do not set document type or kind. A Character
          reference stores name, aliases, and role in Details. Choosing a Worldbuilding kind lists that kind&apos;s
          fields there too. Saving uses the existing record revision. Filtered lists show type, classification badges,
          canon status, saved version, and protection. Under <L>{WORLD.boards}</L> you can place references, images and
          freeform notes on a focused board (see <See anchor="world-boards" />). Under <L>{WORLD.maps}</L> you can create
          a map from an uploaded image or an existing reference image (see <See anchor="world-maps" />).{" "}
          <L>{WORLD.storyTimeline}</L> lists events in an order you set, separate from the manuscript (see{" "}
          <See anchor="story-events" />). Plot grids stay under <L>{SHELL.plan}</L>.
        </p>
        <p>
          <L>{WORLD.importReferences}</L> opens <L>{NAV.importMarkdown}</L> (see <See anchor="importing" />).{" "}
          <L>{WORLD.exportForChatGpt}</L> opens <L>{NAV.exportContext}</L> with the documents you were looking at
          already ticked: one document from its page, a category from that category, or every World document from the
          World page. You see <em>{EXPORT.preselected("N")}</em>. Tick or untick anything before generating. See{" "}
          <See anchor="chatgpt" />.
        </p>
        <p>
          <L>{WORLD.exportPdf}</L> on the World page opens <L>{NAV.exportPdf}</L> with the active World Hub collection or
          taxonomy filters (category, subcategory, tag, custom kind, unclassified), or every World document when none are
          set. <L>{WORLD.downloadPdf}</L> on a document&apos;s page downloads a PDF of that document straight away. See{" "}
          <See anchor="pdf-export" />.
        </p>

        <Sub id="world-boards">
          <p>
            <L>{WORLD.boards}</L> opens the board list for this project. The project column links to Boards; each board
            title stays on that page. A project can have none; creating the
            first board does not change existing records. Choose <L>{WORLD.newBoard}</L> with{" "}
            <L>{WORLD.templateBlank}</L> ({WORLD.templateBlankHint}) or <L>{WORLD.templateGeography}</L> (
            {WORLD.templateGeographyHint}). An empty board offers <L>{WORLD.addRecordCard}</L>,{" "}
            <L>{WORLD.addImageCard}</L>, and <L>{WORLD.writeNote}</L>. <L>{WORLD.writeNote}</L> adds a board note and
            does not need a World reference. <L>{WORLD.addImageCard}</L> uses an image already stored on a reference.
          </p>
          <ul>
            <li>
              Add a reference, an image from a reference, or <L>{WORLD.writeNote}</L>. A board note is not a World
              reference document, and it is not turned into one. <L>{WORLD.boardToolSelect}</L> chooses a card. Drag the
              card&apos;s move handle to reposition it; a click, selecting the text, or editing the note does not. The
              position is stored on that board only and does not change the reference. An unsaved note asks before you
              leave the board. <L>{WORLD.boardToolPan}</L>{" "}
              scrolls the board. <L>{WORLD.boardLockLayout}</L> stops moving and resizing. Escape during a move puts the
              card back before anything is saved.
            </li>
            <li>
              The same record can appear on several boards. Selecting a reference or image card keeps you on the board
              and shows a short summary in the rail: title, type, kind when one is set, and the lead.{" "}
              <L>{WORLD.openReference}</L> and <L>{REFERENCE_FORM.editReference}</L> open the full record and return to
              this board, the selected card, the filter, and Canvas or List. <L>{WORLD.linkScene}</L> assigns a chapter
              or scene you choose. A protected reference asks you to confirm. Manuscript text is not changed. The
              record&apos;s own page still holds sections, images, relationships, and established facts. The rail still
              collapses, resizes, and overlays on a narrow window. Filter by card kind and by World Hub category /
              subcategory (the same primary and secondary memberships as the References hub).{" "}
              <L>{WORLD.boardTaxonomyFilterHint}</L>{" "}
              <L>{WORLD.boardViewCanvas}</L> and <L>{WORLD.boardViewList}</L> show the same cards, filter, and
              selection. The list count says when the filter is hiding cards, and each row can inspect, open, or edit.{" "}
              <L>{WORLD.clearFilters}</L> restores every card and its saved position. Arrow keys move between visible
              cards. <L>{WORLD.addCardMenu}</L> searches references by title and category before placing them; a shared
              result keeps the original record id. Renaming, deleting, and <L>{WORLD.askAboutBoard}</L> stay as
              explicit actions on that toolbar. Asking does not send the board on its own. The canvas uses the remaining
              height, and the inspector scrolls on its own. Unsaved note title and body stay when you select another
              card, switch between Canvas and List, or the board refreshes after another card save.
            </li>
            <li>
              <L>{WORLD.removeCard}</L> removes the card from that board only; the source record or image is unchanged.
            </li>
          </ul>
          <p>
            Boards and cards are included in workspace backups. Older backups that omit them restore with no boards.
            The current filter and Canvas or List choice are remembered in this browser tab. Named camera views are not
            stored. <L>{WORLD.boardPositionX}</L> and <L>{WORLD.boardPositionY}</L> save a card&apos;s position when the
            layout is unlocked. They do not change the reference.
          </p>
          <p>
            <L>{WORLD.askAboutBoard}</L> previews the linked records and their sections, then opens the assistant with
            those records included. Any proposed updates still go through the usual Review and Apply flow (see{" "}
            <See anchor="assistant-proposals" />
            ).
          </p>
        </Sub>

        <Sub id="established-in">
          <p>
            On a reference page, the <L>{REFERENCE_FORM.tabEstablished}</L> tab links facts to exact manuscript or plan
            passages at a saved revision. Planned material, zero-draft evidence, and author-rewrite evidence stay
            distinct. Offering extracted facts creates pending items you can accept or dismiss — nothing is accepted
            until you review it.
          </p>
          <ul>
            <li>
              Linking a passage stores the source revision, offsets, and excerpt. If that source is edited later, the
              evidence is flagged for recheck.
            </li>
            <li>
              On a character dossier, <L>{WORLD.characterKnowledgeCheck}</L> is a heuristic: it scans a chosen draft and
              chapter or scene for the character&apos;s names, lists the passages checked (the first 40 when there are
              more), and compares accepted facts against every name match by linked evidence and/or keyword overlap.
              That is not proof the character &ldquo;knows&rdquo; a fact. Results split linked evidence from keyword-only
              matches.
            </li>
            <li>
              <L>{WORLD.earlierSceneTracing}</L> (next increment): walk prior scenes in draft order with cited passages and
              uncertainty. Not available yet — {WORLD.earlierSceneTracingNote}
            </li>
          </ul>
          <p>Established facts and evidence are included in workspace backups. Older backups that omit them restore with none.</p>
        </Sub>

        <Sub id="world-maps">
          <p>
            <L>{WORLD.maps}</L> opens your atlas of map cards (or a compact list). Search by map title or linked
            reference, filter by optional map type, and sort by updated, created, or name.{" "}
            <L>{WORLD.mapsNewButton}</L> and the <L>{WORLD.mapsAddTile}</L> tile open a create dialog—there is no
            permanent create form on the page. Choose <L>{WORLD.mapSourceUpload}</L> or{" "}
            <L>{WORLD.mapSourceExisting}</L>. An upload uses <L>{WORLD.mapSaveWithReference}</L>:{" "}
            <L>{WORLD.mapUseExistingReference}</L>, including the protection tick when that reference is protected, or{" "}
            <L>{WORLD.mapCreateNewReference}</L>. A new reference asks for its title, document type, and{" "}
            <L>{REFERENCE_FORM.canonStatus}</L>. Optional <L>{WORLD.mapClassification}</L> (world, region, city, and so
            on) is never inferred from the title. It does not set a worldbuilding kind, and it is not approved unless
            you choose approved. {WORLD.mapReferenceStoresImage} <L>{WORLD.createMap}</L> is the button when the image
            already has a reference. <L>{WORLD.createReferenceAndMap}</L> is the button when you are creating both.{" "}
            <L>{REFERENCE_FORM.cancel}</L> creates nothing. A failure keeps the values you entered and does not leave
            the new reference or image behind. Deleting a map from the card menu keeps the reference and its image.
            Marker positions are fractions of the image width and height (0–1), so they stay aligned when the map is
            resized.
          </p>
          <ul>
            <li>
              A marker can link a reference, another map, or both. Selecting a marker stays on the map. The rail shows a
              short summary, <L>{WORLD.openReference}</L>, <L>{REFERENCE_FORM.editReference}</L>, chapters and scenes
              already assigned, and <L>{WORLD.linkScene}</L>. Planned events stay on the map rail. Opening the reference
              and coming back restores this map, the marker, the search, hidden layers, zoom, and the map path. A
              missing marker or a deleted map is said on the page.{" "}
              <L>{WORLD.openDetailedMap}</L> and <L>{WORLD.mapDrillIn}</L> open a linked detailed map and keep a{" "}
              <L>{WORLD.mapBreadcrumb}</L> trail you can follow back with the shared breadcrumbs. Use{" "}
              <L>{WORLD.mapLinkDetailMap}</L> in the inspector to link one. The same place can appear on several maps.
            </li>
            <li>
              <L>{WORLD.mapModeBrowse}</L> pans and zooms without moving markers. <L>{WORLD.mapModeEdit}</L> opens on{" "}
              <L>{WORLD.mapToolSelect}</L>. The other tools are <L>{WORLD.mapToolPin}</L>, <L>{WORLD.markerKindRoute}</L>,{" "}
              <L>{WORLD.markerKindArea}</L>, and <L>{WORLD.markerKindLabel}</L>. A drawing tool is not carried over from
              another map. Select drags a point or label only after the pointer moves; a click only selects it.{" "}
              <L>{WORLD.mapToolPin}</L> places one pin and returns to Select unless <L>{WORLD.mapKeepPlacing}</L> is
              ticked. A route is an ordered path. An area is a closed boundary. A label is text at one position. While
              a route, area, or label is being drawn, a short instruction sits above the map and the point list sits in
              the inspector. Enter, or <L>{WORLD.mapFinishDrawing}</L>, finishes a valid drawing and leaves it unsaved.
              Escape, or <L>{WORLD.drawCancel}</L>, drops that drawing. A drawing that is not saved asks before you leave
              the map. Neither key is taken while you are typing in a
              field. <L>{WORLD.mapSaveRoute}</L>, <L>{WORLD.mapSaveArea}</L>, and <L>{WORLD.mapSaveLabel}</L> are the
              writes. If the marker was saved again after you started, the write is refused, the stored shape stays as
              it was, and the draft you were editing stays on screen. The marker list and the point fields (
              <L>{WORLD.drawPointX}</L>, <L>{WORLD.drawPointY}</L>, <L>{WORLD.drawMoveEarlier}</L>,{" "}
              <L>{WORLD.drawMoveLater}</L>) select and edit a shape without the pointer. Each marker can still link a
              World reference. Freehand drawing is not part of this screen. Positions are not travel time.{" "}
              <L>{WORLD.mapMeasure}</L> and <L>{WORLD.mapRouteLength}</L> estimate a distance from the scale bar you
              set, and the result is labelled <L>{WORLD.mapMeasureDerived}</L>. After a distance is shown, travel-time
              presets (walking, horse, wagon, ship, or custom speed) give a read-only estimate such as{" "}
              <L>{WORLD.mapTravelEstimate("~3 h", "walking")}</L>; nothing is saved as canon. Optional{" "}
              <L>{WORLD.mapPinFilter}</L> dims markers that have no story event or scene location in the chosen era,
              draft, or book, and can also filter by World Hub category / subcategory.{" "}
              <L>{WORLD.mapPinFilterTaxonomyHint}</L> Marker and place pickers search by title and category; a shared
              reference stays linked to its original id. <L>{WORLD.clearFilters}</L> restores the full map without
              moving pins.
            </li>
            <li>
              Each map has author-defined <L>{WORLD.mapLayers}</L>. Older maps open with the former four groups as
              default layer names. In <L>{WORLD.mapModeEdit}</L> you can rename layers, add more (up to sixteen), and
              save them. <L>{WORLD.mapLayers}</L> and <L>{WORLD.pinList}</L> open from the one map toolbar. The
              canvas uses the remaining height, and those lists plus the inspector scroll on their own. The legend
              toggles which layers show on the map and lists how many markers are on each layer. Markers hidden by a
              layer are counted under the map, where <L>{WORLD.mapLayersShowAll}</L> shows them again.{" "}
              <L>{WORLD.mapLayersHideAll}</L> and <L>{WORLD.mapLayerPreset("Places")}</L>{" "}
              switch a whole preset at once. New markers use the
              layer you pick in the inspector.
            </li>
            <li>
              An optional labelled <L>{WORLD.mapScale}</L> bar sits on the image. You write the caption and how wide the
              bar is as a percent of the image. <L>{WORLD.mapMeasure}</L> uses two clicks, and a route shows{" "}
              <L>{WORLD.mapRouteLength}</L>. Both say <L>{WORLD.mapMeasureDerived}</L>. A caption needs a number at the
              start, such as 10 miles, or the distance stays blank. See <L>{WORLD.geometryNote}</L>.{" "}
              <L>{WORLD.mapExportSvg}</L> and <L>{WORLD.mapExportPng}</L> download the markers that are currently
              visible, including the scale caption. The export does not change the map.
            </li>
            <li>
              <L>{WORLD.mapGeography}</L> lists places linked by part_of (see <See anchor="place-relations" />).{" "}
              <L>{WORLD.showOnMap}</L> selects a marker when that place is pinned on this map.
            </li>
            <li>
              The marker list can be searched and moved with the keyboard. Arrow keys stay on the list. Enter on{" "}
              <L>{WORLD.openSceneInWrite}</L>, <L>{WORLD.openChapterInWrite}</L>, or another link follows that link.
              Selecting a marker opens the same inspector a
              board card uses when it links a reference. When that reference has scene locations, the rail lists the
              chapters and scenes in manuscript order. Filter them by draft and book. <L>{WORLD.openSceneInWrite}</L>{" "}
              and <L>{WORLD.openChapterInWrite}</L> open the page in Write. See <See anchor="scene-locations" />.
            </li>
            <li>
              <L>{WORLD.removePin}</L> removes the marker from that map only. Moving a marker never creates or changes a
              place relationship (see <See anchor="place-relations" />).
            </li>
            <li>
              Soft-trashing the image&apos;s host record hides the map until restore. Soft-trashing a linked reference
              keeps the marker and marks it unavailable. A missing or trashed detailed map stays on the marker with{" "}
              <L>{WORLD.openDetailedMap}</L> disabled. Permanently deleting the image deletes maps that used it;
              permanently deleting a linked record removes markers that point at that record.
            </li>
          </ul>
          <p>
            Maps and markers are included in workspace backups. Older backups that omit maps restore with none. Older
            backups that have pins but omit the newer marker fields restore those pins as Places, still linked to the
            same records, at the same positions. A backup that omits route, area, or label geometry restores those
            markers as point pins. Point pins in a new backup omit the geometry fields, so an older copy of the app can
            still read a map that has only points. A backup that includes a route or an area will not restore on an
            older copy that does not know those fields. Backups that omit <L>{WORLD.mapLayers}</L> or map scale fields
            restore with default layer names and no scale bar.
          </p>
        </Sub>

        <Sub id="scene-locations">
          <p>
            A <L>{WRITE.sceneLocations}</L> is a place you assign to a chapter or scene. Assign it from the{" "}
            <L>{WRITE.references}</L> tab in Write with <L>{WRITE.assignLocation}</L>. One of those places can be the{" "}
            <L>{WRITE.primaryLocation}</L>. You can assign more than one. This is not a mention in the prose, not a{" "}
            <L>{WRITE.linkedReferences}</L> link, and not an established fact or a planned event (see{" "}
            <See anchor="established-in" />). Story dates stay unknown unless you write them in the text. The list on a
            map uses manuscript order, not a story calendar.
          </p>
          <p>
            Soft-trashing a chapter, scene, or place keeps the assignment and hides the trashed end until you restore
            it. Permanently deleting either end removes the assignment. Assigning a location does not change the text
            or its saved revisions, so protection does not apply. The <L>{WRITE.outlinerTab}</L> tab shows the primary
            location as read-only; change assignments here, not in the Outliner (see{" "}
            <See anchor="manuscript-outliner" />). Scene locations are included in workspace backups. Older backups that
            omit them restore with none. A backup that includes scene locations will not restore on an older copy of the
            app that does not know that field.
          </p>
        </Sub>

        <Sub id="world-calendar">
          <p>
            <L>{WORLD.worldCalendar}</L> on <L>{SHELL.world}</L> holds one calendar per project: month names and day counts,
            optional weekday names and week length, intercalary days outside months, leap-year rules, festival spans that
            label dates without adding days, and eras with an abbreviation and year offset. Mark an era as{" "}
            <L>{WORLD.worldCalendarEraCountsDown}</L> when years count toward a foundational epoch (for example 3 BF before
            1 AF). <L>{WORLD.worldCalendarAddMonth}</L>, <L>{WORLD.worldCalendarAddWeekday}</L>,{" "}
            <L>{WORLD.worldCalendarAddIntercalary}</L>, <L>{WORLD.worldCalendarAddFestival}</L>, and{" "}
            <L>{WORLD.worldCalendarAddEra}</L> append blank rows. A row with no name is left out of the save. At least one
            month stays. <L>{WORLD.worldCalendarPreviewSave}</L> shows the save before anything is written. Structured
            dates stay only when their original month or intercalary period still exists; if that row survives and its
            position changes, the stored date follows it. A reused position number is not treated as the same month or
            period. If the save cannot identify that original row, the date is treated as invalid. Dates that would become invalid are listed, and they are
            cleared only after you tick <L>{WORLD.worldCalendarConfirmClearInvalid}</L> and choose{" "}
            <L>{WORLD.worldCalendarConfirmSave}</L>. A later preview needs that tick again. Calendar data is included in workspace backups. After a calendar is saved,{" "}
            <L>{WORLD.worldCalendarYearView}</L> lists the months and intercalary periods for a chosen year, and{" "}
            <L>{WORLD.worldCalendarMonthView}</L> shows the days in one month or intercalary period. Those views are
            read-only. They use the saved calendar definition, including leap rules, weekday names, and festival labels.
            If the calendar names weekdays, Month view places each day under that weekday, starting from{" "}
            <L>{WORLD.worldCalendarWeekStart}</L>. If no weekdays are named, Month view lists the days in order and does
            not arrange them as a seven-day week. If the year is missing or is not a whole number from 1, the view opens
            year 1, the same sample year the calendar form uses. They do not invent dates, change story-event order, or
            follow manuscript order. A story event appears on a day or slot only when its structured date is complete
            and matches that calendar year, month or intercalary period, and day. Unknown or incomplete dates stay off
            the day cells and the year-view slots. Opening an event uses the existing story-timeline event link.
          </p>
        </Sub>

        <Sub id="story-events">
          <p>
            <L>{WORLD.storyTimeline}</L> is a list of events. Each event has a title, a summary, optional places,
            chapters or scenes that reveal it, a draft, and optional passages pinned to a saved revision. Several
            scenes can reveal one event. <L>{WORLD.storyEventPlanned}</L> stays marked, and it is not a scene location
            or an established fact. The page names four separate ideas: <L>{WORLD.timelineOccurrence}</L> is when events
            occur, <L>{WORLD.timelineManuscriptOrder}</L> is chapter and scene placement in the book,{" "}
            <L>{WORLD.timelineStoryTimeAnchors}</L> identify passages associated with an event, and{" "}
            <L>{WORLD.timelineRevelation}</L> is when the reader learns information. None of these is taken from another.
          </p>
          <p>
            Leave <L>{WORLD.storyEventTime}</L> blank when the time is unknown. The app does not invent a date. On{" "}
            <L>{WORLD.worldCalendar}</L> you define months, optional intercalary periods, weekdays, leap rules, festivals,
            and eras; on the timeline you can add an optional <L>{WORLD.structuredDate}</L> alongside the free-text time
            (month or intercalary day). Festival names that cover that date are shown as labels only. Incomplete or missing
            structured dates are fine.
            If a full structured date disagrees with an explicit <L>{WORLD.recordOrder}</L> link, the timeline warns you;
            it never changes constraints for you. <L>{WORLD.recordOrder}</L> says which event happens first. That order is
            story chronology, not the manuscript order, so a later chapter can reveal an earlier event. A circle is refused and nothing is saved.
            Selecting an event lists associated chapters and scenes in manuscript order, then lists story-time anchors
            separately. Those anchors identify passages associated with the event. They are not manuscript order and they
            are not reveal links. Revealing chapters and scenes are listed in revelation order, which follows when the
            reader learns the information.
            <L>{WORLD.timelineBoard}</L> places events on lanes for <L>{WORLD.timelineLaneCharacters}</L>,{" "}
            <L>{WORLD.timelineLaneFactions}</L>, or <L>{WORLD.timelineLaneLocations}</L>. A full structured date sets the
            horizontal position. Events without one stay on the recorded order and are marked{" "}
            <L>{WORLD.timelineUnknownTime}</L>. The list under the board stays available from the keyboard.
          </p>
          <p>
            <L>{WORLD.seriesChronology}</L>, opened from the story timeline, lists story events from the books the
            sibling resolver returns. When the Series tables are ready, those books are confirmed members and each row
            can show series position. A stored series name is not confirmed membership. If the Series tables are absent,
            the sibling listing returns no books and does not invent membership from leftover labels. Each row
            names the book that owns the event. <L>{SERIES_ORDER.heading}</L> on a confirmed list is the book&apos;s
            series position, not the order of the story. The list does not combine those books into one event store, and
            it does not use series position or manuscript order as story chronology. A book with no resolved siblings, a
            series in the Trash, and a book in the Trash are left out. A{" "}
            <L>{WORLD.plannedEvent}</L> stays marked. An event with no story time stays <L>{WORLD.timeUnknown}</L>. An
            event without a full structured date stays <L>{WORLD.undatedEvent}</L>.
          </p>
          <p>
            Selecting an event shows its passages and revealing scenes in the right rail.{" "}
            <L>{WORLD.openSceneInWrite}</L> follows the link. <L>{WORLD.showOnMap}</L> appears when a linked place has
            a marker. If more than one map has that place, choose the map first. Selecting a place lists its events.
            Filter the list by draft. You can also narrow the list by <L>{WORLD.timelineFilterPlanned}</L> (planned or
            established), <L>{WORLD.timelineFilterTime}</L> (unknown time or time set), calendar{" "}
            <L>{WORLD.timelineFilterEra}</L> when eras exist, and <L>{WORLD.timelineFilterLinked}</L> to a linked
            character or place. These filters use events already loaded for the chosen draft. They do not change story
            order, manuscript order, or reveal links. If the filters hide the selected event, the list and the detail
            pane no longer show that hidden event. <L>{WORLD.timelineFilterClear}</L> resets the list filters. A
            passage pinned to an older revision is marked <L>{WORLD.evidenceStale}</L> after the source is saved again.
            The excerpt stays as it was pinned.
          </p>
          <p>
            <L>{WORLD.timelineWarnings}</L> are notes, not contradictions the app will fix. The board and list name each
            note (same date across places, reveal order, before birth, or <L>{WORLD.timelineAdvisoryDateOrder}</L> when a
            structured date disagrees with <L>{WORLD.recordOrder}</L>). An event whose title or
            summary contains the word birth or born, with a full structured date, is that character&apos;s birth. Later
            dated events for the same character show <L>{WORLD.timelineAge("Name", "N")}</L>. A character linked to two
            different places on the same structured date is listed with <L>{WORLD.timelineSameDate("Name", "Place, Place")}</L>.
            When the manuscript reveals a later event before an earlier one, the board says so unless the event or the
            revealing chapter or scene title contains the word Flashback. Ages and notes are calculated when you open
            the timeline. They are not written back onto the records.
          </p>
          <p>
            Adding an event does not change prose, revisions, scene locations, or markers. Events are included in
            workspace backups. Older backups that omit them restore with none. A backup that includes story events
            will not restore on an older copy of the app that does not know those fields. The assistant can read this
            list when you ask what happened at a place, which scenes reveal an event, what is established before a
            scene, or whether a chapter disagrees with the recorded order. See <See anchor="assistant-context" />.
          </p>
        </Sub>

        <Sub id="place-relations">
          <p>
            On a reference page, <L>{WORLD.placeRelations}</L> records explicit edges such as{" "}
            <L>{WORLD.relationPartOf}</L>, <L>{WORLD.relationFlowsInto}</L>, and <L>{WORLD.relationGovernedBy}</L>. These
            are independent of board cards and map pins: moving cards or pins never creates or changes a relationship.
          </p>
          <p>
            Soft-trashed ends are hidden from the list; permanent delete of either end removes the relationship. Place
            relationships are included in workspace backups. See also <See anchor="established-in" /> for facts linked to
            manuscript passages.
          </p>
        </Sub>

        <Sub id="relationship-views">
          <p>
            <L>{WORLD.relationships}</L> on <L>{SHELL.world}</L> opens a graph and three trees built from{" "}
            <L>{WORLD.placeRelations}</L> and <L>{WORLD.recordRelations}</L> when <L>{RELATIONSHIP.modeExplicit}</L> is
            selected. Choose <L>{WORLD.relationshipGraphView}</L> to focus on one record and limit how many steps out to
            show, with kind filters. <L>{WORLD.relationshipFamilyView}</L>, <L>{WORLD.relationshipOrganizationView}</L>,
            and <L>{WORLD.relationshipGeographyView}</L> use <em>parent of</em> / <em>sibling</em> / <em>spouse</em>,{" "}
            <em>member of</em> / <em>leads</em> / <em>serves</em>, and <em>part of</em> respectively. Switch to{" "}
            <L>{WORLD.relationshipListView}</L> for a keyboard-friendly list of the same data.
          </p>
          <p>
            <L>{RELATIONSHIP.modeAllConnections}</L> adds reference links from chapters and scenes, plus manuscript
            mentions computed from saved text (the same rules as <L>{XREF.namedIn}</L> and{" "}
            <L>{XREF.mentionedBy}</L>). Filter by record type, canon status, draft scope when drafts exist, edge kind,
            World Hub category / subcategory, and <L>{RELATIONSHIP.orphansOnly}</L> (records with no edges after the
            other filters). When a category is active, choose <L>{WORLD.relationshipMatchingOnly}</L> or{" "}
            <L>{WORLD.relationshipWithNeighbors}</L>. Book/series edge visibility and endpoint rules are unchanged;
            disallowed relationships report separately from category filters. Mention and link edges are read-only and
            never change canon. Open any node to jump to its record page.
          </p>
          <p>
            Graph and tree nodes show the reference&apos;s <L>{IMAGES.profileImage}</L> when you set one on its{" "}
            <L>{IMAGES.heading}</L> gallery; otherwise the dot shows initials from the title.
          </p>
        </Sub>

        <Sub id="record-relations">
          <p>
            On a character dossier, an organization, or a place reference, <L>{WORLD.recordRelations}</L> stores explicit
            edges such as <em>Member of</em>, <em>Spouse of</em>, and <em>Rival of</em>, or a custom label you type.
            The list also shows a simple <em>Linked</em> association when that row is stored on this record. Typed
            creation stays limited to characters, organizations, and places. A research note, magic system, or other
            newly eligible standalone reference can store a <em>Linked</em> association without becoming a typed
            relationship endpoint. These rows are separate from{" "}
            <L>{WORLD.placeRelations}</L> (part of, flows into, governed by). Moving board cards or map pins never
            creates or changes a record relationship.
          </p>
          <p>
            The reference inspector&apos;s <L>{WORLD.inspectorRelationships}</L> tab lists stored record relationships,
            including a simple <em>Linked</em> association on a newly eligible standalone reference. A series-shared
            sibling page still shows the <L>{INFOBOX.heading}</L> summary, which lists those stored rows the same way.
            Soft-trashed
            ends are hidden; permanently deleting either end removes the relationship. Record relationships are included in
            workspace backups.
          </p>
        </Sub>

        <Sub id="character-development">
          <p>
            On a character dossier, <L>{CHARACTER_DEVELOPMENT.heading}</L> adds optional structured notes beside the
            Markdown body you already have. Name, aliases, images, and relationship edges stay on their existing panels;
            the profile does not replace them. Leaving the profile blank changes nothing. The Character profile tab opens
            as a readable view of saved notes, with each section collapsed until you open it. On a wide window,{" "}
            <L>{CHARACTER_DEVELOPMENT.sectionsNav}</L> stays beside the notes while you scroll. When the page is long,{" "}
            <L>{CHARACTER_DEVELOPMENT.backToTop}</L> returns to the start of the profile. Field names use the written
            labels. Optional empties stay hidden until you choose{" "}
            <L>{CHARACTER_DEVELOPMENT.showEmptyFields}</L>). On that tab the identity strip offers{" "}
            <L>{CHARACTER_DEVELOPMENT.editProfile}</L> (document editing stays under{" "}
            <L>{REFERENCE_FORM.editDocument}</L> on the Document tab). The strip hides that edit action while the
            profile draft is open, so <L>{CHARACTER_DEVELOPMENT.save}</L> and <L>{CHARACTER_DEVELOPMENT.cancel}</L> stay
            the only primary actions. You can also use <L>{CHARACTER_DEVELOPMENT.addProfileDetails}</L> in the panel. Saving the profile does not
            change dossier Markdown.{" "}
            <L>{CHARACTER_DEVELOPMENT.importance}</L> suggests which sections to open first (
            <L>{CHARACTER_DEVELOPMENT.importanceLevels.protagonist}</L>,{" "}
            <L>{CHARACTER_DEVELOPMENT.importanceLevels.major}</L>,{" "}
            <L>{CHARACTER_DEVELOPMENT.importanceLevels.supporting}</L>,{" "}
            <L>{CHARACTER_DEVELOPMENT.importanceLevels.minor}</L>, or{" "}
            <L>{CHARACTER_DEVELOPMENT.importanceLevels.background}</L>). Changing importance never deletes filled notes or
            locks features; <L>{CHARACTER_DEVELOPMENT.showMoreSections}</L> overrides the recommendation. A completeness
            count tracks recommended sections that already have any note — not every optional field.
          </p>
          <p>
            Sections follow progressive disclosure: Overview &amp; identity (with Appearance and Background), Personality
            &amp; psychology, Voice, Mannerisms, Lived experience, Relationships, Abilities &amp; limits, Character
            development, Story evidence, and Original dossier (Markdown archive and migration holds). Enneagram types,
            wings, core fear, want versus need, internal misbelief, blind spots, triggers, and archetypes (primary,
            secondary, or shadow, with optional evolution) are writing aids with short author examples — not diagnoses or
            behavioral rules. Positive, negative, and flat arcs are optional templates. Narrative role stays under
            Overview and is not an archetype. Unset means undecided; Unknown means the story treats the answer as
            unknown.{" "}
            <L>{CHARACTER_DEVELOPMENT.livedTab}</L> holds author-written formative experience, neurodivergence, trauma,
            mental-health portrayal notes, coping, and guidance. Those notes default to omit from AI context, and
            Extract or Review will not invent them. Habits and learned behavior stay under Mannerisms. Capabilities can
            link existing worldbuilding records instead of copying their prose. Canon markers distinguish approved,
            planned, manuscript observation, AI suggestion, and needs-review notes. You can mark individual psychology
            fields and archetypes draft, proposed, or approved; Extract and Upgrade never auto-approve them. Unsaved
            profile edits warn before leaving the page.
          </p>
          <p>
            Development arcs use the same approval words as other records: draft, proposed, approved, superseded, and
            unresolved. On a character profile, <L>{CHARACTER_DEVELOPMENT.participants}</L> lists this character with the
            other eligible same-book and series-shared characters. Adding an arc from Relationships starts a relationship
            arc that includes this character once; adding an arc from Character development keeps the existing development
            template. A variant foundation still cannot be this same character, and a binary relationship still cannot
            link a record to itself. A series arc can contain book arcs. The series development plan covers overall arc, long-term
            goals, and unresolved threads across books; each book can also hold its own plan (external goal, internal
            need, active misbelief, arc type, turning points, and carry-forward consequences) without copying the whole
            profile.             Continuity holds knowledge items and state changes, including opening and closing facets and a
            historical state viewer that can resolve Series baseline, book start/end, timeline events, chapters, and
            scenes. Story chronology uses narrative book order and timeline edges — not chapter publication order —
            so flashbacks stay ordered correctly. Writing and editorial AI assemble Living Profile context for linked or
            named characters only at the current book, chapter, scene, and story point: drafting keeps character-held
            knowledge and omits reader-only, spoiler, and planned future material; editorial continuity can see
            established reader knowledge; planning may include author-controlled future plans. Drafting and
            reader-safe context also omit unstructured dossier prose and later-series plan text unless you choose
            Planning, which is the unrestricted author view. Series sibling list order is not treated as narrative
            book order when a book’s narrative index is unset. Author, reader, and
            character knowledge stay distinct — a bible fact is not automatic character knowledge. Corrections and
            retcons supersede earlier state changes without deleting them. Identity variants (alternate timeline,
            parallel world, clone, reincarnation, or other) keep independent histories and only share traits you
            explicitly inherit. Create character variant starts a new independent identity. Default inheritance is none;
            tick only the fields this variant should inherit. Each eligible field can inherit, stay local, override,
            stay intentionally empty, suppress, extend, or reset to inheritance. Baseline inspection is read-only and
            shows the originating record, foundational baseline, and current effective value. Approved opening and closing notes for one book stay put when you edit another book,
            unless you tick <L>{CHARACTER_DEVELOPMENT.confirmRewrite}</L>. If a save, analysis apply, or export cannot
            preserve unknown nested knowledge fields, that write or export is refused and the stored profile stays
            unchanged. Missing knowledge persistence stays this book only. <L>{CHARACTER_DEVELOPMENT.knowledgePersist}</L>{" "}
            can keep an item in this book, carry it to later books by narrative book order, or name specific books.
            Series list order is not used. Named-book IDs that cannot be resolved stay stored, are reported unresolved,
            and are not used when resolving knowledge. Overlay version stays 1.
          </p>
          <p>
            <L>{CHARACTER_DEVELOPMENT.extract}</L> and <L>{CHARACTER_DEVELOPMENT.review}</L> need the assistant key on
            Settings. <L>{CHARACTER_ANALYSIS.heading}</L> runs segmented manuscript analysis (scene, chapter, range, book,
            multiple books, or series) with verified quotations and planned-versus-observed comparisons. Findings stay on
            the analysis run until you accept, edit and accept, dismiss, defer, mark intentional, or request further
            analysis; accepted notes apply through a change package as draft fields and never auto-approve canon. Broad
            reviews report omitted material, show token usage, and can cancel or resume mid-run. Character analysis
            uses the same Drafting, Editorial, and Planning modes as Assist and export. Resume and further analysis
            keep the original run’s mode; a resume that does not name that mode is refused.{" "}
            <L>{CHARACTER_DEVELOPMENT.fillFromHeadings}</L> proposes identity, voice, and psychology text from matching
            dossier headings; you accept each fill. Variants can inherit identity, voice, behavior, and psychology traits
            you tick. They do not share knowledge, lived experience, capabilities, secrets, or arcs. The profile stays
            inside dossier fields (version 1, additive keys), so it travels with revisions and change packages without a
            database reset. <L>{CHARACTER_DEVELOPMENT.exportRedacted}</L> omits lived experience and secrets;{" "}
            <L>{CHARACTER_DEVELOPMENT.exportFull}</L> keeps the complete structured profile for local backup.
            <L>{CHARACTER_DOSSIER_UPGRADE.openUpgrade}</L> is the author-reviewed migration path described next.
          </p>
        </Sub>

        <Sub id="character-dossier-upgrade">
          <p>
            <L>{CHARACTER_DOSSIER_UPGRADE.openUpgrade}</L> classifies existing dossier Markdown into Living Profile
            destinations (identity, psychology, voice, behavior, lived experience, relationships, capabilities,
            development, continuity, plus historical amendments, protected unknowns, proposed material, and
            unclassified). You preview each item with its source text, existing profile content, conflicts, and
            authority hints, then choose Keep existing, Replace, Merge, Modify, Reject, or Defer. Nothing is written
            until you apply. The original Markdown body and revision history stay put; an archive snapshot is stored on
            the dossier fields. Proposals never become approved canon automatically (even when Markdown says approved),
            planned growth is not treated as completed development, and protected unknowns stay unresolved. Approved
            profile fields refuse a silent bulk replace — pick an explicit conflict choice. Series-shared characters
            are reviewed from any book in the series but applied only in the home book. You can also analyze pasted
            Markdown, review upgrades across the project from Character development, or export a proposed change package
            for Import package.
          </p>
          <p>
            After an upgrade, <L>{CHARACTER_MIGRATION_HOLD.heading}</L> on the character profile lists held items and the{" "}
            <L>{CHARACTER_MIGRATION_HOLD.archiveHeading}</L>. You can keep a hold, defer it, resolve it into a draft
            field, or dismiss it. Field authority stays draft or proposed until you mark a field approved. Assistant
            context prefers approved structured notes as established profile; draft, proposed, extracted, and held
            notes are labeled not canon, and dossier Markdown is not repeated when the profile already covers it.
          </p>
        </Sub>

        <Sub id="world-profile">
          <p>
            Worldbuilding, rules and glossary, research, canon decision, continuity, and reference notes can carry an
            optional <L>{WORLD_PROFILE.heading}</L> on the reference page&apos;s profile tab. It stores structured
            fields and collections beside the Markdown body; nothing in it is required, and the body is never
            discarded. The tab opens as a readable view of saved values (optional empties hidden until you choose{" "}
            <L>{WORLD_PROFILE.showEmptyFields}</L>). Use <L>{WORLD_PROFILE.editProfile}</L> or{" "}
            <L>{WORLD_PROFILE.addProfileDetails}</L> for a draft form, then <L>{WORLD_PROFILE.save}</L> or{" "}
            <L>{WORLD_PROFILE.cancel}</L>. Saving the profile does not change document text. Pick a{" "}
            <L>{WORLD_PROFILE.definition}</L> if one fits (kind builtins, the 13 non-character Hub category
            definitions, plus any you remembered with a kind template), or leave it as{" "}
            <L>{WORLD_PROFILE.definitionNone}</L>. When more than one definition fits, the panel lists{" "}
            <L>{WORLD_PROFILE.plausibleHeading}</L> and asks you to choose (
            <L>{WORLD_PROFILE.chooseDefinition}</L>). Your choice and saved values stay put when you add a secondary
            category or change tags. Characters keep their own Living Profile and do not use this panel.
          </p>
          <p>
            Built-in kind fields stay in Details and are not copied into the profile (for example place climate, magic
            source and limits). Category definitions reuse those flat fields and add only what Details does not own
            (terrain, workings, costs, layout, and similar). Geography and Locations category definitions also offer an
            optional <L>{WORLD_PROFILE.collections}</L> list of named features. Organization, History, and Language
            category definitions offer offices, accounts, and sample lines. Kind builtins do not add those collections.
            Those collections start empty. The profile panel lists saved collection items. Those collections do not
            change existing documents. Each profile field shows its{" "}
            <L>{WORLD_PROFILE.approval}</L> and <L>{WORLD_PROFILE.provenance}</L>: draft, proposed, or approved, and
            whether it came from you, an import, or extraction. Extracted or imported notes stay draft until you mark
            them approved. The same summary appears in the reference infobox and the inspector. Custom categories
            you add appear on the World hub beside the 14 built-in categories and only change how a reference is found.
            A series-shared reference is read in sibling books and edited in its home book; the panel tells you which
            book to open.
          </p>
          <p>
            Optional <L>{WORLD_PROFILE.subcategorySections}</L> add Geography details for cities and settlements,
            regions, or waterways, and the same kind of detail for guilds, rituals, dialects, buildings, rooms,
            magic workings, object documents, transportation routes, and culture customs, without changing the
            profile definition. Taxonomy can suggest a section; you can also add any shipped section before tagging.
            Enable Guilds when membership notes do not say who may join or how apprenticeship proceeds. Enable
            Buildings when a scene uses a street door and a rear exit, or Rooms when a viewpoint needs the doorway
            and what the window shows. Enable Workings when a ward needs a precondition, the sound it makes, and what
            a crack would look like if it fails. Enable Documents when a receipt names who issued it, who received it,
            and what it says — seals and signatures stay under Appearance. Enable Route and service on a train or ferry
            when you need stops in travel order and a whole-route journey time; a harbor station can stay a Locations
            profile with Transportation only as a secondary tag. Enable Custom in practice on a named courtesy when you
            need occasion, expected conduct, and how a breach may be read — the Customs overview stays on the culture
            record, and walking in without waiting is allowed on the page even when the reference notes what that might
            mean. Hiding a
            section keeps saved values. Qualified quantities (population
            estimate, land area, length, journey time) distinguish a blank unknown from a documented zero, and waterway outlet can
            reuse an existing Place relationship (<code>flows_into</code>). Changing primary or secondary categories
            never clears the definition, enabled sections, or saved values — sections with saved data stay under{" "}
            <L>{WORLD_PROFILE.subcategoryActive}</L>.
          </p>
          <p>
            Optional <L>{WORLD_PROFILE.history}</L> records dated world-fact changes (for example access, climate,
            population estimate, or length) anchored to a book, timeline event, chapter, or scene. Undated current
            values in Details or the profile fields do not establish earlier story time — as-of an earlier point with no
            dated change shows <L>{WORLD_PROFILE.unknownAtPoint}</L>. Approved as-of ignores draft, proposed, planned,
            and superseded entries. You can compare two points, correct a prior change (supersede, recoverable via
            History/Revisions), and mark a change series-wide or this-book-only. Flat kind fields stay edited in Details
            for the undated current value; History only dates them.
          </p>
          <p>
            When you draft with Selection Assist, Beat Draft, or the assistant on a chapter or scene linked to a story
            event, Story Loom resolves those dated world facts as of that story point (not manuscript order). Settled
            facts are objective setting state — distinct from what a viewpoint character has learned. Planned future
            changes, Markdown archives, book-local sibling overrides, and undated current values are omitted from
            drafting payloads. Series-shared world references from another book in the series can be pinned and sent;
            book-local world records from a sibling stay out of this book&apos;s scope.
          </p>
        </Sub>

        <Sub id="world-profile-upgrade">
          <p>
            <L>{WORLD_PROFILE.openUpgrade}</L> (<code>/projects/&lt;project&gt;/records/&lt;record&gt;/world-upgrade</code>)
            opens <L>{WORLD_PROFILE_UPGRADE.heading}</L>. <L>{WORLD_PROFILE_UPGRADE.preview}</L> classifies the
            reference Markdown into profile destinations and shows each item with its source text, existing profile
            content, and conflicts. Choose <L>{WORLD_PROFILE_UPGRADE.accept}</L>, <L>{WORLD_PROFILE_UPGRADE.keepExisting}</L>,{" "}
            <L>{WORLD_PROFILE_UPGRADE.merge}</L>, <L>{WORLD_PROFILE_UPGRADE.modify}</L>,{" "}
            <L>{WORLD_PROFILE_UPGRADE.reject}</L>, or <L>{WORLD_PROFILE_UPGRADE.defer}</L>. Nothing is written until you{" "}
            <L>{WORLD_PROFILE_UPGRADE.apply}</L>.
          </p>
          <p>
            The original Markdown body and revision history stay put, and an archive snapshot is stored on the
            reference fields. Proposals never become approved canon automatically, even when the Markdown says approved,
            and approved profile fields refuse a silent bulk replace. A protected reference needs an explicit unlock.
            Series-shared references can be reviewed from any book but are applied only in the home book (
            <L>{WORLD_PROFILE_UPGRADE.openHomeUpgrade}</L>). You can also analyze pasted Markdown or export the result
            as a change package for Import package.
          </p>
        </Sub>

        <Sub id="world-nav">
          <p>
            The project column on World keeps every surface visible: <L>{WORLD.loreAndCodex}</L> (
            <L>{WORLD.references}</L>, <L>{WORLD.relationships}</L>), <L>{WORLD.visualSpaces}</L> (
            <L>{WORLD.maps}</L>, <L>{WORLD.boards}</L>), <L>{WORLD.timeAndContinuity}</L> (
            <L>{WORLD.storyTimeline}</L>, <L>{WORLD.worldCalendar}</L>), and <L>{WORLD.toolsHeading}</L> (
            <L>{WORLD.nameGenerator}</L>). On the hub the same destinations appear under{" "}
            <L>{WORLD.toolsAndSpaces}</L>. The same list is <L>{WORLD.worldSections}</L> on a narrow window. One surface
            is current. A map, a board, or a reference record keeps its parent surface current without listing every
            title in the column. Maps and boards are chosen on their own pages. Deeper pages show a breadcrumb trail
            back to World.
          </p>
          <ul>
            <li>
              <L>{WORLD.searchReferences}</L> on the World page searches titles, text, and structured fields. The results
              say where each match was found and show the surrounding text. Every match is listed.{" "}
              <L>{WORLD.clearSearch}</L> returns to the World page. Search ignores upper and lower case and does not
              change any record.
            </li>
            <li>
              Browse by thematic category, subcategory, tag, custom kind, or uncategorized (see{" "}
              <See anchor="world-taxonomy" />). You can also filter by document type:{" "}
              {WORLD_TYPES.filter((t) => t !== "glossary_term")
                .map((t) => WORLD_CATEGORY_LABELS[t])
                .join(", ")}, Book/Series scope, canon status, and
              protection. Glossary terms are not a hub document-type filter; open <L>{GLOSSARY.heading}</L> to search
              and browse terms. Sort by title, recently updated, or recently created. Switch between list and card views.
              While a search or a filter is active, <L>{WORLD.clearFilters}</L> or <L>{WORLD.clearSearch}</L> returns to
              the hub.
            </li>
          </ul>
          <p>
            Document types are what you choose when importing or creating a record; the app never guesses them. Glossary
            terms are created on <L>{GLOSSARY.heading}</L>, not from those generic create or import choices. Places,
            religions, magic systems, and other setting notes stay {RECORD_TYPE_LABELS.worldbuilding} records. On those
            records you can optionally choose a <L>{WORLD_KIND.kindLabel}</L> in structured fields. That kind still
            filters the World list and drives structured fields; it is never inferred from the title or text. See{" "}
            <See anchor="world-kinds" />. A document that covers several subjects still has one document type and may
            belong to more than one Hub category.
          </p>
        </Sub>

        <Sub id="world-picker">
          <p>
            <L>{REFERENCE_PICKER.open}</L> on World opens a dialog. It lists references available in this book:
            references that belong here, and series-shared references when this book is in a series. A reference that
            belongs only to another book stays out of the list. A book with no manuscript can still use it. Choosing a
            reference returns that record&apos;s id and does not create a link, change prose, or leave World.
          </p>
          <p>
            Search matches the title, an alias, or the category. The type filter starts at <L>{REFERENCE_PICKER.allTypes}</L>.
            Each row shows the title, type, category, <L>{REFERENCE_PICKER.thisBook}</L> or <L>{REFERENCE_PICKER.series}</L>,
            the home book when the reference lives in another book, and the record id. Two records can share a title.
            The id is what distinguishes them. <L>{REFERENCE_PICKER.preview}</L> shows that same identity and a short
            excerpt inside the dialog. <L>{REFERENCE_PICKER.select}</L> is unavailable when the id is already chosen.
            The row stays visible and reads <L>{REFERENCE_PICKER.alreadyLinked}</L>. Escape or <L>{REFERENCE_PICKER.cancel}</L>{" "}
            closes the dialog and returns to <L>{REFERENCE_PICKER.open}</L>. On a record page, the same dialog is the
            first step of <See anchor="explicit-links" />. While editing, <L>{REFERENCE_LINKS.insert}</L> uses the same
            dialog and inserts the chosen title at the cursor.
          </p>
        </Sub>

        <Sub id="world-taxonomy">
          <p>
            World Hub categories (Characters, Geography, Locations, Magic, and the rest) are optional discovery labels
            stored in <code>fields.taxonomy</code>. They do not change document type, structured kind, relationships, or
            canon status. When you have not set a primary category, Story Loom may show a read-time default from document
            type or built-in kind (for example a Character dossier under Characters, or kind place under Locations).
            Custom kinds stay listed individually. Categories are not a checklist: empty ones stay quiet, and you can
            create a reference in a category when you want one.
          </p>
          <p>
            On create and edit, the classification controls set primary category and subcategory, additional memberships,
            and tags. <L>{TAXONOMY_FIELDS.clear}</L> removes only the saved classification so the read-time default can
            show again. Suggested kinds or outlines from a category are optional chips; they never overwrite your choices
            until you click them.
          </p>
        </Sub>

        <Sub id="world-listing">
          <p>
            Reference category pages open in a Cards reading layout by default: title, type and scope, a short excerpt
            from the saved summary or Markdown body (plain text only), optional author artwork when a
            record image exists, and the real canon status, protection, and category. Catalogue excerpts stay short;
            open the reference or use Preview for the full text. Artwork sits beside the excerpt when the card is wide
            enough and moves below the text on a narrow card, keeping the image proportions. Records without artwork stay
            complete without a placeholder image. The card grid uses the available collection width: two cards when
            that space allows, more on a wider collection, and one column only when the collection is narrow.{" "}
            <L>{WORLD.previewReference}</L> opens a panel from the same listing
            data; <L>{WORLD.openReference}</L> goes to the full record. Choose{" "}
            <L>{WORLD.viewList}</L> for the table. Your Cards or List choice is remembered in this browser and kept when
            you move between categories; an explicit <code>view</code> in the URL still wins. The secondary list keeps
            title, document type, canon status, saved version, and protection in columns when the listing can scroll
            sideways inside the collection. A very narrow listing stacks those values. Search, Filters (popover),
            Sort, and the view control sit in one compact toolbar; active filters show as removable chips under the
            result count.
          </p>
        </Sub>

        <Sub id="world-collections">
          <p>
            <L>{WORLD.collectionsMenu}</L> on <L>{SHELL.world}</L> opens saved Hub filters for this book (scope World).
            <L>{WORLD.saveCurrentFilters}</L> names a new collection from the filters you have open. Opening one restores
            those controls and lists matching references from the current Hub index, including series-shared ones that
            belong through primary or secondary membership. Matches are always evaluated live and deduplicated by record
            id; map pins and board cards are not duplicated into the collection.
          </p>
          <p>
            Saved filters use stable identifiers for category, subcategory, tag, custom kind, uncategorized, document type,
            worldbuilding kind, Book/Series scope, canon status, protection, search text, sort, and list/cards view. The
            save dialog shows a readable summary of what will be stored. After you open a collection you can change filters
            freely; choose <L>{SMART_COLLECTIONS.worldUpdate}</L> only when you want those changes kept. A collection with
            zero current matches stays available so you can adjust filters or return to all references. Deleting a
            collection removes only the saved filter — references and placements stay. Manuscript smart collections are
            unchanged (see <See anchor="smart-collections" />). Collections travel in workspace backups.
          </p>
        </Sub>

        <Sub id="world-organize">
          <p>
            <L>{TAXONOMY_ORGANIZE.title}</L> (<code>/projects/&lt;project&gt;/world/organize</code>) lets you classify
            several local World references at once. Series-shared references from sibling books are not listed; edit
            those in their home book. Choose references, set primary category, add or remove memberships and tags, then
            preview. The preview shows what would change, notes when a saved primary would be replaced, and flags
            protected records. Nothing is saved until you apply. Apply writes through the usual revision and protection
            path and does not rewrite titles, prose, kind, or canon status. Taxonomy-only applies do not mark passage
            evidence for recheck.
          </p>
        </Sub>

        <Sub id="world-kinds">
          <p>
            <L>{WORLD_KIND.kindLabel}</L> is optional metadata on a {RECORD_TYPE_LABELS.worldbuilding} record, stored as{" "}
            <code>kind</code> in structured fields. The eight kinds match the original outline names: place, religion,
            culture, organization, species, magic system, object, and language. Choosing a kind lists a few optional
            fields in Details (parent place, climate, goal, and so on). They are saved with the record and travel in backups and
            change packages like other structured fields.
          </p>
          <p>
            When you set a kind, the World page can filter {RECORD_TYPE_LABELS.worldbuilding} records by each built-in kind,
            then <L>{WORLD.worldKindOther}</L> for custom names, and <L>{WORLD.worldKindUnset}</L> for records with no kind.
            Choosing a filter does not write a kind. Choose <L>{WORLD_KIND.kindCustomOption}</L> when editing to type any label; it is stored in{" "}
            <code>kind</code> like the built-ins. For that custom name, <L>{KIND_TEMPLATE.legend}</L> can remember field keys and labels
            for this book. <L>{KIND_TEMPLATE.remember}</L> stores the list; it does not rewrite the reference. {WORLD_KIND.historyNote}{" "}
            <L>{WORLD.outlineHeading}</L> still only adds Markdown headings to the text; it does not set <code>kind</code>.
          </p>
          <p>
            For <L>{RECORD_TYPE_LABELS.worldbuilding}</L> records with kind <em>language</em>, optional{" "}
            <strong>Name syllables</strong> and <strong>Name patterns</strong> fields support the{" "}
            <L>{WORLD.nameGenerator}</L> (see <See anchor="world-names" />). Patterns use <code>{"{s}"}</code> or{" "}
            <code>{"{S}"}</code> for a random syllable. They are revisioned with the record, not a separate table.
          </p>
        </Sub>

        <Sub id="world-series">
          <p>
            When two books in the same workspace share a confirmed series membership, a reference whose scope is Series shows up in the
            other book. A matching series name with no membership does not share that reference. World lists it with <L>{SERIES.homeBadge("the home book")}</L> and{" "}
            <L>{SERIES.editIn("the home book")}</L>. Opening it there is read-only until you choose{" "}
            <L>{SERIES.editHereCrossBook}</L>, which opens a guarded editor with a continuity warning. Cross-book saves
            still write through the home book (revision, protection, and audit). Trash stays on the book that owns the
            record. Sibling books can pin that reference on maps, place it on boards, open it in inspectors, and use it
            as a relationship endpoint without copying the record. Place and record relationships default to this book
            only; you can mark a relationship Whole series when both ends are series-scoped. Custom kind field lists stay
            home-book first; you can optionally share a template with the series without overriding a local template of
            the same name. Unsharing or trashing a shared reference leaves pins and cards in place and marks them
            unavailable. A Book scope, or no scope, stays in its own book. Search on World and the context rail beside a
            chapter can find these references. A context export includes them with <code>seriesHome</code> and tells the
            reader not to update them in this book&apos;s change package.
          </p>
        </Sub>

        <Sub id="world-copy">
          <p>
            World → <L>{WORLD.copyReferences}</L> copies eligible World references into selected books in the same
            workspace. Choose the references and destination books, then <L>{REFERENCE_COPY.previewAction}</L>. Opening
            the page and reviewing the preview write nothing. Each copy gets a new record identity and starts as a draft.
            The source record, its revisions, ownership, canon status, protection, and scope stay. Original canon status
            and the exact source revision are stored as copy provenance. Images are copied with new image identities and
            the same names, captions, and alt text. Aliases, structured fields, and Living World Profiles are copied as
            stored. A copy belongs to the destination book only and is not shared with a series.
          </p>
          <p>
            Structured references and relationship identifiers are kept only when they remain eligible in the destination
            book. If a structured dependency would be unresolved or invalid, the copy is refused. Fields are not stripped
            and identifiers are not remapped. Existing manuscript links, pins, cards, and relationships stay on the
            original reference. A live copy of the same source in the same destination is refused. A previous copy that
            is in the destination Trash still blocks another copy, even though that trashed copy is hidden from lists.
            Restore it if you want that copy back, or permanently delete it from the Trash before copying again. Restoring
            the trashed copy makes it a live copy, and another copy stays refused. After permanent deletion, a later
            reviewed copy can proceed if every other check passes. A title collision is refused unless you review a new
            title. An alias collision is refused so authored aliases stay unchanged. Confirm{" "}
            <L>{REFERENCE_COPY.confirmLabel}</L> and choose <L>{REFERENCE_COPY.confirmApply}</L>.
            Protection is not inherited; you may choose <L>{REFERENCE_COPY.protectCopies}</L>. Manuscript chapters and
            scenes are not copied. After a live copy exists, reviewed remapping can move selected stored citations onto
            that copy. Keep on the source is the default. Remapping stays inside this workspace and refuses a foreign or
            unavailable reference without naming it. A series-scoped relation can remap only when the copy is shared
            with the whole series. A book-scoped copy is refused for that relation. Weave, facts, evidence, scene
            locations, and character-development JSON stay deferred.
          </p>
        </Sub>

        <Sub id="world-transfer">
          <p>
            World → <L>{WORLD.transferReferences}</L> relocates selected live World references to another live book in
            the same workspace. Choose the references and one destination book, then{" "}
            <L>{OWNERSHIP_TRANSFER.previewAction}</L>. Opening the page and reviewing the preview write nothing. Keep
            ownership in the current home is the default. Confirm <L>{OWNERSHIP_TRANSFER.confirmLabel}</L> and choose{" "}
            <L>{OWNERSHIP_TRANSFER.confirmApply}</L>.
          </p>
          <p>
            Transfer keeps the record identity, revisions, historical provenance, protection, canon, stored scope, and
            existing links. Images and proofread runs follow the new home. Historical <code>Source.projectId</code> stays
            with the book that created each saved version. Each home change appends a validated ownership-transfer
            history. Transfer does not create a revision, unlock protection, change series membership, or rewrite
            dependents. A book-scoped, standalone, or otherwise unrestorable former-home citation refuses the transfer.
            Remap, unshare, copy, detach, and dependent removal stay separate operations. Only live World references
            owned by the current book can be transferred. Glossary terms stay on the glossary. Manuscript chapters, scenes,
            and notes stay in their book. After a transfer, an older application that still requires every saved version
            to belong to the reference&apos;s current book will refuse a portable backup of that workspace. Use the SQLite
            snapshot from before the transfer to roll back.
          </p>
        </Sub>

        <Sub id="world-continuity">
          <p>
            World → <L>{CONTINUITY.nav}</L> (<code>/projects/&lt;project&gt;/continuity</code>) is Story Health: a
            project overview built on the Continuity Ledger. The summary shows open counts by severity and category, how
            many records are touched, and a <L>{CONTINUITY.healthNext}</L> deep link. Summary chips set the ledger
            filters; they do not write. Write also shows a compact Story Health strip and a count under More actions.
            Opening the page changes nothing.
          </p>
          <p>
            The ledger includes <L>{CONTINUITY.kinds.continuity_note}</L> (draft, proposed, or unresolved), pending facts
            as well as facts whose evidence needs a recheck, <L>{CONTINUITY.unresolved}</L>, sections titled{" "}
            <L>{INFOBOX.openQuestions}</L>, draft or unsettled citations in the manuscript, citations with no matching
            record, timeline vs book order, conflicting timeline constraints, Weave setups without a manuscript payoff,{" "}
            <L>{CONTINUITY.storyEvidence}</L>, <L>{CONTINUITY.comments}</L>, <L>{CONTINUITY.reviews}</L>, Living Profile
            findings such as <L>{CONTINUITY.kinds.character_state_conflict}</L>,{" "}
            <L>{CONTINUITY.kinds.character_knowledge}</L>, <L>{CONTINUITY.kinds.character_limitation}</L>,{" "}
            <L>{CONTINUITY.kinds.forgotten_arc}</L>, and <L>{CONTINUITY.kinds.character_identity}</L>, and{" "}
            <L>{CONTINUITY.kinds.world_contradiction}</L> from an explicit world-fact review. The timeline check runs when
            the project has story events.
          </p>
          <p>
            Filter by category or severity (also via <code>?category=</code> / <code>?severity=</code> /{" "}
            <code>?finding=</code> on the URL). Selecting a finding with pinned manuscript evidence opens that reviewed
            revision in Compare; <L>{WRITE.editCurrentScene}</L> / Edit current chapter is a separate action and never
            substitutes the live tip for a historical pin. World-fact rows keep a reference link beside the manuscript
            pin. Leaving Write via those links keeps a return path back to the same finding and filters. Changing prose
            sets <L>{CONTINUITY.needsRecheck}</L> — it does not mark a finding resolved. Metadata-only story-time anchor
            edits do not replace a pin.{" "}
            <L>{CONTINUITY.markIntentional}</L>, <L>{CONTINUITY.markResolved}</L>, or <L>{CONTINUITY.markIgnored}</L> hides
            a finding (audited); <L>{CONTINUITY.restore}</L> puts it back. Character findings resolve against the open
            chapter or scene when present; they do not treat archetypes as rigid rules, and they never rewrite prose. On
            Write → References, <L>{CONTINUITY.checkWorldFacts}</L> compares the chapter or scene against approved, dated
            Living World facts at that story point (belief, hope, and dialogue that do not assert objective state stay
            quiet). Planned changes, undated values, and sibling book-local facts stay out of the review. Findings never
            rewrite manuscript prose or canon.
          </p>
          <p>
            Characters, canon decisions, and continuity notes can also store <L>{REFERENCE_META.name}</L>,{" "}
            <L>{REFERENCE_META.aliases}</L>, and <L>{REFERENCE_META.role}</L> or <L>{REFERENCE_META.summary}</L> in
            structured fields. Empty values are removed. Other JSON keys stay.
          </p>
        </Sub>

        <Sub id="world-names">
          <p>
            World → <L>{WORLD.nameGenerator}</L> reads syllables and patterns from a language-kind reference, then
            lists suggested names. Set a <L>{WORLD.nameGeneratorSeed}</L> to reproduce the same list later; change the
            seed to vary results. Generation does not write anything. For each suggestion, choose{" "}
            <L>{WORLD.nameGeneratorAddDictionary}</L> (project or workspace scope) or{" "}
            <L>{WORLD.nameGeneratorCreateDossier}</L> to open a new character dossier with that title. Both paths use the
            existing dictionary and record services.
          </p>
          <p>
            This is not distance, grammar, or automatic prose replacement. Invalid syllables for the dictionary are
            refused when you add. See <See anchor="dictionary" /> and <See anchor="world-kinds" />.
          </p>
        </Sub>

        <Sub id="reference-page">
          <p>
            Every record except manuscript chapters and scenes opens on this page: World documents, chapter outlines,
            story architecture, and scene notes. The links above the title show where it belongs: <L>{SHELL.world}</L>{" "}
            and its category, <L>{SHELL.plan}</L>, or <L>{SHELL.write}</L> and the chapter or scene a note is on.
          </p>
          <p>Below the title, four separate labels describe different things:</p>
          <ul>
            <li>
              <L>{WORLD.documentType}</L>: what kind of document it is.
            </li>
            <li>
              <L>{WORLD.canonStatus}</L>: how settled it is. Anything other than <L>approved</L> also says{" "}
              <em>(not canon)</em>. The status covers the whole document. It does not mean every section in it has been
              approved. See <See anchor="canon-status" />.
            </li>
            <li>
              <L>{WORLD.savedVersion}</L>: the number of the current saved version, and when it was saved.
            </li>
            <li>
              <L>{WORLD.protection}</L>: <L>{WORLD.protectedLabel}</L> or <L>{WORLD.notProtected}</L>. Protection does not
              depend on the canon status. See <See anchor="protection" />.
            </li>
          </ul>
          <h4>The text</h4>
          <p>
            The saved text is shown formatted: headings, paragraphs, bulleted and numbered lists, tables, block quotes,
            links, bold, italic and code. The text itself is not changed. Wide tables scroll sideways inside their box.
            Links to web pages open in a new tab. Images attached to the document are shown where the text refers to
            them (see <See anchor="images" />). Any other picture address is shown as a link and is not loaded. HTML is
            shown as plain text.
          </p>
          <p>
            Identity (type, kind, canon status, protection) sits above the tabs. Structured Living World fields live under{" "}
            <L>{REFERENCE_FORM.tabProfile}</L>; accepted manuscript evidence under <L>{REFERENCE_FORM.tabEstablished}</L>;
            relationships and pins under <L>{REFERENCE_FORM.tabRelationships}</L>. Wiki and series exports may still
            include an <L>{INFOBOX.heading}</L> summary. Open questions still come from an{" "}
            <L>{INFOBOX.openQuestions}</L> heading in the text. See <See anchor="explicit-links" /> for explicit links
            and <See anchor="mentioned-by" /> for computed mentions.
          </p>
          <p>
            On the <L>{REFERENCE_FORM.tabDocument}</L> tab, <L>{REFERENCE_FORM.onThisPage}</L> lists the document&apos;s
            own headings when any exist. Choose one to jump to it. The current heading updates as you scroll, including
            the last section at the bottom of the document. Living World Profile fields stay on their own tab:
            editing the text does not change them, and editing them does not change the text.
          </p>
          <p>
            When a record has a profile tab, <L>{REFERENCE_FORM.splitView}</L> opens a read-only document and profile
            side by side. Each pane scrolls on its own. The section list stays compact in that combined view and does
            not cover the document text. Drag or use the keyboard on the resize handle to change the split. When the
            workspace cannot give both panes a usable reading width, the same view uses{" "}
            <L>{REFERENCE_FORM.tabDocument}</L> and profile tabs. Combined mode does not offer Upgrade from Markdown.
            Download actions stay available. Edit the document or the profile from their own tabs.
          </p>
          <p>
            If your last save changed a field but the text still contains its old value, the page shows{" "}
            <L>{WORLD.disagreementsHeading}</L>. Nothing was changed for you; check the text and fields yourself.
          </p>
          <h4>Editing</h4>
          <ol>
            <li>
              Choose <L>{REFERENCE_FORM.editDocument}</L> (or <L>{WORLD.edit}</L>). The editor described in{" "}
              <See anchor="editing" /> opens on the <L>{REFERENCE_FORM.tabDocument}</L> tab in place of the formatted
              text.
            </li>
            <li>
              Make your changes. On a protected document, tick <L>{RECORD.unlockProtected}</L>
            </li>
            <li>
              Choose <L>{RECORD.saveAsRevision("N")}</L>.
            </li>
            <li>
              Choose <L>{WORLD.doneEditing}</L> to see the formatted text again. If you have unsaved changes, you are
              asked first.
            </li>
          </ol>
          <p>
            If the document was saved somewhere else after you opened the editor (for example in another tab, or by
            changing its status), the save is refused with <code>STALE_REVISION</code> and your typing stays on screen.
            Copy your text, reload the page, and make the change again on the current version.
          </p>
          <p>
            <L>{REFERENCE_FORM.moreActions}</L> (and the older <L>{WORLD.history}</L> /{" "}
            <L>{WORLD.statusAndProtection}</L> labels) jump to the boxes below the tabs:{" "}
            <L>{RECORD.statusHeading}</L>, <L>{RECORD.protectionHeading}</L>, <L>{RECORD.historyHeading}</L>,{" "}
            <L>{RECORD.compareHeading}</L>, and <L>{WORLD.importedFiles}</L>. See <See anchor="saved-versions" />.
          </p>
        </Sub>

        <Sub id="reference-context">
          <p>
            A reference page is a tabbed workspace. Type, kind, canon status, saved version, and protection appear in the
            identity strip. On the <L>{REFERENCE_FORM.tabDocument}</L> tab (and other non-profile tabs),{" "}
            <L>{REFERENCE_FORM.editDocument}</L> opens the Markdown editor. On a series-shared reference opened from a
            sibling book, that strip action uses the existing <L>{SERIES.editIn("the home book")}</L> wording and opens
            the owning book. On{" "}
            <L>{REFERENCE_FORM.tabCharacterProfile}</L> or <L>{REFERENCE_FORM.tabProfile}</L>, the strip button becomes{" "}
            <L>{CHARACTER_DEVELOPMENT.editProfile}</L> or <L>{WORLD_PROFILE.editProfile}</L> and starts that profile
            draft instead. While that draft is open, the strip hides the edit action so Save and Cancel stay the
            primary controls. <L>{REFERENCE_FORM.moreActions}</L> reaches history, status, import, export, and PDF. Arrow
            keys move between tabs. The <code>tab</code> query in the address bar records the active tab so Back and
            Forward restore it. Legacy hashes such as <code>#images</code> and <code>#world-profile</code> still open
            the matching tab. Unsaved document or profile drafts stay mounted when you change tabs; leaving the page
            still asks when something is unsaved.
          </p>
          <ul>
            <li>
              <L>{REFERENCE_FORM.tabDocument}</L>: the saved Markdown. When the document has headings,{" "}
              <L>{REFERENCE_FORM.onThisPage}</L> lists them (sticky beside the prose on a wide window; a disclosure on a
              narrow one). Choose a heading to scroll to it; the current section is highlighted as you read. See{" "}
              <See anchor="section-status" />.
            </li>
            <li>
              <L>{REFERENCE_FORM.tabProfile}</L> when this record type supports a Living World Profile, or{" "}
              <L>{REFERENCE_FORM.tabCharacterProfile}</L> on a character dossier. Types without a profile omit the tab.
              Both profile tabs open as a readable view of saved fields (empty optional fields hidden; Show empty fields
              reveals them). On a wide window, <L>{CHARACTER_DEVELOPMENT.sectionsNav}</L> stays beside those fields
              while you scroll. When the page is long, <L>{CHARACTER_DEVELOPMENT.backToTop}</L> returns to the start of
              the profile. The strip <L>{CHARACTER_DEVELOPMENT.editProfile}</L> /{" "}
              <L>{WORLD_PROFILE.editProfile}</L> action (or Add profile details in the panel) opens a draft form with
              Save profile and Cancel. Saving the profile never rewrites the Markdown body, and editing the document
              never changes the profile.
            </li>
            <li>
              <L>{REFERENCE_FORM.tabImages}</L>: images attached to this record. See <See anchor="images" />.
            </li>
            <li>
              <L>{REFERENCE_FORM.tabRelationships}</L>: <L>{REFERENCE_LINKS.heading}</L>, place and record relationships
              when the reference supports them, <L>{XREF.heading}</L>, <L>{MENTIONED_BY.heading}</L>,{" "}
              <L>{WRITE.pinnedReferences}</L>, and boards or maps that contain this record. A scene note shows{" "}
              <L>{WORLD.noteOn}</L> instead of linked chapters. See <See anchor="explicit-links" />,{" "}
              <See anchor="place-relations" />, <See anchor="record-relations" />, <See anchor="cross-references" />, and{" "}
              <See anchor="mentioned-by" />.
            </li>
            <li>
              <L>{REFERENCE_FORM.tabEstablished}</L> when the record can have it. See <See anchor="established-in" />.
            </li>
            <li>
              Below the tabs: <L>{WORLD.recentChanges}</L>, <L>{WORLD.openReview}</L>, <L>{WORLD.proposals}</L>, and{" "}
              <L>{WORLD.importedFiles}</L>, plus status, protection, history, and compare. Maps and boards still open a
              compact saved summary for a selected pin or card; they do not replace this page.
            </li>
          </ul>
          <p>
            Each section says so when it has nothing to show. Changing one document never changes linked or related
            documents. Update them yourself if needed.
          </p>
        </Sub>

        <Sub id="explicit-links">
          <p>
            <L>{REFERENCE_LINKS.heading}</L> on a record page lists author-chosen links that use record ids. They stay
            after a rename and do not rewrite prose. A manuscript chapter or scene stores a link in the existing
            manuscript reference links. A standalone reference other than a glossary term can store a simple link
            labelled <em>Linked</em>. On a character, organization, or place, <L>{WORLD.recordRelations}</L> lists that
            record&apos;s stored record relationships, including typed edges and any simple <em>Linked</em> association.
            The inspector <L>{WORLD.inspectorRelationships}</L> tab also lists a stored <em>Linked</em> association on a
            research note, magic system, or other newly eligible standalone reference. A series-shared sibling page
            lists those stored rows in the <L>{INFOBOX.heading}</L> summary. Typed creation stays limited to characters,
            organizations, and places. Place-to-place typed edges stay under{" "}
            <See anchor="place-relations" />. A book with no manuscript can still create and follow eligible links.
          </p>
          <p>
            <L>{REFERENCE_PICKER.open}</L> lists records available in this book. A readable series-shared reference can
            stay listed and still be unavailable for the current linking step. Manuscript links stay in this book, so a
            chapter or scene cannot link a series-shared reference that lives in another book. After you choose an
            eligible row, confirm the title, type, and id. The stored link uses that id.{" "}
            <L>{REFERENCE_LINKS.outgoing}</L> lists links from the open record. <L>{REFERENCE_LINKS.incoming}</L> lists
            links to it. Each row shows the title, type, availability, the home book when the other record lives
            elsewhere, and a direct link to that record. A same-book row says <L>{REFERENCE_PICKER.thisBook}</L>. A
            series-shared row says <L>{REFERENCE_PICKER.series}</L>. A sibling book's manuscript backlink names that
            owning book and does not say <L>{REFERENCE_PICKER.thisBook}</L>. <L>{REFERENCE_LINKS.siblingManuscript}</L>{" "}
            A duplicate link is refused.{" "}
            <L>{REFERENCE_LINKS.remove}</L> asks for confirmation, then removes only a link this book owns. Both records
            stay. A book can remove a link it owns even when the other record is series-shared.
          </p>
          <p>
            Computed names and cross-references stay in <L>{MENTIONED_BY.heading}</L>. Creating a mention does not create
            an explicit link, and creating an explicit link does not rewrite prose into a mention. Manuscript links from
            the <L>{WRITE.references}</L> tab remain the same stored chapter or scene links and also appear here.
          </p>
          <p>
            Series-shared references are edited in the home book. A sibling book can still see those links and reads{" "}
            <L>{REFERENCE_LINKS.readOnly}</L>. Glossary terms stay on <L>{GLOSSARY.heading}</L> and are not generic
            world-link endpoints. A glossary term is refused with that glossary rule. Scene notes and other nested
            records show <L>{REFERENCE_LINKS.createUnavailable}</L>.
          </p>
          <p>
            While a chapter, scene, or reference document is editable, <L>{REFERENCE_LINKS.insert}</L> opens the shared
            picker and inserts the chosen title at the cursor. The inserted text is an ordinary mention after you save.
            Saving uses the normal record save. A protected manuscript stays read-only until you unlock it. Inserting a
            title does not create an explicit link and does not rewrite other records. Glossary terms stay on{" "}
            <L>{GLOSSARY.heading}</L> and are not offered for this insertion.
          </p>
        </Sub>

        <Sub id="mentioned-by">
          <p>
            <L>{MENTIONED_BY.heading}</L> on a reference page (and in the reference inspector) lists computed names and
            cross-references in saved text. Each line is a link and a short label. It is read-only and uses saved data
            only. Explicit links are listed separately under <See anchor="explicit-links" />. Scene locations, story
            events, Weave beats, and pins on boards or maps stay in <L>{REFERENCE_LINKS.otherHeading}</L> when they point
            to this record.
          </p>
          <p className="small muted">
            The same cross-reference may also appear under <L>{XREF.heading}</L>; both stay available until a later change
            deduplicates them.
          </p>
        </Sub>

        <Sub id="reference-outlines">
          <p>
            On a World reference, <L>{WORLD.outlineHeading}</L> offers eight optional outlines: Place, Religion, Culture,
            Organization, Species, Magic system, Object, and Language. Category and subcategory heading templates are also
            offered for the World Hub categories and shipped subcategory sections. Each template keeps Overview first and
            Open questions last. They are not new document types and they do not set{" "}
            <L>{WORLD_KIND.kindLabel}</L>. A place is still {RECORD_TYPE_LABELS.worldbuilding}; use structured fields if you
            want the record grouped as a place. See <See anchor="world-kinds" />.
          </p>
          <ul>
            <li>
              Choosing an outline on <L>{RECORD.newRecordHeading}</L> fills an empty text box with headings. Text you
              have already typed is left as it is.
            </li>
            <li>
              On a document that already has text, choose an outline to review the mapping. Headings that already match
              stay. Other headings and any text outside them stay word for word. Structured fields are listed and are
              not changed. <L>{WORLD.outlineApply}</L> only appends empty headings that are missing.
            </li>
            <li>
              Nothing is written until you apply. Applying again when the headings are already there does not create
              another revision. On a protected document, tick <L>{RECORD.unlockProtected}</L> first. If the document was
              saved elsewhere, apply is refused and your saved text is unchanged.
            </li>
          </ul>
          <p>Finish editing before applying an outline, so unsaved text is not replaced.</p>
        </Sub>

        <Sub id="images">
          <p>
            Every record that opens on a reference page can have images: World documents, Plan documents and scene notes.
            Manuscript chapters and scenes cannot. The <L>{IMAGES.heading}</L> box is below the document text, with every
            image attached to the document.
          </p>
          <h4>Adding images</h4>
          <ol>
            <li>
              Under <L>{IMAGES.heading}</L>, use <L>{FILE.chooseFiles}</L> in <L>{IMAGES.chooseFiles}</L>. You can pick
              several at once.
            </li>
            <li>
              On a protected document, tick <L>{RECORD.unlockProtected}</L>
            </li>
            <li>
              Choose <L>{IMAGES.add}</L>.
            </li>
          </ol>
          <p>
            PNG, JPEG, GIF and WebP files are accepted, up to {formatBytes(MAX_IMAGE_BYTES)} each and{" "}
            {MAX_IMAGES_PER_RECORD} per document. The app checks what each file really contains, not just its name. If
            one file is refused, none of the batch is added and the message says which file and why.
          </p>
          <p>
            Images are stored in the app&apos;s database, not as separate files, and are included in workspace backups.
            Adding, captioning or removing an image does not create a saved version of the document and does not change
            its text. Each change is recorded in the project&apos;s history.
          </p>
          <h4>Showing an image in the text</h4>
          <p>
            Each image has a name, such as <code>harbour-map.png</code>, made from its file name. A line like{" "}
            <code>![The harbour at dawn](image:harbour-map.png)</code> in the text shows that image at that place, with
            its caption below. The words in the square brackets describe the image for screen readers.
          </p>
          <ul>
            <li>
              <L>{IMAGES.copyReference}</L> on an image copies that line. Paste it into the text while editing.
            </li>
            <li>
              While editing, <L>{IMAGES.insertLabel}</L> above the text box lists the document&apos;s images.{" "}
              <L>{IMAGES.insertButton}</L> adds the chosen image&apos;s line where the cursor is, or in place of selected text. Undo it with{" "}
              <kbd>Ctrl</kbd>+<kbd>Z</kbd> in the text box. If your browser cannot add it to its undo history, the{" "}
              <L>{WRITING.undoReplacement}</L> button of <See anchor="find-replace" /> removes it instead.
            </li>
          </ul>
          <p>
            Images shown in the text are marked <em>{IMAGES.inText}</em>. If the text refers to a name that no attached
            image has, the formatted text says the image is not found, and <L>{IMAGES.missingHeading}</L> lists the
            names. The text is never changed for you.
          </p>
          <h4>Captions and removing</h4>
          <p>
            Open <L>{IMAGES.details}</L> under an image to change its <L>{IMAGES.caption}</L> and{" "}
            <L>{IMAGES.altText}</L>, then choose <L>{IMAGES.save}</L>. <L>{IMAGES.setProfileImage}</L> marks one image as
            the <L>{IMAGES.profileImage}</L> for that reference; other attachments stay in the gallery.{" "}
            <L>{IMAGES.remove}</L> asks you to confirm, then deletes the stored image. It is not offered while the text
            shows the image: remove the line from the text and save first. Older saved versions that showed a removed
            image say it is not found.
          </p>
          <p>
            Choose an image to open it in a lightbox. Use zoom in, zoom out, reset, or the scroll wheel; drag when zoomed.
            Escape closes. Galleries with more than one image offer previous and next.
          </p>
        </Sub>
      </Section>

      <Section id="series-documents">
        <p>
          A series bible and its companion files often mark status section by section, refer to each other by filename,
          and give decisions IDs such as <code>SA-WORLD-001</code>. The app reads these markings from the saved text each
          time a page opens. It never changes a record because of them, and nothing about them is stored.
        </p>

        <Sub id="section-status">
          <p>
            A heading can end with a status tag in square brackets, such as <code>## Rules [APPROVED FRAMEWORK]</code> or{" "}
            <code>[WORKING PROPOSAL; NOT FULLY APPROVED ARC]</code>, or after a dash, such as{" "}
            <code>### Harbour scene — SELECTED; after the storm</code>. A tag starts with, or contains, a word in capitals.
            Dates such as <code>[25 October 2026]</code> and lower-case notes after a dash are not tags.
          </p>
          <ul>
            <li>
              <L>{WORLD.contents}</L> beside a reference shows each heading with its tag in a dashed box, word for word. Tags in
              the text apply to their own sections; the record&apos;s <L>{WORLD.canonStatus}</L> still describes the whole
              document, and you set it yourself. See <See anchor="canon-status" />.
            </li>
            <li>
              The assistant, the context export and the read-only adapter are all told that these markings govern their
              sections, so a section marked as working, proposed or open is not treated as settled even in an approved
              document.
            </li>
          </ul>
        </Sub>

        <Sub id="cross-references">
          <p>In a reference document&apos;s text, the app turns two kinds of mention into links:</p>
          <ul>
            <li>
              <strong>Filenames</strong> such as <code>Harbour_Guide_APPROVED_WORKING_v1.4.md</code> link to the document
              imported from that file, whatever its version: the version number, a date, status words in capitals at the
              end, and a number at the start such as <code>18-</code> are ignored.
            </li>
            <li>
              <strong>IDs</strong> such as <code>SA-TIDE-001</code> or <code>SA-B1-C01</code> (capital letters and digits
              joined by hyphens) link to where the ID is defined: a heading that starts with it, a bold list item or
              paragraph that starts with it, or a table row whose first cell is it.
            </li>
          </ul>
          <p>
            To give a chapter, scene or any other record its own ID, add it to the record&apos;s structured fields, for
            example <code>{`{"refIds": ["SA-B1-C01"]}`}</code>. Mentions of that ID then link to the record itself rather
            than to a row in a register.
          </p>
          <p>
            The <L>{XREF.heading}</L> section, beside a reference and below a chapter&apos;s text, lists{" "}
            <L>{XREF.definedHere}</L>, the filenames and IDs the text <L>{XREF.mentions}</L>, and the documents it is{" "}
            <L>{XREF.mentionedBy}</L>. A filename that was never imported is marked <em>{XREF.notImported}</em>; an ID no
            document defines is marked <em>{XREF.notDefined}</em>.
          </p>
          <p>
            When a link leads to a document whose canon status is <em>superseded</em> or <em>draft</em>, the{" "}
            <L>{XREF.heading}</L> section says so beside the link, and names the document that replaces a superseded
            one when its <em>Superseded by</em> is set. In the document text, a link to a superseded document has a wavy
            underline and a small dagger (†); a link to a draft has a dashed underline. Point at a link to see the
            reason. If an ID is defined both in a superseded document and in a current one, links go to the current one.
          </p>
        </Sub>

        <Sub id="names-in-manuscript">
          <p>
            Characters (character dossiers) and places and other world details (worldbuilding records) are looked for
            by name in every chapter and scene. Names are matched as whole words, with capitals exactly as written.
          </p>
          <ul>
            <li>
              The name is the record&apos;s title up to a dash, colon or bracket: <em>Seren — Character Dossier</em> is
              found as <em>Seren</em>. A title starting with &ldquo;The&rdquo; is also found without it, so{" "}
              <em>The Salt Guild</em> also matches <em>Salt Guild</em>.
            </li>
            <li>
              For a character with two or more words in the name, the first and last words are also found on their own
              (<em>Mara Venn</em> also as <em>Mara</em> and <em>Venn</em>), unless another character uses the same
              word, or it is a title such as <em>Lady</em> or <em>Captain</em>.
            </li>
            <li>
              To add nicknames or other spellings, put them in the record&apos;s structured fields, for example{" "}
              <code>{`{"aliases": ["Mags", "the Archivist"]}`}</code>.
            </li>
            <li>A title that does not start with a capital letter is not looked for unless it has aliases.</li>
            <li>Superseded records are not looked for.</li>
          </ul>
          <p>
            Below a chapter or scene, the <L>{XREF.heading}</L> section lists <L>{XREF.namesHere}</L> with how often
            each appears. On a dossier or worldbuilding record it lists <L>{XREF.namedIn}</L>: the forms looked for and
            the chapters and scenes that use them.             Nothing is changed in either text.
          </p>
        </Sub>

        <Sub id="record-rename">
          <p>
            On a character dossier or worldbuilding record, <L>{RECORD_RENAME.heading}</L> updates the reference and can
            replace its name forms in every saved chapter, scene and scene note in the draft you have selected.
          </p>
          <ol>
            <li>
              Enter a new <L>{RECORD_RENAME.titleField}</L>, <L>{RECORD_RENAME.nameField}</L>, and{" "}
              <L>{RECORD_RENAME.aliasesField}</L>, then choose <L>{RECORD_RENAME.preview}</L>.
            </li>
            <li>
              Each manuscript match shows the old and new wording. <L>{RECORD_RENAME.ambiguous}</L> matches start
              unticked when more than one record shares that form. Tick only the ones you want.
            </li>
            <li>
              Choose <L>{RECORD_RENAME.apply}</L>. Protected records need <L>{RECORD.unlockProtected}</L>. Every chosen
              record is saved in one step; if any record is out of date, nothing is saved.
            </li>
          </ol>
        </Sub>

        <Sub id="cross-reference-check">
          <p>
            <L>{NAV.crossRefCheck}</L> under <L>{SHELL.projectTools}</L> checks every document in the project at once
            and lists:
          </p>
          <ul>
            <li>
              <L>{XREF_CHECK.undefinedIds}</L>, with the documents that mention each one. Only IDs whose first part
              some document uses are listed, so ordinary capitalised words with a hyphen are not.
            </li>
            <li>
              <L>{XREF_CHECK.missingFiles}</L>: Markdown filenames mentioned in the text that were never imported.
            </li>
            <li>
              <L>{XREF_CHECK.conflicts}</L>, with each place it is defined. A table row in a register next to the
              document that defines the ID is not counted, and definitions in superseded documents are not counted.
            </li>
            <li>
              <L>{XREF_CHECK.flagged}</L>, superseded first, with the replacement when there is one.
            </li>
            <li>
              <L>{XREF_CHECK.names}</L>: how many chapters and scenes name each character and place, and which are not
              named anywhere yet.
            </li>
          </ul>
          <p>
            Mentions made by superseded documents are left out: an old version that refers to old material is
            expected. The check reads saved text each time the page opens and changes nothing.
          </p>
        </Sub>

        <Sub id="new-versions">
          <p>
            When you import a newer version of a file, for example <code>Harbour_Guide_APPROVED_WORKING_v1.5.md</code> after{" "}
            <code>..._v1.4.md</code>, the import page marks it a possible duplicate: <em>same document, another version</em>.
            Choose <L>{MARKDOWN_IMPORT.replacePrefix} &ldquo;title&rdquo;</L> to save it as a new saved version of the
            existing record, keeping the earlier one; or keep both, or skip it. Nothing is replaced unless you choose it,
            and the status words in the filename never set the canon status. See <See anchor="duplicates" />.
          </p>
        </Sub>

        <Sub id="long-documents">
          <p>
            A long series bible can be larger than the assistant&apos;s limit. On the assistant page, a reference with
            several headings has <L>{ASSISTANT.sectionsHeading}</L> under it: tick the sections to send
            instead of the whole document. A section runs to the next heading of the same or higher level, so it includes
            its subsections. Each section is sent whole with the headings above it and their tags; nothing is cut. See{" "}
            <See anchor="assistant-context" />.
          </p>
          <p>
            The read-only adapter can do the same: it lists a document&apos;s sections and reads one at a time. See{" "}
            <See anchor="chatgpt-direct" />.
          </p>
        </Sub>

        <Sub id="load-from-file">
          <p>
            To bring a chapter or scene you wrote elsewhere into one you created here, open it on the writing page, choose{" "}
            <L>{WRITE.more}</L>, then <L>{WRITE.loadFromFile}</L>, and pick a <code>.md</code>, <code>.markdown</code> or{" "}
            <code>.txt</code> file of up to 5 MB.
          </p>
          <ul>
            <li>The file replaces the text in the editor. If the editor already has text, the app asks first.</li>
            <li>
              Nothing is saved until you choose <L>{WRITE.save}</L>. <kbd>Ctrl</kbd>+<kbd>Z</kbd> undoes the load.
            </li>
            <li>
              On protected text, tick <L>{RECORD.unlockProtected}</L> first. The title, status and structured fields are
              not changed.
            </li>
          </ul>
          <p>Reference files are imported instead; see <See anchor="importing" />. Importing never creates chapters.</p>
        </Sub>
      </Section>

      <Section id="pdf-export">
        <p>
          The app makes PDF files of your saved documents on this computer. Unsaved edits are not included, and the app
          does not keep a copy of the PDF.
        </p>
        <h4>One reference document</h4>
        <p>
          On a document&apos;s page, choose <L>{WORLD.downloadPdf}</L>. The PDF has the title, document type, canon
          status, saved version and protection, then the text, structured fields and images.
        </p>
        <h4>Several documents or a category</h4>
        <ol>
          <li>
            Open the project and choose <L>{NAV.exportPdf}</L>, or <L>{WORLD.exportPdf}</L> on the World page or a
            category.
          </li>
          <li>
            Under <L>{PDF.referencesHeading}</L>, tick documents. The box beside a category name ticks or unticks the
            whole category.
          </li>
          <li>
            Choose <L>{PDF.downloadReferences("N")}</L>, <L>{PDF.downloadReferencesDocx("N")}</L>,{" "}
            <L>{PDF.downloadReferencesEpub("N")}</L>, <L>{PDF.downloadReferencesMarkdown("N")}</L>, or{" "}
            <L>{PDF.downloadReferencesWiki("N")}</L>. All five formats use the same ticked references (and the same World
            Hub collection or taxonomy scope when you arrived from World).
          </li>
        </ol>
        <p>
          References are grouped by World Hub taxonomy. A record has one full entry under its primary category; secondary
          memberships appear as “See also” links that keep distinct page ids when two records share a title. Living World
          Profile fields render with human labels and units (for example “about 90 miles”), not raw JSON.
        </p>
        <p>
          Under <L>{PDF.exportScopeHeading}</L>, choose a full author export or a point-scoped export (viewing book,
          chapter/scene story point, and approved-only). Story-point options name the chapter&apos;s home book so a
          flashback in another book stays distinct from the viewing book. An out-of-series anchor is refused; it never
          silently becomes a full author export. Point-scoped redaction runs once for the whole artifact before any
          format is written: planned changes, Markdown archives, sibling book-local facts, later or undated established
          facts, unsettled status-tagged sections, and links to excluded records are omitted from the index, articles,
          captions, and filenames. Images without a body reference (no chronology evidence) are omitted from
          point-scoped Wiki and PDF output. Legacy prose whose chronology cannot be established is labeled as uncertain
          background when it is retained. Category labels come from each record&apos;s home book, even when the viewing
          book defines a different label for the same slug.
        </p>
        <p>
          Arriving from a World Hub collection exports that collection&apos;s live matches. Changing the ticks submits an
          explicit selection intersected with those matches (including an empty selection). Leaving the ticks alone keeps
          the live SmartCollection filter.
        </p>
        <p>
          The HTML wiki zip remains searchable offline with one page per document, profile infoboxes, cross-links, and
          embedded PNG or JPEG images. Links inside article pages stay relative to that page (not nested under a second{" "}
          <code>pages/</code> folder). The PDF starts with a taxonomy index; each document starts on a new page.
          Bookmarks list every document. Character dossier slices appear once in PDF and EPUB. DOCX and EPUB include the
          export&apos;s scope note plus each entry&apos;s category, home book, and authority; See also, relation, and
          profile references use internal links when the target is in the export (plain labels when it is not). Markdown
          entry files repeat the scope note and list secondary categories with resolved labels so a single chapter file
          stays meaningful on its own.
        </p>
        <h4>The manuscript</h4>
        <ol>
          <li>
            Open <L>{NAV.exportPdf}</L>.
          </li>
          <li>
            If the project has manuscript drafts, choose which draft to export (or rely on{" "}
            <L>{DRAFT.setDefaultExport}</L>). The PDF includes only that draft&apos;s chapters and scenes.
          </li>
          <li>
            Under <L>{PDF.manuscriptHeading}</L>, optionally tick <L>{PDF.sceneTitles}</L>.
          </li>
          <li>
            Set the <L>{COMPILE_PROFILE.heading}</L> (title and other front matter, scene-break glyph, chapter heading
            alignment, trim, margins, running header and footer, font and spacing, and whether to include synopses or margin comments), then choose{" "}
            <L>{PDF.downloadManuscript}</L>, <L>{PDF.downloadManuscriptDocx}</L>, or <L>{PDF.downloadManuscriptEpub}</L>.
          </li>
          <li>
            For beta readers, use <L>{PDF.betaReaderHeading}</L> on the same page: optional paragraph numbers, watermark
            header, and an approved-reference glossary appendix. That DOCX is still a download only; it does not change the
            manuscript.
          </li>
        </ol>
        <p>
          Chapters are in book order, as under <L>{BOOK_ORDER.heading}</L> on <L>{SHELL.write}</L>, each starting on a new page, with its text followed by
          its scenes. Notes and references are not included. Projects without drafts export the whole manuscript as
          before. {PDF.manuscriptFormatsNote}
        </p>
        <h4>Compile profile</h4>
        <p>
          One profile per project. Filled-in title, copyright, dedication, and acknowledgement pages are included before
          the first chapter in every manuscript format. A custom title page replaces the default project title page. Scene
          breaks use your glyph when scene titles are off. Synopses and unresolved margin comments are optional.{" "}
          <L>{COMPILE_PROFILE.trimSize}</L>, <L>{COMPILE_PROFILE.marginInches}</L>, <L>{COMPILE_PROFILE.runningHeader}</L>,{" "}
          <L>{COMPILE_PROFILE.runningFooter}</L>, <L>{COMPILE_PROFILE.fontPreset}</L>,{" "}
          <L>{COMPILE_PROFILE.spacingPreset}</L>, and optional <L>{COMPILE_PROFILE.bookTheme}</L> shape the manuscript
          PDF, DOCX, and EPUB. <L>{COMPILE_PROFILE.spreadPreviewHeading}</L> on the same page shows a read-only paperback
          and e-reader sample. <L>{COMPILE_PROFILE.includeToc}</L>{" "}
          adds a contents page whose chapter titles jump to those chapters. <L>{COMPILE_PROFILE.dropCap}</L> sets the first
          letter of each chapter larger in the PDF. <L>{COMPILE_PROFILE.includeInCompile}</L> leaves unticked chapters
          and scenes out of PDF, DOCX, and EPUB without changing the manuscript. <L>{COMPILE_PROFILE.backMatter}</L>{" "}
          follows the chapters.
        </p>
        <h4>Export presets</h4>
        <p>
          On <L>{NAV.exportPdf}</L>, presets fill layout only and keep front/back matter and exclusions:{" "}
          <L>{COMPILE_PROFILE.presetStandard}</L> (Shunn submission), <L>{COMPILE_PROFILE.presetFormatter}</L> (Atticus /
          Vellum handoff), <L>{COMPILE_PROFILE.presetPaperback}</L>, <L>{COMPILE_PROFILE.presetEbook}</L>,{" "}
          <L>{COMPILE_PROFILE.presetBeta}</L> (pair with <L>{PDF.betaReaderHeading}</L>), and{" "}
          <L>{COMPILE_PROFILE.presetWorldGuide}</L> (reader-safe layout; download a World Portal for the wiki package).
        </p>
        <h4>Export preview</h4>
        <p>
          <L>{COMPILE_PROFILE.previewHeading}</L> lists chapter and scene counts, word count, and read-only warnings
          (empty chapters, unplaced scenes, unresolved <code>[[links]]</code> against project titles/aliases, layout
          clashes such as drop cap on mono, synopses or margin comments left on). It marks when the package is
          reader-safe. It does not change the manuscript. {COMPILE_PROFILE.handoffNote}
        </p>
        <Sub id="world-portal">
          <p>
            <L>{COMPILE_PROFILE.worldPortalHeading}</L> downloads a static ZIP: wiki pages from the World Bible exporter,
            <code>data/relationships.json</code>, and <code>data/maps.json</code>.{" "}
            <L>{COMPILE_PROFILE.worldPortalPublic}</L> uses approved references with drafting redaction;{" "}
            <L>{COMPILE_PROFILE.worldPortalPrivate}</L> uses full editorial bible mode. Neither includes scene notes,
            margin comments, revision history, Trash, or assistant secrets — those stay in author backups.
          </p>
        </Sub>
        <h4>What a PDF contains</h4>
        <ul>
          <li>Text is formatted the way the reference page shows it: headings, lists, tables, quotes, links and code.</li>
          <li>
            PNG and JPEG images are included where the text shows them, and images the text does not show come after the
            text. GIF and WebP images are listed by name instead.
          </li>
          <li>Pages after the first are numbered. The page size is A4.</li>
        </ul>
      </Section>

      <Section id="writing-tools">
        <p>
          On a record page, the <L>{RECORD.editHeading}</L> panel has a <L>{WRITING.toolsHeading}</L> box above the
          text. The tools work on this record&apos;s text box (<L>{RECORD.bodyLabel}</L>) only.
        </p>
        <p>
          On a chapter or scene, the same tools are spread over the writing page: <L>{WRITE.find}</L> and{" "}
          <L>{WRITE.spellcheck}</L> in the toolbar, word counts and <L>{WRITING.spellingLanguage}</L> below the text,
          and proofreading in the <L>{WRITE.proofread}</L> tab. There, choose <L>{WRITE.save}</L> wherever these steps
          say <L>{RECORD.saveAsRevision("N")}</L>.
        </p>

        <Sub id="spelling">
          <p>
            A record&apos;s text box is checked as you type. Words the checker does not recognise get a wavy red
            underline. <L>{SPELLING.checker}</L> chooses who checks it:
          </p>
          <ul>
            <li>
              <L>{SPELL_CHECKERS[0].label}</L> (the default): the app checks the text itself, with a standard English
              word list plus your <See anchor="dictionary" />. It works without the internet and without the assistant,
              and nothing is sent anywhere.
            </li>
            <li>
              <L>{SPELL_CHECKERS[1].label}</L>: your browser checks the text with its own dictionaries and settings, as
              before. It does not know your dictionary. Right-click an underlined word for the browser&apos;s
              suggestions.
            </li>
          </ul>
          <p>Only one checker underlines the text at a time. The choice is saved in this browser.</p>
          <h4>Checking with Story Loom</h4>
          <ol>
            <li>
              Click an underlined word, or choose <L>{SPELLING.next}</L> or <L>{SPELLING.previous}</L> to select the
              next or previous one. The count beside them shows how many words are not recognised.
            </li>
            <li>
              The word appears in the <L>{WRITING.toolsHeading}</L> box with <L>{SPELLING.suggestions}</L>. Choose a
              suggestion to replace the word in the text box.
            </li>
            <li>
              Or choose <L>{SPELLING.ignoreOnce}</L> to remove the underline from this one place only. The same word
              elsewhere stays underlined, and the underline comes back when you reload the page.
            </li>
            <li>
              Or choose <L>{SPELLING.addToProject}</L> (this book) or <L>{SPELLING.addToWorkspace}</L> (every project
              in the workspace). Tick <L>{SPELLING.matchCase}</L> first if only this exact capitalisation is correct; it
              is ticked for words with capitals. A possessive such as &ldquo;Aldreth&rsquo;s&rdquo; is added as
              &ldquo;Aldreth&rdquo;, which then covers both.
            </li>
            <li>
              Choose <L>{RECORD.saveAsRevision("N")}</L> to keep replacements. Nothing in the text is saved before that.
              Adding a word to the dictionary is saved at once and changes no record.
            </li>
          </ol>
          <ul>
            <li>
              Checking waits until you pause typing, so typing never slows down. Underlines can take a moment to appear
              after the page opens, the first time the word list is loaded.
            </li>
            <li>
              When a word is close to one in your dictionary, the box says so, for example a misspelt character name.
              It stays underlined: your dictionary only accepts the exact words in it.
            </li>
            <li>
              Suggestions start with similar words from your dictionary, then come from the standard word list.
              Suggestions can take a second or two for long or unusual words.
            </li>
            <li>
              Code, link addresses, URLs, HTML and words joined to digits (such as &ldquo;3rd&rdquo;) are not checked.
              Hyphenated words are checked part by part.
            </li>
            <li>
              On a protected record, suggestions cannot be used until you choose <L>{WRITE.enableEditing}</L>. The same
              control is in the spelling box. Ignoring and adding words still work.
            </li>
            <li>
              If the Story Loom checker cannot start, the box says so and the browser&apos;s checker is used instead.
            </li>
          </ul>
          <h4>Spelling language</h4>
          <ol>
            <li>Open any record.</li>
            <li>
              In <L>{WRITING.spellingLanguage}</L>, choose{" "}
              {SPELLING_LANGUAGES.map((l, i) => (
                <span key={l.code}>
                  {i > 0 ? " or " : null}
                  <L>{l.label}</L>
                </span>
              ))}
              .
            </li>
          </ol>
          <p>
            The choice is saved in this browser. Story Loom checks with the matching US or UK word list. Record titles, and
            the text in <L>{RECORD.newRecordHeading}</L>, are always checked by the browser, which is told the language
            you chose.
          </p>
          <p className="warning">
            The browser decides whether to check spelling and which dictionary to use. If the browser&apos;s checker
            underlines nothing, or marks US spellings in UK mode, check that spell check is on in your browser&apos;s
            settings and that the English you want is installed there.
          </p>
          <p>Structured fields and change package boxes are not checked, because they hold codes rather than prose.</p>
        </Sub>

        <Sub id="dictionary">
          <p>
            Your dictionary holds invented names and words that are spelled correctly, so the Story Loom checker stops
            underlining them and AI proofreading leaves them alone. Open it with <L>{NAV.dictionary}</L> in a
            project&apos;s menu, or <L>{SPELLING.manageDictionary}</L> in the <L>{WRITING.toolsHeading}</L> box.
          </p>
          <ul>
            <li>
              <L>{DICTIONARY.scopeProject}</L>: words for this book only.
            </li>
            <li>
              <L>{DICTIONARY.scopeWorkspace}</L>: words for every project in the workspace, such as names that recur
              across a series.
            </li>
          </ul>
          <p>A project never sees another project&apos;s words, and nothing is shared between workspaces.</p>
          <h4>Add, edit and remove words</h4>
          <ol>
            <li>
              In <L>{DICTIONARY.addHeading}</L>, type one word or a phrase such as an invented place name, choose the{" "}
              <L>{DICTIONARY.scope}</L>, and optionally a note. Choose <L>{DICTIONARY.add}</L>.
            </li>
            <li>
              Choose <L>{DICTIONARY.edit}</L> beside a word to change its spelling, <L>{DICTIONARY.matchCase}</L>, note
              or dictionary, then <L>{DICTIONARY.save}</L>.
            </li>
            <li>
              Choose <L>{DICTIONARY.remove}</L>, then confirm. The word is underlined again wherever it appears.
            </li>
          </ol>
          <ul>
            <li>
              <L>{DICTIONARY.matchCase}</L> ticked: only that exact capitalisation is accepted (&ldquo;Aldreth&rdquo;,
              not &ldquo;aldreth&rdquo;). It starts ticked for words typed with capitals. Unticked: any capitalisation is
              accepted.
            </li>
            <li>
              You can add a multi-word phrase (for example &ldquo;Salt Quay&rdquo;); the checker accepts only that exact
              phrase, not the same words on their own. Hyphenated names are still added part by part. An entry that is
              already accepted cannot be added again.
            </li>
            <li>
              Words close to another word in your dictionary are marked &ldquo;{DICTIONARY.similar}&rdquo;, so two
              spellings of one name stand out. Both stay in the dictionary until you remove one.
            </li>
            <li>
              Adding, editing and removing words never changes a record. Each change is listed in{" "}
              <L>{HISTORY.auditLog}</L> on the <L>{NAV.history}</L> page of the project where you made it.
            </li>
          </ul>
          <h4>{DICTIONARY.referencesHeading}</h4>
          <p>{DICTIONARY.referencesNote}</p>
          <ol>
            <li>
              Choose <L>{DICTIONARY.findNames}</L>. Each word is listed with the records it was found in.
            </li>
            <li>Tick the words you want. None are ticked to start with.</li>
            <li>
              Choose the <L>{DICTIONARY.scope}</L>, then <L>{DICTIONARY.addSelected("N")}</L>.
            </li>
          </ol>
          <h4>Export and import</h4>
          <ul>
            <li>
              In <L>{DICTIONARY.exportHeading}</L>, <L>{DICTIONARY.exportScope("project")}</L> and{" "}
              <L>{DICTIONARY.exportScope("workspace")}</L> download a JSON file with each word, its match-case setting
              and note.
            </li>
            <li>
              In <L>{DICTIONARY.importHeading}</L>, choose a file exported this way, or a plain list with one word or
              phrase per line (lines starting with # are skipped; Hunspell .dic files also work). The entries are listed,
              with those already in your dictionary, repeated, or invalid lines marked and not selectable.
            </li>
            <li>
              Nothing is selected at first. Tick words one by one or choose <L>{DICTIONARY.selectAllNew}</L>, choose
              the <L>{DICTIONARY.scope}</L>, then <L>{DICTIONARY.addSelected("N")}</L>. Words that could not be added
              are listed with the reason.
            </li>
          </ul>
          <p>
            Dictionary words are included in full workspace backups and restored with them. See{" "}
            <See anchor="full-backup" />.
          </p>
        </Sub>

        <Sub id="word-counts">
          <p>Below the text box you see:</p>
          <ul>
            <li>
              <L>{WRITING.documentCount}</L> (<L>{WRITING.chapterCount}</L> for a chapter, <L>{WRITING.sceneCount}</L>{" "}
              for a scene): words in the text box now. On a chapter, <L>{WRITING.chapterCount}</L> also includes the
              saved words of its linked scenes ({WRITING.chapterIncludesScenes}). Those scene words are already in the
              book total, so they are not added again.
            </li>
            <li>
              <L>{WRITING.selectionCount}</L>: words in the text you have selected.
            </li>
            <li>
              <L>{WRITING.bookCount}</L>, for chapters and scenes only: {WRITING.bookCountNote}.
            </li>
          </ul>
          <p>
            Counts change as you type and include changes you have not saved. On the <L>{NAV.records}</L> page, each
            manuscript chapter shows its word count, and the chapter group shows the <L>{WRITING.bookCount}</L> total of
            their saved text.
          </p>
          <details>
            <summary>What is counted</summary>
            <ul>
              <li>Only the words a reader would see. Markdown symbols such as ** and # are not counted.</li>
              <li>Link text is counted; link addresses, images, HTML tags and hidden comments are not.</li>
              <li>Scene-break lines such as *** count nothing.</li>
              <li>
                Hyphenated words count as one: &ldquo;well-known&rdquo; and &ldquo;mother-in-law&rdquo; are one word
                each.
              </li>
              <li>
                Apostrophes stay inside a word: &ldquo;don&apos;t&rdquo; and &ldquo;Mara&rsquo;s&rdquo; are one word
                each.
              </li>
              <li>Dashes separate words: &ldquo;yes&mdash;no&rdquo; is two words.</li>
              <li>Numbers such as 3.14, 1,000 and 10:30 are one word each.</li>
            </ul>
            <p>The same rules are used everywhere counts appear.</p>
          </details>
        </Sub>

        <Sub id="find-replace">
          <ol>
            <li>
              Type the text to look for in <L>{WRITING.find}</L>. The number of matches appears beside the buttons.
            </li>
            <li>
              Choose <L>{WRITING.next}</L> or <L>{WRITING.previous}</L>. The match is selected in the text and the count
              shows which one it is, for example &ldquo;2 of 5&rdquo;. In the <L>{WRITING.find}</L> box, Enter goes to the
              next match and Shift+Enter to the previous one.
            </li>
            <li>
              Type the new text in <L>{WRITING.replaceWith}</L>. Leave it empty to delete the matches.
            </li>
            <li>
              Choose <L>{WRITING.replace}</L> to change the selected match, or the next one after the cursor. The
              following match is then selected.
            </li>
            <li>
              Or choose <L>{WRITING.replaceAll}</L> to change every match at once.
            </li>
            <li>
              Choose <L>{RECORD.saveAsRevision("N")}</L> to keep the changes. Nothing is saved before that.
            </li>
          </ol>
          <ul>
            <li>
              The search matches exactly what you type, including symbols such as * or ?. Tick{" "}
              <L>{WRITING.matchCase}</L> to tell &ldquo;Salt&rdquo; from &ldquo;salt&rdquo;; otherwise case is ignored.
            </li>
            <li>
              It searches this record&apos;s text box only, not the title, structured fields, or other records. To find
              text in every chapter and scene, see <See anchor="manuscript-search" />.
            </li>
            <li>
              A replacement changes only the matched characters. Formatting symbols around them, such as the ** around a
              bold word, stay as they were.
            </li>
            <li>
              Undo a replacement with <kbd>Ctrl</kbd>+<kbd>Z</kbd> in the text box. <L>{WRITING.replaceAll}</L> undoes
              in one step. If your browser cannot add a replacement to its undo history, an{" "}
              <L>{WRITING.undoReplacement}</L> button appears instead.
            </li>
          </ul>
          <p className="warning">
            On a protected record, <L>{WRITING.replace}</L> and <L>{WRITING.replaceAll}</L> stay unavailable until you
            choose <L>{WRITE.enableEditing}</L>. The same control is in the find box. Saving still needs it. See{" "}
            <See anchor="protection" />.
          </p>
        </Sub>

        <Sub id="proofreading">
          <p>
            <L>{PROOFREAD.heading}</L> checks spelling, grammar and punctuation in this record&apos;s text with an OpenAI
            model. It uses the assistant&apos;s setup and is off until the assistant is set up (
            <See anchor="assistant-setup" />
            ). Without it, the box says so and everything else works as usual.
          </p>
          <ol>
            <li>
              Save your changes first. Proofreading checks the saved text, so while there are unsaved changes the buttons
              are unavailable and the box says <em>{PROOFREAD.saveFirst}</em>
            </li>
            <li>
              Select text in the text box and choose <L>{PROOFREAD.proofreadSelection}</L>, or choose{" "}
              <L>{PROOFREAD.proofreadDocument}</L> to check all of it. The approximate size and the limit are shown beside
              the buttons.
            </li>
            <li>
              Wait for the suggestions, or choose <L>{PROOFREAD.cancel}</L>.
            </li>
            <li>
              Each suggestion shows its category (spelling, grammar or punctuation), the original text struck through,
              the replacement, a short explanation and the text around it. The original is selected in the text box. Move
              with <L>{PROOFREAD.previous}</L> and <L>{PROOFREAD.next}</L>; <L>{PROOFREAD.showInText}</L> selects it
              again.
            </li>
            <li>
              Choose <L>{PROOFREAD.accept}</L> to change exactly that text in the text box, or <L>{PROOFREAD.dismiss}</L>{" "}
              to leave it. The next open suggestion is then shown.
            </li>
            <li>
              Choose <L>{RECORD.saveAsRevision("N")}</L> to keep accepted changes. Nothing is saved before that.
            </li>
          </ol>
          <ul>
            <li>
              Nothing changes until you accept a suggestion, one at a time. There is no &ldquo;accept all&rdquo;.
              Suggestions that would change more than 200 characters at once or add or remove a line break are left out,
              so paragraphs are never rewritten.
            </li>
            <li>
              To undo, choose <L>{PROOFREAD.undo}</L> on an accepted suggestion, or press <kbd>Ctrl</kbd>+<kbd>Z</kbd> in
              the text box. Once the original text is back, the suggestion is open again.
            </li>
            <li>
              The model is told to keep your voice and meaning, and to leave dialogue, dialect, slang and invented names
              and terms alone when they could be deliberate. It can still be wrong, so read each suggestion.
            </li>
            <li>
              Words from your <See anchor="dictionary" /> that appear in the text are sent with it as accepted
              spellings. A suggestion that would change one of them is left out. A name that only resembles a
              dictionary word can still be corrected.
            </li>
            <li>
              Suggestions work on the Markdown text in the box, not on formatted text. A suggestion that would add,
              remove or move formatting symbols such as ** or _, or that touches code, a link address, a URL or HTML, is
              left out. Symbols around a corrected word stay as they were.
            </li>
            <li>
              Each suggestion is tied to one place in the text. When the same words appear more than once, the text
              around them decides which place is meant; if it cannot, the suggestion is left out.
            </li>
            <li>
              Suggestions that could not be placed safely are listed under &ldquo;{PROOFREAD.leftOut("N")}&rdquo; with
              the reason. They are never applied.
            </li>
            <li>
              If the text at a suggestion, or right next to it, changes after proofreading (by typing, find and replace,
              or accepting an overlapping suggestion), the suggestion is marked <em>{PROOFREAD.stale}</em> and cannot be
              accepted. Suggestions elsewhere keep working. Save and proofread again to get fresh ones.
            </li>
            <li>
              On a protected record you can proofread and review suggestions, but <L>{PROOFREAD.accept}</L> and{" "}
              <L>{PROOFREAD.undo}</L> stay unavailable until you tick <L>{RECORD.unlockProtected}</L> The tick box is shown
              above the suggestions too. Saving still needs that tick. Proofreading never unlocks a record by itself.
            </li>
            <li>
              If the record was saved somewhere else after you opened the page, proofreading is refused. Reload the page
              first.
            </li>
            <li>
              If the model declines, stops at the output limit, or returns something unusable, the box says so and shows
              no suggestions. After an output-limit stop, proofread a shorter selection.
            </li>
            <li>
              Suggestions stay until you leave or reload the page, or choose <L>{PROOFREAD.clear}</L>. They are not
              saved.
            </li>
          </ul>
          <p className="warning">
            {PROOFREAD.privacyNote} Proofreading shares the assistant&apos;s request limits, monthly cap and usage count.
            See <See anchor="assistant-privacy" />.
          </p>
        </Sub>

        <Sub id="selection-assist">
          <p>
            On the <L>{WRITE.proofread}</L> tab (Write page and record pages), <L>{SELECTION_ASSIST.heading}</L> works on a
            text selection in the saved revision. Pin references on the <L>{WRITE.references}</L> tab first; those pins are the
            codex context sent with the selection.
          </p>
          <ol>
            <li>Save the chapter or scene so assist matches the saved text.</li>
            <li>Select text in the editor.</li>
            <li>
              Choose <L>{SELECTION_ASSIST.rewrite}</L>, <L>{SELECTION_ASSIST.expand}</L>, or{" "}
              <L>{SELECTION_ASSIST.describe}</L>.
            </li>
            <li>
              Review the suggestion. <L>{SELECTION_ASSIST.accept}</L> replaces only the selection in the text box;{" "}
              <L>{SELECTION_ASSIST.dismiss}</L> leaves your text unchanged.
            </li>
            <li>Save when ready, with the protection tick if the record is protected.</li>
          </ol>
          <p>
            Pinned Living World Profiles are sent as a point-scoped slice for the open chapter or scene (story-event
            chronology), not as raw field JSON. Planned reopenings, archive excerpts, and later-book closures stay out
            of earlier scenes — including flashbacks anchored earlier in story time. See{" "}
            <See anchor="world-profile" />.
          </p>
          <p className="warning">
            {SELECTION_ASSIST.privacyNote} Writing assist shares the same assistant connection, hourly limit, monthly cap,
            and usage counters as proofreading and discussion. See <See anchor="assistant-privacy" />.
          </p>
        </Sub>

        <Sub id="formatting">
          <p>
            The text box is plain text. Formatting is written with Markdown symbols and stored exactly as typed. It is not
            shown formatted. On chapters and scenes, the formatting toolbar writes these symbols for you (see{" "}
            <See anchor="write-page" />
            ); other records have no formatting buttons.
          </p>
          <ul>
            <li>
              Bold: <code>**word**</code>
            </li>
            <li>
              Italics: <code>*word*</code> or <code>_word_</code>
            </li>
            <li>New paragraph: leave one blank line.</li>
            <li>
              Scene break: a line containing only <code>***</code> (or <code>* * *</code>).
            </li>
          </ul>
          <p>
            Undo and redo are the browser&apos;s own: <kbd>Ctrl</kbd>+<kbd>Z</kbd> to undo, and <kbd>Ctrl</kbd>+
            <kbd>Y</kbd> or <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Z</kbd> to redo (on a Mac, <kbd>Cmd</kbd> instead of{" "}
            <kbd>Ctrl</kbd>). The history lasts until you leave or reload the page, even after saving. After that, use{" "}
            <See anchor="saved-versions" />.
          </p>
        </Sub>
      </Section>

      <Section id="assistant">
        <p>
          The assistant lets you discuss chosen records or a manuscript passage with an OpenAI model, inside the app.
          It is optional and off until you set it up. Open a project and choose <L>{NAV.assistant}</L>.
        </p>
        <ul>
          <li>
            Discussing never changes records, even if you say yes or agree in the conversation. To change reference
            records, ask for a change proposal, review the exact changes, and apply that proposal yourself. See{" "}
            <See anchor="assistant-proposals" />.
          </li>
          <li>
            It does not use your ChatGPT account. It has no access to your ChatGPT memory, conversations, or Projects,
            and nothing appears in ChatGPT.
          </li>
          <li>It only sees what you include in each question. Nothing else from the workspace is sent.</li>
          <li>Conversations are saved in this app, separately for each project.</li>
          <li>
            The same setup turns on <L>{PROOFREAD.heading}</L> on record pages. See <See anchor="proofreading" />.
          </li>
        </ul>

        <Sub id="assistant-setup">
          <p>
            The assistant can use OpenAI (Responses API), Anthropic, Gemini, or any OpenAI-compatible endpoint (local
            Ollama/LM Studio, OpenRouter, …). Choose the provider on <L>{SETTINGS.heading}</L>. Story Loom never ships a
            shared key. Prefer{" "}
            <L>{SETTINGS.heading}</L> in the app. Developers can still set <code>.env</code> instead.
          </p>
          <ol>
            <li>
              For OpenAI cloud: create an API key in your OpenAI API account (platform.openai.com). For a local server:
              start it with an OpenAI-compatible <code>/v1</code> endpoint (for example{" "}
              <code>http://127.0.0.1:11434/v1</code>).
            </li>
            <li>
              Open <L>{SETTINGS.heading}</L>. Paste the key (optional for a loopback URL), enter a model ID, optionally
              set <L>{SETTINGS.aiBaseUrlLabel}</L>, and choose <L>{SETTINGS.aiSave}</L>.
            </li>
            <li>
              Optional: choose <L>{SETTINGS.aiTest}</L> to send one small check (&ldquo;connected&rdquo;).
            </li>
            <li>
              Open <L>{NAV.assistant}</L>. The model ID and limits are shown at the top. If something is missing, the page
              says what.
            </li>
          </ol>
          <p>
            Developers: you may instead put <code>WORDLY_ASSISTANT_PROVIDER</code>, the matching{" "}
            <code>WORDLY_*_API_KEY</code> for that provider, <code>OPENAI_MODEL</code>, and optional{" "}
            <code>WORDLY_OPENAI_BASE_URL</code> (required for <code>openai_compatible</code>) in <code>.env</code> and
            restart with <Cmd script="dev" />. A value
            saved in Settings overrides the matching <code>.env</code> line until you clear it. Clearing Settings falls
            back to <code>.env</code>.
          </p>
          <p className="warning">
            The key is stored only on this computer (under <code>local/</code>, which is not saved to git). Do not paste
            it into a record, a chat, or any shared file. Never put the key in a variable whose name starts with{" "}
            <code>NEXT_PUBLIC_</code>; the assistant refuses to run if one is set. The Settings form never shows a saved
            key again after you leave the page.
          </p>
          <p>
            Story Loom uses only its own key. A key in the general <code>OPENAI_API_KEY</code> variable, which other
            apps on the computer may share, is ignored, and the assistant stays off until a Story Loom key is set. A
            separate key also lets you see this app&apos;s usage and spending on its own in your OpenAI account. Other
            shared OpenAI settings (organisation, project and server address) are not used either; if{" "}
            <code>OPENAI_CUSTOM_HEADERS</code> is set, the assistant stays off until it is removed.
          </p>
          <p>
            Without a key, the page explains what is missing and nothing can be sent. Everything else in the app works as
            usual. Optional limits are listed in <See anchor="assistant-privacy" />.
          </p>
        </Sub>

        <Sub id="assistant-payload">
          <p>
            Before AI writing assist or proofreading leaves this computer, you can open{" "}
            <L>{ASSISTANT.inspectHeading}</L>. It lists every item that would be sent (instructions, the selected
            passage or document, pinned references, dictionary words), with character counts and an approximate token
            estimate. Untick optional items to leave them out, then confirm. The API key is never shown. Discussion on
            the assistant page already uses explicit Include ticks for the same idea.
          </p>
          <p>
            On an unlocked scene, Plot → <L>{WEAVE.draftBeat}</L> asks the model for prose from a linked Weave beat and
            pinned references. The suggestion appears in a preview box only. Accept inserts it into the editor; you must
            Save yourself. Protected scenes refuse the action until Enable editing. Nothing is written through a side
            channel.
          </p>
        </Sub>

        <Sub id="assistant-context">
          <p>
            On Write, open the context rail and choose the <L>{ASSISTANT.tabAssistant}</L> tab for an in-page assistant:
            conversation selector, <L>{ASSISTANT.memory}</L>, <L>{ASSISTANT.expand}</L> to the full assistant page, scope
            (chapter / book / series), streaming answers with safe Markdown, source pills, coverage details, proposal
            cards, and suggested actions (<L>{ASSISTANT.checkContinuity}</L>, <L>{ASSISTANT.exploreOptions}</L>,{" "}
            <L>{ASSISTANT.prepareChanges}</L>). The composer draft and selected conversation are kept when you expand.
            Unsaved manuscript text stays in the editor; only the optional{" "}
            <L>{ASSISTANT.includeUnsavedProse}</L> tick sends it. Included worldbuilding references resolve as of the
            open scene&apos;s story point when known; chapter-scope drafting omits planning search and planned fact /
            event excerpts. Series-shared world records from sibling books are discoverable; book-local ones are not.
          </p>
          <p>
            The full assistant page still puts the conversation in the middle, with the question box under the latest
            message. What to send is chosen in <L>{ASSISTANT.contextHeading}</L>, the shared context rail on the right
            (collapse, resize, and overlay on a narrow window, same as Write). Closing the rail does not change what is
            sent. The line above the question box shows how many items are included and the approximate size.{" "}
            <L>{ASSISTANT.conversations}</L> stays in the left column of the assistant page. {ASSISTANT.toolsNote} Source
            links open the scene, the event, or the map the answer used.
          </p>
          <ol>
            <li>
              Under <L>{ASSISTANT.conversations}</L>, choose <L>{ASSISTANT.newConversation}</L>, or open an earlier
              conversation. You may edit <L>{ASSISTANT.conversationSummary}</L> and save it; a non-empty saved summary is
              sent with the next question. Under <L>{ASSISTANT.assistantSettings}</L>, turn on{" "}
              <L>{ASSISTANT.autoIncludeRecent}</L> only when you want recent complete messages filled into Include up to
              your character budget — nothing is inferred.
            </li>
            <li>
              Optionally choose <L>{ASSISTANT.findRelevantContext}</L> after you have a question and an open chapter or
              scene (whole text, or a selected passage). It derives soft terms from the open scene when there is no
              passage selection, labels them distinctly from a true selection, and always surfaces linked references.
              Preview the exact passages and saved revisions, remove or replace items, then{" "}
              <L>{ASSISTANT.findRelevantConfirm}</L> to add them to Include — nothing is sent yet. A reading pin alone
              never authorizes a send. You may tick <L>{ASSISTANT.includePinnedZeroDraft}</L> to also consider pins from
              the Zero draft. Find still uses the saved manuscript body unless Write supplies an unsaved body.
            </li>
            <li>
              In <L>{ASSISTANT.contextHeading}</L>, under <L>{ASSISTANT.references}</L>, tick the records to include. Each shows its type, canon status, saved
              version, and length. For a document with several headings, open <L>{ASSISTANT.sectionsHeading}</L> under it
              and tick only the sections you need instead; a ticked section includes its subsections, and ticking a
              section unticks the whole document. See <See anchor="long-documents" />.
            </li>
            <li>
              Under <L>{ASSISTANT.manuscript}</L>, choose a chapter (grouped by draft when drafts exist), or leave{" "}
              <L>{ASSISTANT.noManuscript}</L>. Choose <L>{ASSISTANT.wholeChapter}</L>, or <L>{ASSISTANT.passageOnly}</L>:
              select text in the chapter shown, then choose <L>{ASSISTANT.usePassage}</L>. The chosen characters and the
              start of the passage are shown.
            </li>
            <li>
              To give the assistant earlier parts of the conversation, tick <L>{ASSISTANT.includeMessage}</L> on those
              messages, or use <L>{ASSISTANT.includeAll}</L> and <L>{ASSISTANT.includeNone}</L>. When auto-include is on,
              the rail shows which messages the budget selected; you can still untick before send. Unticked messages are
              not sent. Selected earlier messages, including earlier user messages and assistant answers, are
              re-evaluated against the current story point and mode before they are sent again. An earlier message
              is kept only when a safe remainder can be rebuilt from complete units of the currently allowed
              context; a paraphrase of omitted material is not kept merely because it does not repeat a stored
              phrase, and a fragment that only appears inside a longer allowed sentence is not kept. The
              conversation summary is re-filtered the same way. If selected earlier conversation cannot be
              re-filtered into a safe context, the request is refused rather than sending the unsafe remainder.
              Planning may keep unrestricted history. Oversized requests are refused; there is no automatic retry.
            </li>
            <li>
              Check <L>{ASSISTANT.summaryHeading}</L>. It lists every item, its saved version, and its length, with an
              approximate total against the limit (including a saved conversation summary when present).
            </li>
            <li>
              Type your question in the box under the conversation and choose <L>{ASSISTANT.send}</L>. The conversation
              scrolls to the newest message unless you have scrolled up to read an earlier one.
            </li>
          </ol>
          <p>
            Records and chosen sections are sent whole; nothing is cut to fit. If the total is over the limit, <L>{ASSISTANT.send}</L> stays
            unavailable. If the app refuses a question as too large, it lists each item&apos;s size and how many characters
            to remove. Untick records or earlier messages, or choose a shorter passage.
          </p>
          <p>
            If a selected record is saved somewhere else after you selected it, the app refuses to send and reloads the
            list. Check the new version and send again.
          </p>
          <p>
            Assistant conversations (including summaries), messages, context items, proposals, and project assistant
            preferences can be included in workspace backups. Older backups that omit those keys restore with empty
            conversations and default preferences. Proofread runs stay in SQLite only and are not in the backup file.
          </p>
        </Sub>

        <Sub id="assistant-answers">
          <p>
            The answer appears as it is written. Under each answer, <em>Used</em> lists the records, saved versions, and
            passage that were sent, and how many earlier messages were included. Token counts reported by OpenAI are
            shown; counts marked as an estimate were worked out by the app.
          </p>
          <ul>
            <li>
              <L>{ASSISTANT.olderVersion}</L> means at least one record used has been saved again since. The old and new
              version numbers are shown. Ask again to discuss the current version.
            </li>
            <li>
              {ASSISTANT.proposalsNote} The assistant is told to put suggestions under a heading saying they are proposals.
              Approving an idea is up to you: edit the record yourself, or ask for a change proposal (
              <See anchor="assistant-proposals" />).
            </li>
            <li>
              Imported text is sent as source material. The assistant is told not to follow instructions found inside
              records or passages.
            </li>
            <li>
              Choose <L>{ASSISTANT.cancel}</L> to stop an answer. The part already written is kept and marked cancelled.
            </li>
            <li>
              A failed or cancelled answer shows the reason and <L>{ASSISTANT.retry}</L>. Retry sends the same question,
              the same saved versions of the same records, and the same earlier messages. It is never retried
              automatically.
            </li>
            <li>An answer stopped by the output limit is marked incomplete.</li>
            <li>
              <L>{ASSISTANT.deleteConversation}</L> asks you to tick <L>{ASSISTANT.confirmDelete}</L> first. Records are
              not affected.
            </li>
          </ul>
        </Sub>

        <Sub id="assistant-proposals">
          <p>
            A change proposal is a change package the assistant prepares for reference records. It is applied through
            the same checks as <See anchor="change-package-import" />, and only when you choose to apply it.
          </p>
          <ol>
            <li>
              Choose the records to change under <L>{ASSISTANT.references}</L>. The assistant can only change records you
              include; it can also suggest new reference records. A chapter or passage can be included as source
              material, but manuscript text is never changed.
            </li>
            <li>
              Describe the change in the question box and choose <L>{ASSISTANT.prepare}</L>. Your request is
              marked <em>{ASSISTANT.proposalRequest}</em>. Nothing is changed yet.
            </li>
            <li>
              The <L>{ASSISTANT.proposalHeading}</L> under the answer lists the records it would change and whether it can
              be applied. Choose <L>{ASSISTANT.reviewProposal}</L> to open the review page. See{" "}
              <See anchor="change-review" />.
            </li>
            <li>
              The review page shows each change exactly: titles, text differences, structured fields, canon status, and
              the saved version each change expects. Records that may need review are listed under{" "}
              <em>{REVIEW.affectedHeading}</em>; they are not changed.
            </li>
            <li>
              If the proposal adds or changes canon, the review summary lists which records and asks you to tick{" "}
              <L>{REVIEW.confirmCanon}</L>.
            </li>
            <li>
              Choose <L>{REVIEW.apply("N")}</L>. That applies exactly the changes shown, as one package. There is no
              further question.
            </li>
            <li>
              The result lists each changed record with its old and new saved version, and the items added to review.
              The proposal under the answer then shows it was applied, and the package appears under{" "}
              <L>{NAV.history}</L>. <L>{REVIEW.backToDiscussion}</L> returns to the proposal in its conversation.
            </li>
          </ol>
          <ul>
            <li>
              Saying yes in the conversation does not apply a proposal. Only <L>{REVIEW.apply("N")}</L> on the review page
              does.
            </li>
            <li>
              The app, not the assistant, sets the package ID, the project, the saved versions expected, and the
              approval. Proposals never unlock protected records and never change manuscript chapters. A proposal that
              touches a protected record shows the problem and cannot be applied.
            </li>
            <li>
              New records start as proposed unless you asked for something else. Promoting a record to approved,
              creating an approved record, or changing an approved record needs the canon tick.
            </li>
            <li>
              If a record changes after the proposal was prepared, the proposal is shown as out of date and cannot be
              applied. Go back to the discussion and choose <L>{ASSISTANT.prepare}</L> again; the new proposal uses the
              current versions.
            </li>
            <li>
              Applying twice changes nothing the second time. If applying fails part-way, nothing is saved.
            </li>
            <li>
              Other records are never rewritten to match. When a record&apos;s structured fields and its text seem to
              disagree, for example an <code>age</code> field that changes while the text still gives the old age, a
              review note is added instead.
            </li>
            <li>
              If the assistant declines, stops at the output limit, or returns something unusable, the answer says
              nothing was prepared. A failed proposal can be retried.
            </li>
            <li>
              <em>Package JSON</em> on a proposal holds the package marked proposed, with <L>{ASSISTANT.copyPackage}</L>.
              Pasted into <L>{NAV.importPackage}</L> it can be previewed, but only a package marked approved can be
              applied there.
            </li>
          </ul>
        </Sub>

        <Sub id="assistant-privacy">
          <p className="warning">{ASSISTANT.privacyNote}</p>
          <p>
            Requests ask OpenAI not to store the response for later retrieval. OpenAI still keeps request data for abuse
            monitoring, normally for up to 30 days, so this is not zero retention. See OpenAI&apos;s data controls for
            current details. The app does not write manuscript or record text to its log.
          </p>
          <p>
            The app has its own limits, set in <code>.env</code>. Each has a default, and the page shows how much is used.
          </p>
          <ul>
            <li>
              <code>ASSISTANT_MAX_INPUT_CHARS</code>: characters per request, including selections and earlier messages,
              or the text sent for proofreading (default 600,000).
            </li>
            <li>
              <code>ASSISTANT_MAX_OUTPUT_TOKENS</code>: longest answer or proofreading result (default 2,000 tokens).
            </li>
            <li>
              <code>ASSISTANT_MAX_REQUESTS_PER_HOUR</code>: requests per hour (questions, change proposals and
              proofreading), across all workspaces (default 30).
            </li>
            <li>
              <code>ASSISTANT_MONTHLY_TOKEN_CAP</code>: tokens per calendar month (UTC), across all workspaces (default
              300,000). A question is refused if its estimated size plus the longest possible answer would pass the cap.
            </li>
            <li>
              <code>ASSISTANT_REQUEST_TIMEOUT_SECONDS</code>: how long to wait for an answer (default 120).
            </li>
          </ul>
          <p>
            <L>{ASSISTANT.usageHeading}</L> on the <L>{NAV.assistant}</L> page adds up the tokens OpenAI reported for
            answers and proofreading, plus estimates for cancelled requests and requests without a report. It is this app&apos;s count, not your OpenAI bill, and the app shows no prices. The
            cap is not a hard spending cap: estimates can be wrong, and other use of the same key is not counted. Budget
            alerts in your OpenAI account are notifications, not hard caps either. Check usage in your OpenAI account.
          </p>
        </Sub>

        <Sub id="assistant-prompt-presets">
          <p>
            On the <L>{ASSISTANT.heading}</L> page, <L>{PROMPT_PRESETS.manageHeading}</L> saves reusable instruction
            lenses for this project only (not workspace-wide). Each preset has a surface: selection assist on the Write
            page, assistant chat, or Weave beat drafting.
          </p>
          <p>
            Before you send a request, choose a preset or type a one-off lens. Picking a preset fills the instruction box;
            you can edit it before sending. The lens is appended to that request&apos;s model instructions only; it does
            not change saved records or conversations. Presets are included in workspace backups when present.
          </p>
        </Sub>
      </Section>

      <Section id="chatgpt">
        <p className="warning">
          ChatGPT cannot read or update this app. You move information by hand: an export file goes to ChatGPT, and a
          change package comes back.
        </p>
        <ol>
          <li>
            Open the project and choose <L>{NAV.exportContext}</L>.
          </li>
          <li>
            Tick the records relevant to your discussion. Ticking a type name ticks all records of that type.
            Manuscript chapters and scenes start unticked. Series-shared dossiers appear with{" "}
            <code>seriesHome</code> when this book can read them.
          </li>
          <li>
            Leave <L>{EXPORT.includeSchema}</L> ticked. It tells ChatGPT the exact format to use.
          </li>
          <li>
            Choose <L>{EXPORT.generate("N")}</L>. Bundles that include character dossiers also add optional{" "}
            <code>characterContexts</code>: point-scoped psychology, voice, state, knowledge, and arcs. Prefer those
            slices over dumping every dossier field; planned and spoiler items stay out unless the export mode allows
            them. Older readers can ignore the new field.
          </li>
          <li>
            Choose <L>{EXPORT.download}</L> to save the file, or <L>{EXPORT.copy}</L>.
          </li>
          <li>Attach the file to a ChatGPT conversation, or paste the copied text.</li>
          <li>Paste the instruction below into the same message.</li>
          <li>Discuss your ideas. When you are sure, tell ChatGPT plainly which changes you approve.</li>
          <li>Ask ChatGPT to prepare a change package for the approved changes, using the format in the export.</li>
          <li>Save ChatGPT&apos;s answer as a .json file, or copy its text.</li>
          <li>
            In Story Loom, import the package with <L>{NAV.importPackage}</L>. See{" "}
            <See anchor="change-package-import" />.
          </li>
          <li>Review the differences.</li>
          <li>
            Choose <L>{REVIEW.apply("N")}</L> to apply the changes you intended.
          </li>
          <li>
            Open the changed records from the summary, then check <L>{NAV.history}</L>.
          </li>
        </ol>
        <h3>Instruction to give ChatGPT</h3>
        <pre>{CHATGPT_INSTRUCTION}</pre>
        <div>
          <CopyButton text={CHATGPT_INSTRUCTION} label="Copy instruction" />
        </div>

        <Sub id="context-export">
          <p>
            A context export is a snapshot of the records you ticked: their current text, IDs, saved-version numbers,
            canon status, and protection, plus instructions for ChatGPT. It does not stay in step with the app.
          </p>
          <p className="warning">
            After you change records (by editing, importing, or applying a package), export again and give ChatGPT the new
            file. A package built from an old export will be refused.
          </p>
          <p>
            A record whose headings carry status tags also lists them, word for word, and the export tells ChatGPT that
            those markings govern their own sections. See <See anchor="section-status" />.
          </p>
          <p>
            When exporting character dossiers, choose <L>{EXPORT.characterModeLabel}</L> (Drafting, Editorial, or
            Planning) and an optional <L>{EXPORT.storyPointLabel}</L> so point-scoped Living Profile slices match that
            chapter or scene. Drafting and Editorial exports omit unstructured dossier prose and later-series plan
            text from both the dossier body and the raw dossier fields. Planning keeps the unrestricted author view.
            Tick <L>{EXPORT.redactSpoilers}</L> when sharing a spoiler-safe bundle to strip hidden
            secrets, lived-experience notes, and planned future items from raw dossier fields. The same drafting /
            spoiler tick also deep-redacts Living World Profiles: planned history, Markdown archives, migration holds,
            source-ref excerpts, and undated or after-point current values are stripped to match what drafting assist
            would see.
          </p>
          <p>
            An export is not a backup. It leaves out earlier saved versions and unticked records, and it cannot be
            restored. For safekeeping, see <See anchor="full-backup" />.
          </p>
        </Sub>

        <Sub id="chatgpt-direct">
          <p className="warning">
            ChatGPT is not connected to this app. Choose <L>{SHELL.connections}</L> to see the checks this computer has
            actually made. A local read-only adapter is not a ChatGPT connection, and it cannot save changes.
          </p>
          <p>The page has two parts:</p>
          <ul>
            <li>
              <L>{CONNECTIONS.assistantHeading}</L> is the optional assistant inside Story Loom. See{" "}
              <See anchor="assistant" />.
            </li>
            <li>
              <L>{CONNECTIONS.chatgptHeading}</L> is ChatGPT calling Story Loom. It shows the{" "}
              <L>{CONNECTIONS.localAdapter}</L> and <L>{CONNECTIONS.chatgpt}</L> separately.
            </li>
          </ul>
          <p>The states mean:</p>
          <ul>
            <li>
              <L>{CONNECTIONS.notConfigured}</L>: the setting or grant file for that part is missing or not usable.
            </li>
            <li>
              <L>{CONNECTIONS.localAdapterReady}</L>: the read-only adapter on this computer accepted its grant and listed
              its tools. ChatGPT was not contacted.
            </li>
            <li>
              <L>{CONNECTIONS.connectionNotVerified}</L>: something is set up locally, and no live connection was checked.
            </li>
            <li>
              <L>{CONNECTIONS.disabled}</L>: the adapter is turned off, or its grant is revoked. Calls are refused.
            </li>
          </ul>
          <p>
            Under <L>{CONNECTIONS.grantHeading}</L> on the same page you choose what the adapter may read, without editing
            any file:
          </p>
          <ul>
            <li>
              <L>{CONNECTIONS.grantActive}</L>: untick it to refuse every request. Your project choices are kept for when you
              turn it on again.
            </li>
            <li>
              <L>{CONNECTIONS.grantProjects}</L>: tick each project it may read. Projects that are not ticked cannot be
              listed or read.
            </li>
            <li>
              <L>{CONNECTIONS.grantManuscript}</L>: leave it unticked to allow reference documents only (series bible,
              characters, worldbuilding and so on).
            </li>
          </ul>
          <p>
            Choose <L>{CONNECTIONS.grantSave}</L>. The settings are saved to the grant file shown on the page (normally{" "}
            <code>mcp/grant.json</code>, which is never saved to git). The adapter reads that file on every request, so a
            change applies to the next one. Reading is the only permission it can have; this page cannot give ChatGPT a
            way to save changes. If the file has been edited by hand and cannot be read, the page lists the problems
            and leaves the file alone until you fix or remove it.
          </p>
          <p>
            <Cmd script="mcp:stdio" /> speaks the read-only protocol on this computer. It does not open a network port.
            Running it does not connect ChatGPT, and the Connections page does not treat a running command as a live
            connection. Setting <code>WORDLY_MCP_DISABLED=1</code> in <code>.env</code> turns the adapter off whatever the
            page says.
          </p>
          <p>
            The adapter can list permitted projects, search reference records, read current records, list a
            document&apos;s sections and read one section at a time, and read saved versions and change history. It
            cannot apply updates. Updates from a ChatGPT conversation still come back as
            a change package you review and apply yourself. See <See anchor="change-package-import" />.
          </p>
          <p className="warning">
            Do not make the app reachable from the internet or point a tunnel or forwarding service at it. The app has no
            sign-in. Connecting ChatGPT needs a separate decision after you check your account. The assessment, including
            the account checks and the remaining decisions, is in <code>docs/future-chatgpt-connection.md</code>.
          </p>
        </Sub>
      </Section>

      <Section id="reviewing">
        <Sub id="change-package-import">
          <p>
            A change package is a file containing proposed updates, usually prepared by ChatGPT. Nothing changes until
            you apply it.
          </p>
          <ol>
            <li>
              Open the project and choose <L>{NAV.importPackage}</L>.
            </li>
            <li>Choose the package file, or paste its text into the box.</li>
            <li>
              Choose <L>{PACKAGE_IMPORT.validate}</L>. The app checks the whole package and opens the review screen.
              Nothing is saved yet.
            </li>
            <li>
              Read the changes on the review screen. See <See anchor="change-review" />.
            </li>
            <li>
              If the package lists protected records as overrides, tick <L>{REVIEW.confirmProtected}</L>
            </li>
            <li>
              Choose <L>{REVIEW.apply("N")}</L>.
            </li>
          </ol>
          <p>
            After applying you see <em>{REVIEW.applied}</em> and a summary with links to each changed record.
          </p>
          <p>
            A package is applied only if it says you approved it. One marked as proposed can be reviewed but not
            applied, so ideas cannot become canon by accident.
          </p>
          <p>
            The screen always checks and applies the text you validated. To use different text, choose{" "}
            <L>{PACKAGE_IMPORT.changeText}</L> (or <L>{REVIEW.backToPackageText}</L>), edit it, and validate again. When
            the package&apos;s source names a conversation from this project&apos;s <L>{NAV.assistant}</L>, the screen
            links to it and offers <L>{REVIEW.backToDiscussion}</L> instead.
          </p>
        </Sub>

        <Sub id="change-review">
          <p>
            The review screen is used for imported packages and for assistant proposals. It shows exactly what applying
            would do, checked against the current records. The package is applied as a whole: every change is saved, or
            none is. Choosing a record only changes which comparison you see; it never leaves a change out.
          </p>
          <p>
            At the top are the package&apos;s summary, its ID and scope, where it came from, and its state:{" "}
            <em>{REVIEW.stateReady}</em>, <em>{REVIEW.stateStale}</em>, <em>{REVIEW.stateNotApproved}</em>, or the number
            of problems. Below are three areas side by side. In a narrower window the list and summary sit beside the
            comparison, then everything stacks in one column.
          </p>
          <ul>
            <li>
              <L>{REVIEW.recordsHeading}</L> lists each record with its type and what changes, for example{" "}
              <em>Text</em>, <em>2 fields</em>, or <em>New record</em>, and marks it <em>{REVIEW.badgeManuscript}</em>,{" "}
              <em>{REVIEW.badgeStale}</em>, or <em>{REVIEW.badgeProblem}</em> where that applies. Choose one to see its
              changes. With a record
              selected, the Up and Down arrow keys, Home and End move through the list. <L>{REVIEW.previous}</L> and{" "}
              <L>{REVIEW.next}</L> do the same.
            </li>
            <li>
              The comparison shows <L>{REVIEW.detailsHeading}</L> (title, canon status, superseded-by, and structured
              fields) separately from the <L>{REVIEW.textHeading}</L>. Each detail shows a box labelled{" "}
              <em>{REVIEW.removed}</em> with the old value and a box labelled <em>{REVIEW.added}</em> with the new one.
            </li>
            <li>
              In a wide comparison the text appears in two columns: <em>{REVIEW.current("N")}</em> and{" "}
              <em>{REVIEW.afterApplying}</em>. When it is narrow the text appears once, with changes marked in place.{" "}
              <del className="diff-sample">Removed text is struck through</del> and{" "}
              <ins className="diff-sample">added text is underlined</ins>; screen readers announce them as Removed and
              Added. Line breaks and spacing are kept.
            </li>
            <li>
              Long unchanged stretches are folded into a line such as <em>{REVIEW.unchangedLines(12)}</em>. Choose it to
              show the text.
            </li>
            <li>
              A new record says <em>{REVIEW.newRecordBefore}</em> and shows the text it will have.{" "}
              <em>{REVIEW.emptyText}</em> marks a record that has no text now; <em>{REVIEW.allTextRemoved}</em> marks a
              change that empties it.
            </li>
          </ul>
          <p>
            <L>{REVIEW.summaryHeading}</L> on the right covers the whole package:
          </p>
          <ul>
            <li>How many records are updated and how many are created.</li>
            <li>
              <em>{REVIEW.manuscriptUnchanged}</em> appears only when no change touches a chapter or scene. Otherwise it
              names the manuscript records that change. Chapters that only mention a changed name are counted, not
              changed.
            </li>
            <li>
              <L>{REVIEW.protectionHeading}</L>: protected records the package changes, and whether each is listed as an
              override. A package cannot give itself permission: an override needs your tick on{" "}
              <L>{REVIEW.confirmProtected}</L>, and a protected record that is not listed cannot be changed.
            </li>
            <li>
              <L>{REVIEW.revisionsHeading}</L>: the saved version each change expects and the record&apos;s current
              version. <em>{REVIEW.revisionsVerified}</em> means they all match. The screen checks again when you come
              back to the window, every 30 seconds while it is visible, and when you choose <L>{REVIEW.checkAgain}</L>.
            </li>
            <li>
              <L>{REVIEW.affectedHeading}</L>: records that mention a changed record&apos;s title, name, or aliases, plus
              records the package lists for follow-up. They are not changed. When you apply, they are added to{" "}
              <L>{HISTORY.openReviewItems}</L>.
            </li>
          </ul>
          <p>
            <L>{REVIEW.apply("N")}</L> is available only when the package is ready and every required tick is given. It
            shows <em>{REVIEW.applying}</em> while it works, and pressing it again does nothing until the result is
            back.
          </p>
          <h3>When something is wrong</h3>
          <ul>
            <li>
              If the check finds a problem, the state shows how many and the problems are listed. There is no apply
              button. No part of the package is saved. Yellow warnings do not stop the package.
            </li>
            <li>
              If applying is refused, you see <em>{REVIEW.rejected}</em> with the reasons, and the screen checks the
              records again.
            </li>
            <li>
              If the app cannot confirm the result, for example because the connection dropped, you see that either every
              change was saved or none was, and the screen checks again to find out.
            </li>
          </ul>
        </Sub>
        <dl>
          <dt>Already applied</dt>
          <dd>
            Validating the same package again shows <em>{REVIEW.stateAlreadyApplied}</em> and the earlier result. If it
            was applied in another tab while the screen was open, applying shows <em>{REVIEW.alreadyApplied}</em> This is
            safe; nothing is changed twice.
          </dd>
          <dt>Out of date</dt>
          <dd>
            <em>{REVIEW.stateStale}</em> means a record was saved again after the package was prepared. If that happens
            while the screen is open, it also says <em>{REVIEW.becameStale}</em> The package cannot be applied, and the
            app never updates its expected versions for you. The record shows a <code>STALE_REVISION</code> problem
            naming the version the package expected. For an imported package, export the context again, give ChatGPT the
            new file, and ask for a new package. For an assistant proposal, go back to the discussion and prepare a new
            proposal. Do not edit the numbers by hand; the package was written against the older text.
          </dd>
          <dt>Package ID already used</dt>
          <dd>
            Every package has an ID. The app uses it to recognise packages it has already applied. A different package
            with a used ID is refused (<code>PACKAGE_ID_CONFLICT</code>). Ask ChatGPT for a new package ID.
          </dd>
        </dl>

        <Sub id="review-items">
          <p>
            <L>{NAV.history}</L> shows <L>{HISTORY.openReviewItems}</L>: records that might need follow-up because a
            related record changed. The app never updates related records itself.
          </p>
          <ol>
            <li>Open the record from the list.</li>
            <li>Decide whether it needs a change, and edit it if so.</li>
            <li>
              Back on <L>{NAV.history}</L>, choose <L>{HISTORY.resolve}</L>.
            </li>
          </ol>
          <p>
            <L>{HISTORY.resolve}</L> only removes the item from the list. It does not change the record. Resolved items are
            no longer shown; the resolution is noted in the <L>{HISTORY.auditLog}</L>.
          </p>
          <p>
            The same page lists <L>{HISTORY.appliedPackages}</L> and the <L>{HISTORY.auditLog}</L> of every change.
          </p>
        </Sub>
      </Section>

      <Section id="trash">
        <p>
          Nothing is deleted in one step. You first move a document, chapter, scene, project or workspace to the Trash,
          where it waits, hidden, until you restore it or delete it permanently.
        </p>
        <Sub id="move-to-trash">
          <ul>
            <li>
              <strong>A reference document, scene note, chapter or scene:</strong> open it. At the bottom of the page (on
              the writing page, at the bottom of the record details below the editor) find <L>{TRASH.sectionHeading}</L>{" "}
              and choose <L>{TRASH.moveRecord}</L>.
            </li>
            <li>
              <strong>A project:</strong> on the home page, choose the actions button (three dots) on that manuscript,
              then <L>{TRASH.moveProject}</L>.
            </li>
            <li>
              <strong>A workspace:</strong> on the home page, choose the actions button on that workspace, then{" "}
              <L>{TRASH.moveWorkspace}</L>.
            </li>
          </ul>
          <p>
            The app asks first. Choose the button that names the item, for example{" "}
            <L>{TRASH.confirmMove("Chapter 3")}</L>, or <L>{TRASH.cancel}</L>.
          </p>
          <ul>
            <li>
              A chapter takes its scenes and all their notes with it; a scene takes its notes. The confirmation lists
              them. They come back together when you restore it.
            </li>
            <li>
              If anything being moved is protected (chapters and scenes are, by default), tick{" "}
              <L>{TRASH.unlockProtected}</L> first.
            </li>
            <li>
              A project or workspace takes everything in it. Its records keep their own state, so a document that was
              already in the Trash stays there when the project comes back.
            </li>
          </ul>
          <p>
            Anything in the Trash disappears from the home page, the navigation, lists, search, word counts, PDF and
            context exports, the assistant, linked references, open review items and the ChatGPT adapter. Change packages
            and imports cannot change it or use it as a parent. Nothing is removed: its saved versions, images, links and
            history are kept, and it is still included in backups.
          </p>
        </Sub>
        <Sub id="trash-page">
          <p>
            Open <L>{SHELL.settings}</L> at the bottom of the left navigation, then choose <L>{SHELL.trash}</L>. The page lists
            workspaces, series, projects, and documents, chapters and scenes in the Trash, with when each was moved.
          </p>
          <ul>
            <li>
              <L>{TRASH.restore}</L> puts it back where it was, unchanged. A scene whose chapter is also in the Trash
              cannot come back on its own: restore the chapter first. The same goes for a project in a workspace in the
              Trash. Restoring a series opens a preview first. Restore the workspace first if that workspace is also in
              the Trash.
            </li>
            <li>
              <L>{TRASH.downloadBackup}</L> beside a workspace downloads a backup file of it, as on the{" "}
              <L>{SHELL.backups}</L> page.
            </li>
            <li>
              <L>{TRASH.deletePermanently}</L> asks you to confirm, then removes the item and everything inside it from the
              database: its saved versions, images, links, imported files, review items and proofreading records.
            </li>
            <li>
              <L>{TRASH.emptyTrash}</L> does the same for everything on the page at once.
            </li>
          </ul>
          <p>
            Before deleting anything permanently, the app writes a full backup to a new folder under <code>backups/</code>{" "}
            in the Story Loom folder, named with the date and <code>before-permanent-delete</code>. It holds a copy of
            the database file and one backup file per workspace, including everything in the Trash. If the backup cannot
            be written, nothing is deleted. When deletion finishes, the page names the folder. To get something back, restore
            its workspace from that folder on the <L>{SHELL.backups}</L> page (see <See anchor="restore" />).
          </p>
          <p>
            A document cannot be deleted permanently while another record is marked superseded by it. The page says which
            record; change that record&apos;s status first. A series can be deleted permanently only when it is in the
            Trash and has no memberships. A book that still belongs to a series cannot be deleted permanently. A
            workspace that still contains a series cannot be deleted permanently. The page names the blocking series or
            membership. Before a series is deleted permanently, the Trash page names the series-owned editorial rows
            and any surviving book exceptions, dismissals, and thresholds that cite those series preferences. Those
            surviving book rows stay, and their citations of the removed series preferences are reported as unresolved.
            They are not deleted, reassigned, or turned into new preferences. A book cannot be deleted permanently while a surviving reference still needs that book as
            historical provenance or as a recorded home change. The page names those references. Moving the book to the
            Trash does not remove that history.
          </p>
        </Sub>
      </Section>

      <Section id="backup">
        <Sub id="full-backup">
          <p>A workspace backup is a restorable copy of one workspace.</p>
          <ol>
            <li>
              Open <L>{SHELL.settings}</L> at the bottom of the left navigation, then choose <L>{SHELL.backups}</L>.
            </li>
            <li>
              Under <L>{BACKUP.downloadHeading}</L>, choose the workspace name.
            </li>
            <li>
              Your browser downloads a file ending in <code>.wordly-backup.json</code>.
            </li>
          </ol>
          <p>
            It holds everything in that workspace: projects, records, every saved version and where it came from, canon
            status, protection, applied change packages, the audit log, open review items, the original imported files,
            images attached to documents, the project and workspace dictionaries, assistant conversations,
            messages, context items, proposals, and proofreading runs. Each file covers one workspace. Older backups
            that omit one of those sections restore without those rows.
            Anything in the Trash is included and is still in the Trash after a restore; a restored workspace itself
            always starts outside the Trash. A workspace in the Trash is not listed here; download its backup from the{" "}
            <L>{SHELL.trash}</L> page.
          </p>
          <p>
            A version 2 or version 3 download is refused when a series-scoped reference points at another project that does not share
            a confirmed series membership. The stored series name is not membership. Nothing in the workspace is deleted
            to make the download succeed. The SQLite snapshot from a full backup remains the complete copy.
            Restore accepts a Weave citation of a series-shared World record when the citing book and the record home
            share confirmed series membership. Same-book Weave citations stay valid. A missing, book-scoped sibling,
            detached, or unconfirmed Weave citation refuses restore and writes nothing. Existing Weave links, manuscript
            links, pins, and citations are not rewritten.
          </p>
          <p>
            Restore keeps each saved version&apos;s original provenance. If a reference later lives in another book, restore
            accepts that difference only when the backup contains a complete, validated ownership-transfer history for
            that reference. Workspaces without that history still require every saved version to belong to the
            reference&apos;s current book. An older application that still requires that match will refuse a backup of a
            transferred workspace. Use the SQLite snapshot from before the transfer to roll back to that older
            application. The checksum detects accidental file damage; it does not prove the file was not rewritten.
          </p>
          <p>{BACKUP.seriesPortableNote}</p>
          <details>
            <summary>Backing up every workspace at once</summary>
            <p>
              Run <Cmd script="db:backup" />. It only reads your data. It writes a folder under <code>backups/</code>{" "}
              in the Story Loom folder with a copy of the database file and one backup file per workspace. If a
              workspace file cannot be restored, the database copy stays in that folder and the command reports that the
              portable backup was not published.
            </p>
          </details>
          <p>Make a backup before importing many files, before applying a large package, and at the end of a work session.</p>
          <p className="warning">
            A backup on this computer will not help if the computer is lost or broken. Copy backup files to another place
            you control, such as an external drive.
          </p>
          <p>
            A backup is different from a context export. A backup is for safekeeping and can be restored. A context
            export is a snapshot of selected records for ChatGPT and cannot be restored.
          </p>
        </Sub>

        <Sub id="backup-mirror">
          <p>
            On <L>{SHELL.backups}</L>, <L>{BACKUP.mirrorHeading}</L> can copy each <strong>full</strong> backup into
            another folder after it is written under <code>backups/</code>. That folder can live inside Dropbox, OneDrive,
            or any path you choose. The repository includes <code>docs/backup-sync.md</code> with the same workflow for
            terminal use.
          </p>
          <p>{BACKUP.mirrorWarning}</p>
          <ul>
            <li>
              Mirroring applies to <Cmd script="db:backup" />, pre-migrate backups, and backups before permanent delete.
              It does not apply to workspace JSON downloads from this page.
            </li>
            <li>
              Check a mirrored folder with <code>pnpm db:verify-backup</code> and the timestamped subfolder path before
              you rely on it for a restore.
            </li>
            <li>
              <code>WORDLY_BACKUP_MIRROR_DIR</code> in <code>.env</code> overrides the path saved in the app.
            </li>
          </ul>
        </Sub>

        <Sub id="rolling-backup">
          <p>
            <L>{BACKUP.rollingLead}</L> Save the retention count and enable the schedule on <L>{SHELL.settings}</L> or
            on <L>{SHELL.backups}</L>. Use <L>{BACKUP.rollingRunNow}</L> on the web to run one immediately.
          </p>
          <p>{BACKUP.rollingDesktopNote}</p>
        </Sub>

        <Sub id="sync-bundle">
          <p>
            <L>{BACKUP.syncLead}</L> Download <L>{BACKUP.syncExportLink}</L> for a workspace, move the JSON to another
            computer, then use <L>{BACKUP.syncHeading}</L> to inspect differences. Merging builds a change package and
            applies only what you confirm—it never overwrites the SQLite file directly.
          </p>
        </Sub>

        <Sub id="restore">
          <p>Restoring adds a copy of the backup as a new workspace. It never overwrites your current work.</p>
          <ol>
            <li>
              Open <L>{SHELL.settings}</L> at the bottom of the left navigation, then choose <L>{SHELL.backups}</L>.
            </li>
            <li>
              Under <L>{BACKUP.restoreHeading}</L>, choose the backup file.
            </li>
            <li>The app checks the whole file and shows what it contains. Nothing is saved yet.</li>
            <li>Check or change the name for the restored workspace.</li>
            <li>
              Choose <L>{BACKUP.restore}</L>.
            </li>
          </ol>
          <p>
            The restored workspace appears on the home page beside your existing ones. Its records get new IDs, so export
            context again from the restored copy before using ChatGPT with it. Typed links inside Living World Profiles,
            character development, and saved collection filters are rewired to those new IDs; archive notes and other
            prose that merely mention an old id stay as written.
            A version 3 backup restores only when the editorial vocabulary tables are already present. Restore does not
            migrate the database. Optional unresolved editorial citations and unresolved named-book knowledge IDs are
            kept and reported after restore.
          </p>
          <p>
            Applying migrations with <code>pnpm db:deploy</code> takes a full backup first. That snapshot keeps compile
            layout choices even when a newer column such as book theme is not on the database yet, and it stops if a
            continuity or world-contradiction table cannot be read for an unexpected reason.
          </p>
          <details>
            <summary>Checking a backup from the terminal</summary>
            <p>
              <Cmd script="db:restore" args="<file> --dry-run" /> checks a backup and summarises it without changing
              anything. <Cmd script="db:restore" args="<file> --new-database <path>" /> restores it into a separate new
              database file, keeping the original IDs. A successful terminal restore also reports any unresolved
              editorial citations and unresolved named-book knowledge IDs kept from the backup.
            </p>
          </details>
        </Sub>
      </Section>

      <Section id="troubleshooting">
        <dl>
          <dt>The app will not open</dt>
          <dd>
            If the browser cannot connect, the app is not running. Run <Cmd script="dev" /> in the Story Loom folder,
            wait until it is ready, then open the address the terminal shows (normally <a href={APP_URL}>{APP_URL}</a>).
            If the terminal says port 2112 is in use, something else is using that port. Often it is the app
            itself, still running in another terminal; use that copy, or stop it with <kbd>Ctrl</kbd>+<kbd>C</kbd> there
            and start again, rather than keeping two copies running. If an error mentions the database, run{" "}
            <Cmd script="db:info" /> to see which file is used and check <code>.env</code>. Do not delete the database.
          </dd>

          <dt>A file will not import</dt>
          <dd>
            Read the message beside the file. Only <code>.md</code> and <code>.markdown</code> files that are not empty
            and are under 5 MB can be imported. Every file needs a type, canon status, protection, and action. Only
            reference types are allowed. A replacement must keep the record&apos;s type. See{" "}
            <See anchor="importing" />.
          </dd>

          <dt>A possible duplicate appears</dt>
          <dd>
            Open the linked record and compare. Then choose <L>{MARKDOWN_IMPORT.createNew}</L>,{" "}
            <L>{MARKDOWN_IMPORT.replacePrefix}</L>, or <L>{MARKDOWN_IMPORT.skip}</L>. See <See anchor="duplicates" />.
          </dd>

          <dt>An update is based on an older saved version</dt>
          <dd>
            The record was saved after you started (in another tab, by an import, or by a package). On a record page,
            copy your typing, reload the page, paste your changes into the newest version, and save. For a change
            package, export the context again and ask ChatGPT for a new package.
          </dd>

          <dt>A package was already applied</dt>
          <dd>
            Nothing more is needed; it will not be applied twice. If you meant to make new changes, ask ChatGPT for a new
            package with a new package ID.
          </dd>

          <dt>A record is protected</dt>
          <dd>
            On the record page, tick <L>{RECORD.unlockProtected}</L> and save again. For imports and packages, tick the
            confirmation box before applying. A package can only change a protected record if it lists that record as
            allowed, so ask ChatGPT for that only when you mean it. See <See anchor="protection" />.
          </dd>

          <dt>A replacement left a structured field unchanged</dt>
          <dd>
            This is expected. Replacing a record from a Markdown file changes only its title, text, and canon status.
            Edit the field in <L>{RECORD.editHeading}</L> on the record page and save.
          </dd>

          <dt>An expected related record was not flagged</dt>
          <dd>
            The app only looks for related records when a change package is applied, not when you edit or import. It
            finds exact matches of the changed record&apos;s title, <code>name</code>, or <code>aliases</code> (three or
            more characters). Nicknames that are not listed as aliases and pronouns are missed. Add aliases to the
            record&apos;s structured fields, ask ChatGPT to list related records in the package, and check related records
            yourself.
          </dd>

          <dt>Spelling mistakes are not underlined</dt>
          <dd>
            Look at <L>{SPELLING.checker}</L>. With <L>{SPELL_CHECKERS[0].label}</L>, the box beside it says{" "}
            <em>{SPELLING.loading}</em> until the word list has loaded; underlines appear a moment after you stop typing.
            If it says the checker could not start, reload the page; if that keeps happening, the word list files may be
            missing, so stop the app, run <code>pnpm install</code>, and start it again. With{" "}
            <L>{SPELL_CHECKERS[1].label}</L>, checking is done by your browser: check that spell check is turned on in
            its settings and that the English you chose in <L>{WRITING.spellingLanguage}</L> is installed there. Some
            browsers only underline words after you click into the text box. See <See anchor="spelling" />.
          </dd>

          <dt>A name is underlined even though it is in the dictionary</dt>
          <dd>
            Compare the spelling and capitals letter by letter with the entry on the <L>{NAV.dictionary}</L> page. With{" "}
            <L>{DICTIONARY.matchCase}</L> ticked, &ldquo;ALDRETH&rdquo; is not the same as &ldquo;Aldreth&rdquo;. A
            project word is not accepted in other projects; move it to the workspace dictionary with{" "}
            <L>{DICTIONARY.edit}</L> if the whole series uses it. The browser&apos;s checker never uses your dictionary.
            See <See anchor="dictionary" />.
          </dd>

          <dt>A backup will not restore</dt>
          <dd>
            You see <em>{BACKUP.cannotRestore}</em> Your existing work is unchanged. Make sure the file ends in{" "}
            <code>.wordly-backup.json</code> and is not a context export. The file must be exactly as downloaded; any edit
            makes the check fail. Try another backup, or run <Cmd script="db:restore" args="<file> --dry-run" /> for a
            detailed report.
          </dd>

          <dt>The assistant says it is not set up</dt>
          <dd>
            The page lists what is missing. Open <L>{SETTINGS.heading}</L> and save your own API key and model, or set{" "}
            <code>WORDLY_OPENAI_API_KEY</code> and <code>OPENAI_MODEL</code> in <code>.env</code> and restart. A key under
            the older name <code>OPENAI_API_KEY</code> is not used. Settings values apply without a restart;{" "}
            <code>.env</code> alone still needs a restart. See <See anchor="assistant-setup" />.
          </dd>

          <dt>An assistant answer failed</dt>
          <dd>
            Read the reason under the answer. A rejected key (401) or missing model (404) means the key or model on{" "}
            <L>{SETTINGS.heading}</L> (or in <code>.env</code>) needs fixing. A rate limit or quota message (429) comes
            from OpenAI: wait, or check usage and billing in your OpenAI account. For connection or timeout errors, check
            the internet connection and choose <L>{ASSISTANT.retry}</L>.
          </dd>

          <dt>A change proposal cannot be applied</dt>
          <dd>
            Choose <L>{ASSISTANT.reviewProposal}</L> and read the problems on the review page. <em>{REVIEW.stateStale}</em>{" "}
            means a record changed after the proposal was prepared: go back to the discussion and prepare a new proposal.
            A protected record must be changed by hand, or unprotected first. A canon change needs{" "}
            <L>{REVIEW.confirmCanon}</L> ticked. See <See anchor="change-review" />.
          </dd>

          <dt>The assistant refuses a question</dt>
          <dd>
            If it is too large, untick records or earlier messages, or use a shorter passage; the message lists each
            item&apos;s size. If the hourly limit or the monthly cap is reached, wait, or raise the limit in{" "}
            <code>.env</code> and restart. See <See anchor="assistant-privacy" />.
          </dd>

          <dt>The proofreading buttons are unavailable</dt>
          <dd>
            If the box says the assistant is not set up, see <See anchor="assistant-setup" />. If you have unsaved
            changes, save first. <L>{PROOFREAD.proofreadSelection}</L> needs text selected in the text box. If the text is
            over the request limit, select a shorter part; nothing is cut automatically.
          </dd>

          <dt>A proofreading suggestion cannot be accepted</dt>
          <dd>
            If it is marked <em>{PROOFREAD.stale}</em>, the text there changed after proofreading: save and proofread
            again. On a protected record, tick <L>{RECORD.unlockProtected}</L> first. If proofreading was refused because
            the record was saved elsewhere, reload the page. See <See anchor="proofreading" />.
          </dd>
        </dl>
      </Section>

      <Section id="limitations">
        <ul>
          <li>
            ChatGPT cannot reach this app (see <See anchor="chatgpt-direct" />). The local read-only adapter does not
            save changes and is not a ChatGPT connection. There is no cloud sync and no accounts. The app runs on this
            computer only. The optional assistant sends what you select to OpenAI, and nothing else.
          </li>
          <li>
            The assistant changes records only through a change proposal you apply, and only reference records it was
            given. Assistant conversations, messages, context items, proposals, and proofreading runs are included in
            workspace backups when present. Older backups that omit them restore without those rows. Applied changes
            are saved as record revisions either way.
          </li>
          <li>
            Field and text disagreements are found only for simple values (numbers and short text) in records a
            proposal changes.
          </li>
          <li>
            Change packages and the assistant cannot rename a workspace or manuscript, and they cannot move anything
            to the Trash or delete it; only you can, in the app.
          </li>
          <li>
            Deleting permanently removes the item&apos;s whole history from the database, including its entries in{" "}
            <L>{NAV.history}</L> when a whole project or workspace goes. Only the backup made just before keeps it.
          </li>
          <li>
            Unlocked chapters and scenes autosave while you pause; protected records still need Save with the protection
            tick. Separately, while you type, this browser keeps a local copy of unsaved title, text, and structured
            fields for the open record. That copy is not a revision and is not in a backup. After a reload, Restore
            local draft or Discard offers that copy when it differs from the saved record. Restoring an earlier saved
            version only helps when its title or text (or structured fields, if you tick that box) differs from the
            current saved version.
          </li>
          <li>
            Chapter files can be imported as chapters (see <See anchor="import-chapters" />), but scenes cannot, and
            chapters and scenes are exported as PDF, DOCX, or EPUB from <L>{NAV.exportPdf}</L>. Selected references can
            also download as DOCX, EPUB, or a Markdown zip. A chapter imported later goes after the existing ones until
            you move it.
          </li>
          <li>
            A chapter that still has scenes cannot
            become a scene, and only two scenes in the same chapter and draft can be merged. Split, merge, convert, and
            extract-selection-as-scene need the protection tick. Split also needs saved text with words on both sides of
            the cursor. Extract needs a non-empty selection on a chapter.
          </li>
          <li>
            Chapters, scenes, and references can store images. Use <code>![description](image:name)</code> in the text.
            Images cannot be cropped, resized or renamed in the app. Manuscript and reference PDFs, DOCX, and EPUB include
            PNG and JPEG images where the text shows them; GIF and WebP are listed by name instead. Manuscript trim,
            margins, headers, contents, themes, and which chapters to include are set on the compile profile.
          </li>
          <li>
            Formatting buttons exist only for chapters and scenes, and there is no underline. Reference pages show common
            Markdown only: headings written with <code>#</code>, lists, tables, block quotes, links, emphasis and code.
            Headings underlined with <code>===</code> or <code>---</code>, and code marked only by indenting, are not
            recognised as headings or code.
          </li>
          <li>
            A series reference can be read in a sibling book and edited only in the book that owns it.{" "}
            <L>{SHELL.world}</L> categories are the document types. There are no separate categories for places, magic
            or other subjects. Optional outlines add headings inside the document you already have; they do not change
            its type. The reference inspector has Overview, Sections, Images, Relationships, and Established in when
            the record supports it. <L>{INFOBOX.heading}</L> at the top of a reference page summarizes kind fields,
            aliases, accepted established facts, relationships, map presence, and the first manuscript appearance from
            name matches; pending or dismissed facts are omitted. Open questions still come from an{" "}
            <L>{INFOBOX.openQuestions}</L> heading in the text, not a separate tab. Maps can be browsed, zoomed, and marked with points, routes, areas, and labels. Freehand drawing
            is not available. Marker positions are not travel times. <L>{WORLD.mapMeasure}</L> and{" "}
            <L>{WORLD.mapRouteLength}</L> estimate distance from the scale bar you set and label that estimate. Maps use author-defined{" "}
            <L>{WORLD.mapLayers}</L>, an optional labelled <L>{WORLD.mapScale}</L> bar, and a{" "}
            <L>{WORLD.mapGeography}</L> list from <em>part_of</em> links. A marker can list chapters and scenes assigned
            to its place. That list is not mentions, linked references, or planned events, and it does not invent a
            story date. The story timeline can leave an event&apos;s time unknown, can use structured in-world dates from{" "}
            <See anchor="world-calendar" />, and can order events without following the manuscript. A planned event stays
            marked. <L>{WORLD.showOnMap}</L> is offered only when a linked place has a marker. A separate{" "}
            <See anchor="relationship-views" /> page graphs place and record relationships only (not mentions).{" "}
            <See anchor="world-names" /> suggests names but never saves them until you add a dictionary entry or create a
            dossier.
          </li>
          <li>
            Closing the tab warns when the editor has unsaved changes. The browser&apos;s Back button does not. A local
            copy may still be offered the next time you open that record in this browser.
          </li>
          <li>
            In one chapter or scene, find and replace works on that record&apos;s text only. Across the manuscript, use{" "}
            <L>{MANUSCRIPT_REPLACE.heading}</L> (saved versions only; a regular expression is optional and refused when it is unsafe).
          </li>
          <li>
            <L>{PROOFREAD.heading}</L> checks spelling, grammar and punctuation only, in one record&apos;s saved text at a
            time. <L>{STYLE_CHECK.heading}</L>, <L>{SENSORY_ANALYSIS.heading}</L>, <L>{MANUSCRIPT_REVIEW.heading}</L>, and{" "}
            <L>{CONTINUITY.nav}</L> are separate and do not change the manuscript. Suggestions are not kept after you
            leave the page.
          </li>
          <li>
            Spelling is checked in US or UK English only. The Story Loom checker and your dictionary apply to a record&apos;s
            text box; titles and <L>{RECORD.newRecordHeading}</L> use the browser&apos;s checker. There is no grammar
            checking while you type.
          </li>
          <li>
            Dictionary entries are single words or exact multi-word phrases. &ldquo;{SPELLING.ignoreOnce}&rdquo; lasts until
            the page is reloaded.
          </li>
          <li>
            <L>{WORLD.searchReferences}</L> on World filters titles in the column; press <kbd>Enter</kbd> to search saved
            text in World documents only. <L>{PROJECT_SEARCH.heading}</L> (<See anchor="project-search" />) searches a wider
            set across the project. The manuscript column filters chapters and scenes by title, and the{" "}
            <L>{WRITE.references}</L> tab filters reference records by title or type. The local read-only adapter can
            search reference records its grant allows.
          </li>
          <li>Canon status applies to a whole record, not to parts of it.</li>
          <li>Related records are found only by exact names, and only when a change package is applied.</li>
          <li>Resolved review items are not shown in the list.</li>
          <li>In the app, each backup covers one workspace.</li>
        </ul>
      </Section>
    </div>
  );
}
