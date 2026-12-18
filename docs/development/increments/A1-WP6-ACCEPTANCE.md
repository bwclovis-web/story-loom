# A1-WP6 acceptance

Date: 2026-12-18.

The author authorized the final acceptance review of A1-WP6. The review found no blocking defects and accepted the package. Evidence is in [../ACCEPTANCE-REGISTER.md](../ACCEPTANCE-REGISTER.md). The implementation report remains under `local/A1-WP6-IMPLEMENTATION-REPORT.md`.

This record completes A1-WP6. It does not complete A1. It does not authorize A1-WP7, does not retire the temporary membership reader switch, does not certify A-G01 through A-G16, and does not add a schema migration or a theme system.

## What was accepted

Series presentation in the existing library and book navigation on the overview already delivered by A1-WP5.

- A confirmed live series, including a live series with no books, is a library link to `/workspaces/[workspaceId]/series/[seriesId]`. Standalone books stay in the workspace list and open without membership. A stored series name without membership does not create a series group.
- The overview keeps one `h1`, the WP5 ordering controls, and `seriesOrderService`. It adds the book cover, chapter and word counts, and links to that book's Write, Weave, World, and Assistant routes.
- Designation and series position appear after the page title. A designation identical to the title is not repeated. Valid, unpositioned, and invalid legacy positions stay distinct in text.
- A series crumb is added only where a member project page already has breadcrumbs. The series eyebrow links to the overview. Write, World hub, Weave, and Assistant landings do not gain a new trail.
- A project with no membership shows the workspace name. Header copy does not call membership Whole series availability.
- Ordering controls stay on the overview. Rendering the library or the overview writes no position.

## Review residuals

The earlier keyboard check failed because the IDE browser sent untrusted Tab events, which do not move focus. A later check on the disposable server used trusted Chrome key events. Tab moved through the skip link, navigation, series links, Open links, and overview controls in document order. Focused links and buttons showed a 3px solid outline. Enter opened the series overview and World. Enter on Place at end changed only the disposable database. Disabled end controls remain visible and are skipped by Tab.

Before this acceptance, port 2112 was already serving the unaccepted WP6 working tree. At review the process was `next dev -H 127.0.0.1 -p 2112`. It was not the isolated production build `.next-wp6`. That early exposure was not authorized by the implementation plan. This acceptance records it and replaces that process with the production build of the accepted commit. The replacement does not migrate or rewrite `prisma/dev.db`.

## Known limitations

- A1-WP7 remains unauthorized. There is no series create, rename, trash, delete, transfer, or detach control.
- The temporary membership reader switch remains.
- A-G01 through A-G16 remain unverified.

## Release authorization

None. No push. A1-WP7 remains unauthorized.
