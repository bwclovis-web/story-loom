# Current design package

Workstream: design.
Package: UI-06 reference workspaces.
Status: UI-06 reference workspaces accepted. The corrected combined WP7e, SL2-030-A, and UI-06 release, including the Windows compatibility correction, is accepted. Isolated integration, presentation corrections, WP7e reconciliation, and the final smoke check are complete.
Baseline: `ff648fabdbe72e81a1a09da87eb78afce122288f` (`design/ui-06-baseline`).
Verification baseline: `ff648fabdbe72e81a1a09da87eb78afce122288f` plus accepted repair `2050002eb13916f26c00a8c6a4b8cccfa2beed2e` (`origin/repair/sc-source-completeness`).
Historical accepted functional baseline at UI-06 acceptance: `b0ed26785934ac684283bb45c1669cc060e49550`. Previous published documentation baseline: `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`. Previous published repository baseline: `9ebb6410ac06ec5f391aa839e6fdb756747db49c`. Current published repository baseline: `d7e71014049f885d04be4e22382c13cbefb02794`. Application release commit `6f640a6dad14ae9238927f58ee5404a047309ef2`.
Date: 2026-12-19.
Approving author: explicit author instruction for the first bounded UI-06 stage; later repair incorporation; later acceptance of the refined Storybook visual direction; later authorization to correct two outstanding defects and integrate on an isolated runtime; later acceptance of bounded A2 connectivity at `0cc8bb85b890fabaae06ce4e56cf0759bac181e6`; later authorization of bounded presentation corrections; later authorization of the final bounded presentation and acceptance correction pass; later acceptance of bounded WP7e at `d6170eb168865492e2cf188f1d3bdee4301bf7c1`; later approval of the bounded UI-06 implementation and visual direction subject to the reconciled-build smoke check; later formal UI-06 acceptance after that smoke check passed.

