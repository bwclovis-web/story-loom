# Proposed implementation roadmap
This is under the five-item Narravell redesign backlog, not a parallel functional roadmap. No tracked status changes. Report dependencies and get explicit scope approval for each increment.

| Package | Deliverable | Gate |
|---|---|---|
| UI-01 | Read-only repo audit; map tokens, component inventory, dependencies, prefs, source paths and test strategy | Review before writing |
| UI-02 | Semantic foundations, appearance/family/density/atmosphere and typography contracts, existing prefs preserved | Bounded author authorization |
| UI-03 | Dev-only gallery with synthetic fixtures and real components | Review route/surface before implementation |
| UI-04 | Author's Study and Literary Atelier light/dark, full density/atmosphere support | Validate rendered four appearances, author accepts |
| UI-05 | Progressive styling of existing application components | Scoped screen parity and tests |
| UI-06 | Reference collection, section navigator, profiles and approved split visuals | Separate visual migration authorization; A2 functional gates intact |
| UI-07 | Workbench shell and navigation | Separate architecture and migration authorization |
| UI-08 | Archive, Modernist, Studio, Signature both appearances | Commercial launch readiness |
| UI-09 | Accessibility, regression, performance, asset rights, release review | No critical failures, applicable approved acceptance criteria |

First bounded authorization should be UI-02 after review of UI-01. Do not equate PDS approval with authorization to execute UI-02 through UI-09. Keep active WP6/A2/backlog work isolated; no competing modifications to same surfaces or live DB. Use current accepted scope, disposable fixtures, independent build outputs and port if needed; do not disrupt stable application at reported port 2112. No commit/push without appropriate instructions. Existing functional requirements, design governance and author acceptance remain in force.
