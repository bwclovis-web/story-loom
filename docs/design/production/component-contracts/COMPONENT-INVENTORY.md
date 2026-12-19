# Component audit and contracts
Audit existing exports, variants, usages and state behavior before proposing new files. All names are semantic responsibilities, not mandatory new components.
| Layer | Components | Contract |
|---|---|---|
| Primitive | Button, IconButton | primary/secondary/ghost/danger, loading, disabled, focus, accessible icon name; explicit action, no surprise submit |
| Primitive | Input, Textarea, Select, Checkbox, RadioGroup, Switch | label, validation, focus, error, read-only, disabled, indeterminate where applicable; preserve form behavior |
| Primitive | Badge, Tooltip, Separator, Skeleton, Spinner | meaningful text/state, keyboard/pointer support, status feedback |
| Composite | Card, ProjectCard, SeriesCard, ReferenceCard | real data, variable content, optional art, stable identity, no hardcoded story types |
| Composite | DataTable, Tabs, Toolbar, FilterBar | same data/operations, responsive layout, preserve sort/filter/query, accessible table and tabs |
| Composite | Dialog, Drawer, Accordion, SplitPane | existing library, focus trap/restoration where appropriate, Escape, keyboard resizing |
| Composite | EmptyState, Alert, Toast | meaningful action where authorized, distinguish error/no data/no results, no fabricated counts |
| Feature | ReferenceCollection, ReferenceDocument, ReferenceSplitView, SectionNavigator | current header/route and existing Markdown; future hierarchy separately authorized |
| Feature | ReferencePicker, RelationshipGroup | existing endpoint eligibility, stable identity, explicit vs computed, no new link data model |
| Feature | LivingWorldProfile | actual schema, read default, edit/save/cancel separate from document |
| Feature | CanonStatus, ScopeIndicator | existing labels, separate approval/protection/proposal/save and actual availability |
| Feature | ManuscriptCanvas | preserve editor, selection/undo, revision, preferences and autosave |

Illustrative API Button variant=primary|secondary|ghost|danger and size=sm|md|lg; CVA if already supported. Use existing tokens; proposed aliases not production code. Gallery fixtures synthetic and independent of live author database. Check every existing call site and preserve labels, roles, focus, permissions, and responsive data states.