Functional authority remains `docs/development/CURRENT-INCREMENT.md`. This record does not advance that increment, does not revoke A2 SL2-018 or any other functional package, and does not certify A-G01 through A-G16. The accepted design baseline remains `ff648fa`. The formally accepted functional baseline at UI-06 acceptance remains `b0ed26785934ac684283bb45c1669cc060e49550`. Previous published documentation baseline is `8f49ea8065aee6a8727e1a2b0054f9c33e46e884`. Previous published repository baseline is `9ebb6410ac06ec5f391aa839e6fdb756747db49c`. Current published repository baseline is `d7e71014049f885d04be4e22382c13cbefb02794`. The published application release is `6f640a6dad14ae9238927f58ee5404a047309ef2`. Production UI-07, UI-08, and UI-09 remain unauthorized. WP7e landed on the earlier functional baseline `d6170eb168865492e2cf188f1d3bdee4301bf7c1` and remains incorporated. This isolated combined candidate also incorporates accepted SL2-030-A from local `main` at `ebf6c6d3091b6bd04da34703ac4337621e1cdd33`. The first combined typecheck and isolated production build failed on this Windows checkout because `referenceWorkspace/` collided with `ReferenceWorkspace.tsx`. The author then authorized a bounded module-path repair: the UI-06 directory is now `referenceWorkspaceUi`, and `ReferenceWorkspace.tsx` is unchanged. Corrected-candidate typecheck and isolated production build passed, BUILD_ID `mHLLRNtWElXilKjvA0q_d`. Accepted UI-06 presentation and behavior stay. The author later accepted that corrected combined release, including the Windows compatibility correction. Combined keyboard verification remains incomplete. The deferred non-integer population save defect stays open. An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`. Historical UI-06 acceptance wording stays unchanged. Isolated UI-07 design exploration, including a later specification and Storybook work, may be authorized on this design track without authorizing production UI-07 implementation. Production UI-07 shell and navigation migration remains unauthorized. Production design documentation under `docs/design/production/` stays as recovered on the design baseline.

D0 remains open. PDS-01 through PDS-09 remain approved design direction. UI-02 remains accepted at `250ccb79cb61157913a0ddd7da5fe4a9f5315c65`. UI-03 remains accepted at `ea093a460ca7d5f02fec949fda5a45d1798cb510`. UI-04 core palettes remain accepted at `766c42cb2d8c0cc12a81b8acc96b700d478b0208`. UI-04b remains accepted at `3e9802db1394c0f2d92c166310be6ad5982cebc4`. UI-04c remains accepted at `142221281e87738f6567129e648211572077b58d`. UI-05 remains accepted. The A2 SL2-018 picker remains accepted at `de3cba76365062c7f42a2223616041562c389d7c`. Production design documentation recovery remains accepted. UI-06 is accepted. Isolated UI-07 design exploration is not yet authorized. Production UI-07 implementation, UI-08, and UI-09 remain unauthorized. UI-08 retains the other eight approved appearances.

## Stage 1 authorization

The author authorized the first bounded UI-06 stage only:

- Implement reusable reference workspace components and synthetic Storybook compositions, not disposable mockups.
- SEL-03 cards with the existing table secondary.
- SEL-01 tabbed workspace.
- SEL-02 navigator.
- Living World Profile read and edit.
- Optional Document and Living World Profile read-only workspace.
- Initial 55:45 desktop split, accessible resizing, and responsive tab fallback.
- Reference typography with available local fonts and fallbacks.
- UI-05 families, density, and atmosphere.
- Storybook for RW-01 through RW-07.

Reuse approved specs in `docs/design/production/`, existing components, and appearance contracts. Do not invent schema fields or placeholder functionality. Do not download fonts, use external font services, bundle unreviewed fonts, or change manuscript typography.

The functional workstream temporarily owns `src/app/globals.css`. Use scoped component styling where practical. Prepare Help, outline, labels, and `PROGRESS.md` changes in this isolated worktree if needed, without overwriting functional changes. Preserve headers, routes, navigation, record IDs, permissions, revision protection, and the accepted picker.

Exclude Visual Loom, maps, timelines, Weave, specialist World tools, UI-07 through UI-09, new A2 connectivity, and schema changes. The accepted source-completeness repair restores the previously ignored Weave build routes; that repair adds no design requirements and is not UI-06 Weave migration.

First review gate: produce the Storybook gallery covering collections, navigation, profiles, split view, narrow layouts, and the four accepted appearances. Run applicable targeted tests and typecheck on isolated disposable data. Do not open `prisma/dev.db` or port 2112. Do not commit, push, deploy, or migrate before acceptance.

The earlier stage-1 stop gate required a halt after the Storybook gallery for author visual review. That gallery review has now occurred. The stage-1 prohibition on reference workspace integration is superseded only to the extent authorized in the later sections below.

## Accepted Storybook visual direction

The author accepted the refined UI-06 Storybook visual direction and reusable component composition. That acceptance covers the gallery direction only. It does not constitute final UI-06 acceptance.

Independent split-pane scrolling and active section navigator synchronization were outstanding at Storybook acceptance. Those two defects were later corrected and verified in Storybook before isolated integration. That later correction does not constitute final UI-06 acceptance.

## Authorized defect correction and isolated integration

After the two outstanding corrections verify, bounded integration into the existing reference workspaces is authorized on an isolated runtime with disposable data. Isolated application preview and associated verification are authorized.

Authorized integration surfaces:

- World hub reference entry points
- Reference collection cards and the existing secondary table
- Individual tabbed reference workspace
- Markdown section navigator
- Living World Profile read and edit presentation
- Character development profile read and edit presentation
- Optional combined read-only document and profile workspace

The current UI-06 specification and previously communicated production quality targets remain in force:

- Contextual image sizing, cropping, and framing using actual available record artwork
- Strong editorial typography and readable Markdown hierarchy
- Consistent card composition, aligned metadata, and action placement
- Clear character and world-reference profile identity using existing data
- Efficient grouped profile information with appropriate approval and provenance metadata already present in the schemas
- Reliable independent split scrolling and accurate section navigation
- Accessible keyboard interaction, focus states, and restrained transitions
- Responsive layouts useful at realistic desktop and narrow widths
- Consistent application of approved UI-05 theme tokens and appearance settings

Preserve separate character-development and Living World Profile schemas. Keep Show empty fields as a read-only presentation preference. Use existing record artwork where available. Keep references without artwork visually complete. Do not ship synthetic Storybook fixture images as application default assets. Preserve UI-05 appearance settings, typography fallbacks, routes, headers, permissions, revisions, protection, functional behavior, accepted picker functionality, and A2 compatibility. Do not invent fields, change theme colours, redesign headers, or modify navigation.

Do not redesign the application shell, global navigation, Visual Loom, Weave, maps, timelines, or specialist World tools. Do not implement UI-07, UI-08, or UI-09. Do not add relationships, schema changes, or new connectivity capabilities. New A2 connectivity and architectural changes remain outside scope. Coordinate shared Help, labels, outline, `PROGRESS.md`, and `globals.css` with the functional workstream: do not change those shared files unless the change is required for this integration, and if so record exactly what changed and why.

## Accepted source-completeness repair

The author instructed this worktree to incorporate the accepted independent repair from `origin/repair/sc-source-completeness` at `2050002eb13916f26c00a8c6a4b8cccfa2beed2e`. Fetch confirmed that SHA. The repair is exactly three files:

- `.gitignore` — `/build/` and `/references/` so application route folders named `build` or `references` are not ignored.
- `src/app/projects/[projectId]/plan/weave/build/page.tsx`
- `src/app/projects/[projectId]/plan/weave/build/[runId]/page.tsx`

The repair parent is `c3cb2fa`, a sibling of `ff648fa`. It was applied onto this worktree without switching to `main` and without taking unaccepted A2 connectivity. HEAD remains `ff648fa`. The repair adds no design requirements. UI-06 scope and acceptance restrictions stay unchanged except as later authorized above.

## Accepted documentation recovery preserved

The production design documentation recovery remains accepted within its verified scope:

- Track the approved production design specifications under `docs/design/production/`.
- Preserve PDS-01 through PDS-09, the original roadmap, design baseline, and acceptance criteria verbatim.
- Include the approved token contracts and component inventory as proposed contracts, distinct from implemented UI-05 behavior.
- Keep sanitized visual inventory and source manifest copies that preserve IDs, checksums, approved-use limitations, and provenance.
- Keep all 68 original images local and untracked.
- Record reconciliation findings without rewriting previously approved decisions.
- Identify the PDS-09 reference to `CURSOR-REVIEW-PROMPT.md` as a local-only historical artifact.

## UI-05 acceptance preserved

UI-05 remains accepted within its verified and author-reviewed scope. HEAD at UI-05 acceptance remains `36dcb43f17e5b18c264bbcf4268cd4ac4fc57622`. Live appearance landed in `c3cb2fa`.

- Four supported appearances: Author's Study Light, Author's Study Dark, Literary Atelier Light, and Literary Atelier Dark.
- Independent family, light/dark/system appearance, density, and atmosphere.
- Existing `wordly-theme` cookie, Light fallback, and saved preferences. Unset family keeps the current live tokens.
- Bounded appearance settings on Settings, with live preview and reset.
- Existing shared components reused. Current routes, GlobalNav, LandingHeader, and ProjectPageHeader kept.
- Help, labels, and PROGRESS updated for the appearance workflow. Accepted A2 picker documentation stays.

UI-05 known limitations remain: atmosphere ornamentation is a technical CSS demonstration; density and atmosphere restyle selected existing selectors; typography hierarchy and workspace-specific visual treatments remain later redesign work except as named in this UI-06 package; WCAG conformance is not certified; the remaining eight appearances stay with UI-08.

## Accepted A2 functional baseline

The author later accepted bounded A2 connectivity and named `0cc8bb85b890fabaae06ce4e56cf0759bac181e6` as the accepted application baseline. Fetch confirmed that SHA on `origin/main`. The isolated UI-06 worktree reconciled that baseline with an uncommitted merge. That earlier reconciliation did not by itself grant final UI-06 acceptance.

## Isolated integration and later presentation corrections

After the Storybook corrections verified, the author authorized isolated integration of the accepted reference workspace components. The author later withheld final UI-06 acceptance and authorized bounded presentation corrections, then a final bounded presentation and acceptance correction pass.

That final pass corrected collection excerpt length and artwork placement, intermediate list presentation, combined-workspace clipping and fallback, navigator alignment, sibling infobox field labels, and read-only combined-mode actions. It did not redesign the collection, change the application shell, implement UI-07, expand functional scope, or modify the pre-existing non-integer population save path.

## Accepted WP7e functional baseline

The author accepted bounded A1-WP7e and named `d6170eb168865492e2cf188f1d3bdee4301bf7c1` as the accepted application baseline. Fetch confirmed that SHA on `origin/main`. The isolated UI-06 worktree reconciled that baseline without committing at that step. Accepted WP7e membership, mapping, assignment, template behavior, Help, and governance were preserved. Historical WP7e acceptance wording stays in the WP7e records.

## UI-06 acceptance

The author approved the bounded UI-06 implementation and visual direction, subject to a final smoke check of the reconciled production build. The smoke check passed on isolated BUILD_ID `lpMy_SuqQLJJn0hn26SQi`. The author then granted formal UI-06 acceptance. The acceptance record is [increments/UI-06-ACCEPTANCE.md](increments/UI-06-ACCEPTANCE.md). Evidence is in [ACCEPTANCE-REGISTER.md](ACCEPTANCE-REGISTER.md).

Accepted UI-06 surfaces:

- World hub reference collection cards and the existing secondary table
- Tabbed character and Living World Profile workspaces
- Markdown section navigator
- Optional combined read-only Document and profile workspace
- Sibling shared-record ownership labels and the existing explicit cross-book editing path
- Accepted reference picker and connectivity, UI-05 appearance preferences, and Help

This acceptance does not begin UI-07, UI-08, or UI-09. It does not authorize production deployment, authoritative database writes, or a `main` update.

## Known limitations

- Combined keyboard verification is incomplete. Tab and Escape automation did not move focus or close the create dialog.
- The live Living World Profile save path still accepts a non-integer population amount. That defect is pre-existing, deferred, and needs separate functional authorization.
- An unrelated tracked collision remains between `tests/helpers.ts` and `tests/helpers/`.
- Original visual references remain private local evidence. Synthetic Storybook compositions remain gallery evidence and must not become application default assets.
- Proposed token contracts are not live aliases, defaults, or imported production code.
- Outstanding ADR amendments remain unadopted.
- The commercial name remains unresolved.
- Font files for Inter, Literata, Source Serif 4, and family heading faces are not bundled. UI-06 uses available local fonts and fallbacks.
- WCAG conformance is not certified.

## Stop gate

UI-06 remains accepted for the bounded reference-workspace package. The corrected combined WP7e, SL2-030-A, and UI-06 release is accepted. Do not begin production UI-07 implementation, UI-08, or UI-09. Isolated UI-07 design exploration requires a separate `CURRENT-DESIGN.md` authorization and still does not authorize production shell migration. Do not add new A2 connectivity or architectural changes. Do not advance the functional increment. The author authorized integration, publication, and controlled local deployment of the accepted combined release. That authorization does not authorize UI-07 implementation.

## Rollback

Revert the accepted UI-06 commit on the transfer branch. Leave accepted WP7e `d6170eb168865492e2cf188f1d3bdee4301bf7c1`, production design documentation, `prisma/dev.db`, and port 2112 as they are. Do not delete the local handoff images. Do not delete the author database.
