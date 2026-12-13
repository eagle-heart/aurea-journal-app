# Milestone 2A — Frontend Journal CRUD Implementation Plan

Status: approved for implementation, with the decisions and remaining verification items recorded below.

This plan covers frontend-only Journal management, with IndexedDB as the sole active source of truth. The user explicitly approved the plan, its recommended decisions, scope, and implementation sequence in conversation. This update records that approval; it does not itself implement the feature.

**Figma links are now supplied and access is verified.** The Journals list, empty state, Create, and Edit screens have been inspected through Figma MCP. Detailed component, token, asset, variant, and interaction verification remains to be completed. Do not treat the initial screen inspection as a completed visual fidelity assessment.

## 1. Current codebase assessment

### Verified foundation

| Area                   | Existing implementation                                                           | Reuse or extension                                              |
| ---------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Workspace              | Root npm workspaces containing `apps/mobile` and `apps/api`                       | Preserve existing structure and root lockfile                   |
| Frontend               | Angular 22, Ionic 8, standalone components, strict TypeScript/templates           | Continue established conventions                                |
| Routing                | Lazy `/journals` and `/settings`, root and unknown-route redirects                | Extend Journals routing                                         |
| Shell                  | `app.ts`, `app.html`, `app.scss`; Ionic header/content and Angular `RouterOutlet` | Adapt only as required by approved screens                      |
| Journal UI             | `features/journals/journals.page.ts` is a placeholder                             | Replace with functional list                                    |
| Persistence            | Dexie `LocalDatabase`, database `aurea-journal`, version 1, `metadata` table      | Extend this database; do not create another                     |
| Initialization         | `PersistenceService`, `LOCAL_DATABASE` injection token, blocking app initializer  | Reuse lifecycle and test seam                                   |
| Failure handling       | Accessible startup failure message; no temporary-storage fallback                 | Preserve behavior                                               |
| State conventions      | Signals already used in persistence service                                       | Use Signals for Journal application state                       |
| Forms                  | `@angular/forms` installed                                                        | Use typed reactive forms                                        |
| Unit/integration tests | Karma/Jasmine, Angular TestBed, `fake-indexeddb`                                  | Extend, without replacing runners                               |
| CI                     | Formatting, lint, typecheck, unit tests, API E2E, builds, Prisma validation       | Preserve checks; add frontend E2E                               |
| Styling                | Ionic defaults and system fonts                                                   | Introduce approved theme/font foundations within this milestone |

### Important gaps

- No existing shared domain or API-contract workspace package.
- No reusable product UI components beyond the shell.
- No custom design tokens, font assets, light/dark theme implementation, or localization infrastructure.
- No frontend E2E runner.
- No service worker or guaranteed offline browser reload.
- No Journal model, repository, forms, or business logic.
- No Figma URLs were found during the initial assessment; user-supplied links are now recorded in Section 5.
- No `AGENTS.md` found in the repository or checked ancestor locations.
- Available project documentation is `README.md`, `docs/development.md`, the foundation implementation plan, and feature-boundary documentation. No separate product requirements or ADR collection was found.

The milestone requirements in the user request govern the feature. Historical foundation deferrals are not treated as prohibitions against implementing the theme and localization work now required.

## 2. Requirements and scope

### Functional requirements

- List persisted journals vertically, showing only name, emoji, and contextual-menu control.
- Show the approved empty state without automatically creating journals.
- Create journals using validated name and emoji input.
- Edit name and emoji through reliable autosave, with no explicit Save button.
- Offer Edit and Delete through each journal’s three-dot menu.
- Confirm permanent deletion and support cancellation.
- Update list state only after persistence succeeds.
- Preserve data across reloads and database reopening.
- Handle loading, validation, missing-record, and persistence failures.
- Provide English and Spanish UI.
- Support light theme only for v1, regardless of the device’s theme preference. Dark theme and a theme selector are deferred.

### Non-functional requirements

- No API, account, or Internet dependency for Journal operations.
- Preserve application metadata.
- Accessible keyboard, screen-reader, touch, and mobile interactions.
- Local assets, including fonts; no third-party runtime requests.
- No Journal content in application logs, telemetry, or test artifacts unnecessarily.
- Maintain current quality checks and dependency discipline.

### Explicit exclusions

No backend feature work, Prisma changes, HTTP repository, synchronization, authentication, entries, Journal Detail screen, calendars, onboarding, native project generation, colors, descriptions, counters, statistics, or reordering.

### Approved offline scope

The existing documentation correctly distinguishes backend independence from offline browser startup.

**Approved:** include minimal production app-shell caching using Angular’s service worker. This is necessary to reliably reopen the previously loaded web app without Internet access.

The supported promise would be:

> After one successful online installation/load and completion of asset caching, users can reopen the app offline and perform all Journal operations.

A first-ever browser visit cannot work offline without previously available assets. No native packaging is proposed.

If app-shell caching is rejected, the acceptance criteria must explicitly be narrowed to an already loaded app or locally served assets; that would not satisfy unrestricted offline browser reopening.

## 3. Proposed frontend architecture

Use a small, feature-oriented architecture:

```text
Journal pages and presentation components
                    ↓
       JournalService — Signals state
                    ↓
       JournalRepository injection token
                    ↓
      IndexedDbJournalRepository
                    ↓
 Existing LOCAL_DATABASE / LocalDatabase
```

Editing adds one page-scoped coordinator:

```text
Typed reactive form
        ↓
JournalEditorSession — draft/autosave lifecycle
        ↓
JournalService.update(...)
```

### Responsibilities

| Layer                  | Responsibility                                                                 |
| ---------------------- | ------------------------------------------------------------------------------ |
| Presentation           | Render state, collect input, emit user actions, manage focus                   |
| Editor session         | Draft, validation status, debounce, serialized saves, navigation safety        |
| Journal service        | Business rules, UUID/time creation, repository calls, committed reactive state |
| Repository abstraction | Framework/storage-independent CRUD contract                                    |
| IndexedDB repository   | Transactions, record integrity, storage errors, database access                |
| Shared domain          | Journal types and agreed pure validation rules                                 |

Avoid a second store service, generic repository framework, NgRx, or speculative synchronization infrastructure.

### Dependency injection

- Reuse `LOCAL_DATABASE`.
- Add a `JOURNAL_REPOSITORY` Angular injection token for the pure repository interface.
- Bind it once to `IndexedDbJournalRepository` through `useExisting`.
- Provide `JournalService` once application-wide so list/create/edit share committed state.
- Provide the editor session per edit page.
- Override repository/database dependencies in tests.
- Inject small clock and UUID factory seams where needed for deterministic tests, not a general utility framework.

No UI component imports Dexie or decides between persistence implementations.

## 4. Shared domain and Milestone 2B coordination

Preserve the baseline exactly:

```typescript
export interface Journal {
  id: string;
  name: string;
  emoji: string;
  createdAt: string;
  updatedAt: string;
}
```

### Shared package proposal

Create a minimal `packages/domain` workspace, provisionally named `@aurea/domain`.

This is justified by an actual shared Journal contract, rather than speculative future sharing. It must:

- Have no Angular, Ionic, Dexie, NestJS, or Prisma dependencies.
- Export `Journal`, name/emoji input types, validation constants, and pure validation helpers.
- Define a proper package export and build/typecheck path compatible with both consumers.
- Participate explicitly in root checks/build ordering; do not assume workspace listing order supplies a dependency build graph.
- Avoid changes to backend functionality in this workstream.

No REST endpoint, response envelope, authentication, or synchronization contract is designed here.

### Approved validation rules

| Field       | Proposed rule                                                                                 |
| ----------- | --------------------------------------------------------------------------------------------- |
| `id`        | Client-generated UUID v4 using `crypto.randomUUID()`                                          |
| `name`      | Trim surrounding whitespace; 1–80 Unicode code points; single line; reject control characters |
| `emoji`     | Required; one supported emoji selection, including compound sequences                         |
| `createdAt` | UTC ISO string generated on create; immutable                                                 |
| `updatedAt` | Same as `createdAt` on create; regenerated only for a committed content change                |

Additional proposals:

- Duplicate journal names are allowed; no uniqueness requirement was supplied.
- Preserve internal spaces, accents, casing, and user text.
- Do not use JavaScript string length or HTML `maxlength` alone as the domain length rule.
- Do not validate emoji with an ASCII or single-code-point regex.
- Use `emoji-picker-element` for native Unicode emoji selection, backed by locally bundled `emoji-picker-element-data`. Agree pure validation and compatibility rules with 2B without importing the picker or its IndexedDB implementation into the shared domain package.
- A no-op update returns the existing record without changing its timestamp.

### Coordination gate with 2B

Agree before implementation on:

1. Package ownership and exports.
2. Exact field names and immutability rules.
3. Name normalization, length counting, duplicate-name policy, and emoji policy.
4. UUID format/version.
5. UTC timestamp representation and precision.
6. How future backend timestamp authority differs from local timestamps.
7. Missing-record and validation semantics.

This coordination must not make 2A depend on a running backend.

## 5. Figma MCP requirements and design assessment

### Current finding

- **MCP connectivity/authentication:** verified.
- **Approved file identification:** `Do7pXktA4YIJKm1FLE2mqr` (Aurea Journal App), supplied by the user.
- **Screen inspection:** Journals list, empty state, Create, and Edit design contexts/screenshots inspected through MCP.
- **Design-system lookup:** initial component searches returned no matches; linked libraries were inspected. This does not rule out reuse of the explicitly linked local components.
- **Component/token/asset inspection:** detailed verification remains outstanding.
- **Visual fidelity assessment:** pending implementation and comparison against the approved nodes.

A new or replacement Figma file should not be created for this task.

### Approved design inventory

All links refer to the user-supplied Aurea Journal App file.

| Component or screen  | Figma node                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------ |
| Button primary       | [53:1087](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=53-1087) |
| Button secondary     | [9:71](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=9-71)       |
| Button tertiary      | [9:73](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=9-73)       |
| Button with icon     | [27:345](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=27-345)   |
| Input                | [12:12](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=12-12)     |
| Card                 | [12:25](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=12-25)     |
| Card with icon       | [33:245](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=33-245)   |
| Bottom menu          | [12:93](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=12-93)     |
| Modal                | [33:266](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=33-266)   |
| Context menu         | [35:379](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=35-379)   |
| Journals             | [27:292](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=27-292)   |
| Journals empty state | [26:182](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=26-182)   |
| Create Journal       | [27:378](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=27-378)   |
| Edit Journal         | [31:110](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=31-110)   |

The card and Create/Edit journal icons are placeholders: use real Unicode emoji, a full emoji picker, and emoji quick suggestions instead. The user confirmed that bottom navigation includes destinations outside 2A; their presence in Figma does not authorize implementing excluded features or fake destinations. Resolve their presentation without expanding scope. Picker-overlay presentation, delete-confirmation details, and responsive variants still need verification against the supplied components or explicit clarification.

### Required inspection workflow

Complete the following workflow using the supplied identifiers (session creation, initial design-system search, library inspection, and the four screen reads have already been performed):

1. Create the required Figma file session.
2. Search the design system first for existing components, variables, and styles.
3. Inspect linked libraries.
4. Load Figma design-to-code guidance before retrieving screen design context.
5. Inspect relevant screens, screenshots, variants, and assets.
6. Record exact token mappings and interaction specifications.
7. Document discrepancies and seek approval rather than improvising.

Any approved design containing excluded fields must be reconciled explicitly with this milestone’s requirements.

## 6. Tokens, assets, and UI components

### Proposed token mapping

Initial screen contexts expose token references and typography; complete and record exact mappings through detailed Figma inspection before implementing the affected styles.

| Figma source                                          | Application mapping                                                                                    |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Semantic background/surface/text/border/action colors | Semantic CSS custom properties in `src/theme/tokens.scss`                                              |
| Light variable mode                                   | Light-theme semantic tokens only for v1                                                                |
| UI typography                                         | Locally bundled Manrope; `--ion-font-family`                                                           |
| Display typography                                    | Locally bundled Cormorant Garamond; explicit heading/display styles                                    |
| Spacing, sizing, radii, shadows                       | Named CSS custom properties matching inspected tokens                                                  |
| Component variants                                    | Component styles consuming semantic tokens                                                             |
| Ionic-compatible colors                               | `--ion-background-color`, `--ion-text-color`, toolbar/item/input variables and other verified mappings |

Do not infer brand colors or spacing values. Keep Ionic controls, overlays, and browser-provided controls in light mode, including on devices that prefer dark mode. Do not import an automatic dark palette or implement dark-theme overrides for v1.

### Required assets

- Approved font files, required weights, and license notices.
- Empty-state illustration.
- Approved icons, including overflow and navigation controls.
- Locally bundled English/Spanish emoji JSON from `emoji-picker-element-data`, picker interface translations, and required dependency/data license notices.

Fonts, icons, and illustrations must remain available offline. Use existing Ionic controls or icon assets only where they match approved designs.

### Component inventory

**Reuse existing infrastructure**

- Ionic app/content/header facilities.
- Angular router and reactive forms.
- Ionic buttons, inputs, popovers, dialogs, and focus management where suitable.

**Feature components likely required**

- `JournalListItem`
- `JournalForm`
- `JournalEmptyState`
- `JournalActionsMenu`

**Reusable presentation components, if confirmed by inspection**

- `EmojiPicker`
- Shared field-error presentation
- Shared confirmation-dialog presentation

**Reuse-first requirement:** when in doubt between creating a new component and reusing a similar one, prefer reuse or composition. Share the form and emoji-selection presentation between Create and Edit. Prefer existing Ionic overlay primitives over building custom accessibility behavior. Do not extract a generic component used only once without a clear reuse case.

### Accessibility and responsive requirements

- Minimum 40×40 CSS-pixel interactive targets, as explicitly approved by the user. Smaller visible icons must have a target area meeting this minimum.
- Semantic headings and lists.
- Contextual-menu label includes the journal name.
- Correct expanded state, keyboard operation, focus trapping/restoration, and Escape dismissal.
- Avoid nesting the menu button inside another interactive control.
- Associate field labels, errors, and descriptions correctly.
- Use polite live announcements for save status; assertive announcements only where necessary.
- Maintain contrast in the light theme and visible focus indicators.
- Respect reduced motion.
- Support 320px-wide layouts, safe areas, text zoom, virtual keyboards, long names, and Spanish text expansion.

### Theme and localization proposal

- Use light theme only, including when the system prefers dark mode; declare the appropriate light color scheme. Do not add dark-theme styles or a theme-settings feature in v1.
- Use Angular’s built-in localization, with English/Spanish translation files and localized builds.
- Include shell labels, feature strings, validation, confirmations, menu labels, emoji labels, save statuses, and startup failure messaging.
- Keep journal names unchanged across locales.
- No language-switching Settings feature is proposed. Deployment paths and locale selection need approval.

### Emoji picker behavior and selected dependency

**Confirmed dependency decision:** use [`emoji-picker-element`](https://github.com/nolanlawson/emoji-picker-element), a web component with search, categories, skin-tone selection, and native emoji rendering. This replaces the earlier curated-catalogue proposal; milestone implementation is now approved.

- Wrap `<emoji-picker>` in an Angular `EmojiPicker` component inside an Ionic overlay. Scope `CUSTOM_ELEMENTS_SCHEMA` to the wrapper, use a typed adapter for the custom event, and keep library-specific APIs out of forms, Journal state, and the domain package. Register the custom element once and clean up event listeners on destruction.
- Tapping the emoji field opens the overlay. Handle `emoji-click` and use `event.detail.unicode`, which includes the selected skin tone, to update the form and close the overlay. Cancelling leaves the form unchanged. Creation persists on submission; editing uses the existing autosave pipeline.
- Store only the Unicode emoji string, not a catalogue ID, image URL, or library-specific object. Preserve compound sequences. Do not configure custom image emoji. Native appearance and the set of renderable emoji may vary by OS/browser.
- Force the picker’s documented `light` class so it cannot follow a dark system preference. Map supported CSS custom properties to Aurea tokens and size the picker for 320px layouts. Respect its Shadow DOM boundary; resolve visual mismatches against supported styling APIs rather than relying on fragile internal selectors.
- Configure interface translations (`i18n`), `locale`, and localized emoji data separately for English/Spanish so both controls and search terms are localized. Use the library’s translations where available and review all accessible labels.
- Add `emoji-picker-element` and compatible `emoji-picker-element-data` versions through npm, with reproducible lockfile entries. Copy the required English/Spanish JSON into same-origin build assets and explicitly set `dataSource`; never use the default CDN URL. Include dependency/data licenses and measure JavaScript, data, and storage costs against existing budgets.
- Include the picker module/chunks, translations, and both data files in approved app-shell caching. Verify opening the picker for the first time while offline after app-shell installation, not just after the picker has previously populated its cache. Library caching alone does not guarantee this first-use scenario.
- The library maintains its own locale-specific IndexedDB cache, favorites, and skin-tone preferences. Treat these as library-managed auxiliary data, not Journal persistence: never store Journal records there or replace/modify the existing `aurea-journal` database. This is not a second Journal source of truth or dual writing. Do not build additional favorites/history infrastructure.
- Show localized loading/error states and a retry path if data loading or picker initialization fails. Preserve the form and existing emoji; do not fall back to memory-only Journal persistence or clear any database.
- Preserve existing valid stored emoji even if library data or OS support changes; do not silently replace them or block unrelated name edits. Agree pure validation and compatibility rules with 2B; do not make Journal reads depend on picker readiness.
- Create starts with the approved default emoji **📓**, which users can replace through emoji quick suggestions or the full picker. An explicit replacement selection is not required before creation. Edit starts with the journal’s saved emoji, never the creation default.
- Provide real Unicode emoji quick suggestions in the shared Create/Edit selector in place of the placeholder icons. Suggestions and full-picker selections update the same form field and use the same validation and persistence flow. The exact suggestion set and overlay presentation remain to be specified; do not build a separate emoji engine or favorites/history infrastructure.

Verify browser compatibility, keyboard/screen-reader behavior, overlay focus restoration, localized search, skin-tone event handling, light-mode enforcement, failure/retry, and offline first use during implementation. Dependency selection is settled; these integration checks are not yet completed.

## 7. Local persistence strategy

### Schema extension

Retain the existing version-1 declaration and add version 2:

```text
metadata: &key
journals: &id, createdAt
```

- Explicitly retain the metadata schema.
- Add a typed Journal table.
- Do not index name, emoji, or `updatedAt` without a query requirement.
- Do not seed journals.
- No data rewrite is needed for an additive empty Journal store.

### Repository contract

```typescript
interface JournalRepository {
  getAll(): Promise<Journal[]>;
  getById(id: string): Promise<Journal | undefined>;
  create(journal: Journal): Promise<Journal>;
  update(id: string, changes: JournalChanges): Promise<Journal>;
  delete(id: string): Promise<void>;
}
```

`JournalChanges` contains only `name`, `emoji`, and the application-generated `updatedAt`.

Contract semantics:

- `create` uses insert behavior, not an overwriting upsert.
- `update` never creates a missing record.
- `update` preserves `id` and `createdAt`.
- `delete` is idempotent; an already absent record reaches the desired state.
- Promises resolve only after transaction completion.
- Failures expose typed application-level error categories, not Dexie details.

### Integrity and migration safeguards

- Validate inputs in the service and stored-record shape at the persistence boundary.
- Use read-modify-write transactions for update.
- Do not silently drop malformed persisted records or repair/delete them automatically.
- Preserve all metadata keys and values, not just the known `createdAt`.
- Handle blocked upgrades/version changes with actionable messaging; never recommend clearing storage.
- Keep the same database name.
- Preserve the existing initialization failure behavior.
- No fallback database, memory-only success, or remote write.

### Ordering proposal

Use `createdAt` descending with `id` as a stable tie-breaker. Editing must not reorder the list.

This ordering is approved. UUID ordering is only a tie-breaker, not chronological authority.

### Durability limitations

IndexedDB survives normal reloads/restarts but is not backup, encryption, or protection against eviction. Browser clock accuracy is not guaranteed. Document these limits without adding backup, encryption, or clock-conflict functionality.

## 8. State management and data flow

### Journal service state

Expose read-only Signals for:

- Persisted journals.
- Initial loading/loaded status.
- List-load error.
- Mutation status sufficient to prevent duplicate actions.

Keep field validation and autosave status local to the relevant form/editor.

### Data flow

```text
User action
 → form validation
 → JournalService business rules
 → repository transaction
 → committed Journal result
 → Signals update
 → list renders
```

Use **pessimistic persistence with immediate post-commit rendering**:

- Create: add the returned persisted Journal.
- Update: replace the committed record.
- Delete: remove only after successful deletion.
- Failure: retain previously committed list data.

No full-page reload is required after mutations.

### Race safeguards

- Use a single shared service instance.
- Prevent stale load responses from overwriting newer mutation results using an operation generation/request token.
- Serialize autosave writes.
- Prevent duplicate create/delete submissions.
- Do not allow a failed operation to clear unrelated successful state.
- Refresh on list route activation to detect externally changed local records.

Cross-tab live editing and conflict resolution remain out of scope. Document that simultaneous editing in multiple app instances is not coordinated.

## 9. Routing, forms, and autosave

### Routes

| Route                       | Purpose              |
| --------------------------- | -------------------- |
| `/journals`                 | List and empty state |
| `/journals/new`             | Create               |
| `/journals/:journalId/edit` | Edit                 |

Declare static `new` before parameterized routes. Keep Settings and fallback behavior intact.

**Future Journal Detail:** reserve `/journals/:journalId` conceptually, but do not register or implement it now. Recommended current behavior is a non-navigable journal row, with Edit/Delete through the contextual menu. Do not send users to a broken or fake detail screen. Confirm this interaction against Figma.

### Create form

- Typed reactive form with shared validation rules.
- Initialize emoji to 📓; allow replacement through quick suggestions or the full picker without requiring a replacement selection.
- Show errors after appropriate interaction/submission.
- Disable repeated submission while creating.
- Preserve input after a persistence error and provide retry.
- Generate a new ID and timestamps for the submission.
- Navigate to `/journals` only after commit.
- Restore meaningful focus and announce success.

### Edit form

- Load by ID, even when list state has not loaded.
- Show distinct loading, missing-record, and storage-error states.
- Keep draft and last committed values separate.
- Do not overwrite dirty form input when committed state changes.
- No explicit Save button.

### Autosave algorithm

Proposed debounce: **500ms**, subject to interaction review.

1. Normalize/validate a draft snapshot.
2. Invalid input remains visible but is not persisted.
3. Skip unchanged normalized content.
4. After debounce, start one save if no write is active.
5. If input changes during a save, retain only the latest pending snapshot.
6. On success, update the committed baseline and list.
7. Save the latest pending valid snapshot next, if different.
8. On failure, retain the draft, show “Not saved” and Retry, and pause automatic retries until deliberate retry or further editing.
9. Never mark newer input saved merely because an older write succeeded.

Do not rely on `switchMap` cancellation for IndexedDB writes: cancelling a subscription does not reliably cancel a started transaction.

### Navigation safety

Use a `CanDeactivate` guard:

- Await an active save.
- Flush the latest valid pending draft.
- Allow navigation only after the latest revision is committed.
- For invalid input or a failed save, offer **Stay** or explicit **Discard changes**.
- Cancel pending timers before approved discard, and ensure no queued write runs afterward.
- Prevent double navigation/dialogs.

On browser close/reload, use a native `beforeunload` warning while unsaved changes exist. A visibility change may trigger a best-effort flush.

**Limitation:** browsers cannot guarantee asynchronous writes on forced close, crash, or process termination. This plan does not claim otherwise. Persisting recoverable drafts would require an explicitly approved additional storage design; no such Journal fields are proposed.

### Context menu and deletion

- Open the approved menu from the associated overflow button.
- Restore focus on dismissal.
- Confirmation identifies the journal by name and clearly says deletion is permanent.
- Cancel performs no write.
- Disable repeat confirmation during deletion.
- On failure, retain the row and offer retry.
- After success, move focus to a sensible remaining target or Create action.
- Deleting the final journal reveals the empty state.
- Do not implement entry cascades; document that future entry work must extend deletion transactionally.

## 10. Dependency-ordered implementation tasks

The task sequence below is approved. Remaining design verification and contract coordination still apply before the affected implementation work.

### T1 — Resolve design and scope gates · Small

- **Objective:** remove blockers before detailed implementation.
- **Dependencies:** user-provided Figma links and plan approval received; complete remaining design verification and concrete interaction/delivery decisions.
- **Expected changes:** approved design inventory and decisions covering validation, ordering, offline reopening, localization delivery, and row behavior.
- **Acceptance:** required nodes are accessible; unresolved discrepancies are recorded.
- **Tests:** MCP access/read verification; no code tests.

### T2 — Establish shared Journal contract · Medium

- **Objective:** align 2A/2B without coupling their runtimes.
- **Dependencies:** T1’s contract decisions.
- **Expected changes:** `packages/domain`, workspace/export/check configuration, pure model and validation helpers.
- **Acceptance:** exact baseline model; framework-independent package; both consumer module formats are supported.
- **Tests:** Unicode/name/emoji validation, boundary cases, deterministic contract fixtures, package import/typecheck smoke tests.

### T3 — Extend database and implement repository · Medium

- **Objective:** provide durable local CRUD.
- **Dependencies:** T2.
- **Expected changes:** schema v2, Journal table, repository interface/token, IndexedDB implementation and error mapping.
- **Acceptance:** CRUD commits correctly; version-1 metadata survives unchanged; no seeded journals or network use.
- **Tests:** full CRUD, real v1→v2 migration fixture, reopen, transaction rollback, duplicates, missing updates, storage errors, metadata preservation.

### T4 — Implement Journal application service · Medium

- **Objective:** centralize business logic and committed state.
- **Dependencies:** T3.
- **Expected changes:** service Signals, loading/retry behavior, UUID/time seams, stable ordering, stale-response protection.
- **Acceptance:** only committed results reach list state; no-op edits preserve timestamps.
- **Tests:** CRUD state transitions, validation rejection, failures, deterministic IDs/times, stale loads, overlapping operations.

### T5 — Implement approved visual foundations and localization · Large

- **Objective:** supply Aurea’s identity in light theme and both supported languages.
- **Dependencies:** completed Figma inspection in T1.
- **Expected changes:** tokens, Ionic mappings, local fonts/assets/licenses, English/Spanish resources, required shell adjustments.
- **Acceptance:** traced token values; no external font requests; both locales render correctly in light theme, even with a dark system preference.
- **Tests:** locale completeness/builds, light-theme enforcement under both system preferences, contrast/focus checks, font/asset loading, shell regression checks.

### T6 — Build Journals list, empty state, and menu · Medium

- **Objective:** replace the placeholder with the first functional screen.
- **Dependencies:** T4, T5.
- **Expected changes:** list item, empty state, loading/error/retry UI, menu, routing links.
- **Acceptance:** only name/emoji/menu appear; no predefined data; no fake Detail navigation.
- **Tests:** empty/populated/error states, stable ordering, menu keyboard/focus behavior, localized accessible names.

### T7 — Build Create Journal · Medium

- **Objective:** create validated journals locally.
- **Dependencies:** T4, T5, shared form/emoji design.
- **Expected changes:** create page, typed form, emoji picker, submission states, create route.
- **Picker integration:** Angular wrapper for `emoji-picker-element`, local English/Spanish data assets and translations, explicit light mode, auxiliary-cache handling, and accessible Ionic overlay.
- **Acceptance:** one record per successful submission; errors preserve input; list updates after commit.
- **Tests:** form boundaries, emoji sequences, duplicate submission prevention, failure/retry, navigation after success.
- **Picker tests:** Unicode/skin-tone event mapping, cancel/focus restoration, localized search, initialization failure/retry, and first offline opening after app-shell installation (completed with T10/T11).

### T8 — Build Edit Journal and safe autosave · Large

- **Objective:** edit reliably without a Save button.
- **Dependencies:** T4, T7’s reusable form pieces.
- **Expected changes:** edit page, editor session, serialized autosave, save status, route guard, unload warning.
- **Acceptance:** latest valid input is saved in order; failures remain visible; navigation never silently discards a draft.
- **Tests:** fake-timer debounce, slow writes, rapid edits, invalid input, no-op edits, failure/retry, guarded navigation, explicit discard, destruction cleanup.

### T9 — Implement confirmed deletion · Medium

- **Objective:** remove only explicitly confirmed journals.
- **Dependencies:** T6; T8 navigation/pending-save behavior.
- **Expected changes:** confirmation flow, delete mutation handling, focus recovery.
- **Acceptance:** cancel writes nothing; failure retains data; final deletion shows empty state.
- **Tests:** confirm/cancel, repeat clicks, failure/retry, final deletion, interaction with pending edit navigation.

### T10 — Add offline app-shell support · Medium

- **Objective:** satisfy offline reopening, not merely backend independence.
- **Dependencies:** offline scope approved; T5 assets; production build.
- **Expected changes:** matching Angular service-worker package/configuration, local asset caching, conservative update handling.
- **Acceptance:** previously installed app reopens offline with fonts/assets and full CRUD; no API caching or Journal data moved out of IndexedDB.
- **Tests:** production offline reload/deep links, cached assets, update behavior, saved and dirty editor during an available update.

### T11 — Add frontend E2E and CI coverage · Large

- **Objective:** verify complete user flows in a real browser.
- **Dependencies:** Playwright approved; incrementally T6–T10.
- **Expected changes:** Playwright setup, scripts, test fixtures, CI job/steps.
- **Acceptance:** independent of Nest/MySQL; deterministic isolated data; required workflows run in CI.
- **Tests:** scenarios in Section 12, including real IndexedDB and offline operation.

### T12 — Final review, documentation, and release verification · Medium

- **Objective:** confirm feature completeness and preserve boundaries.
- **Dependencies:** T2–T11.
- **Expected changes:** development/feature documentation, migration notes, design mapping, verification record.
- **Acceptance:** Definition of Done met; approved designs reviewed; no out-of-scope work.
- **Tests:** all existing/new checks, clean-install verification, manual accessibility/design review.

**Suggested sequence:** T1 → T2 → T3 → T4; T5 follows design approval and can proceed independently of persistence. Then T6 → T7 → T8 → T9. Establish T11 infrastructure early; finish its scenarios after feature work. T10 precedes final offline acceptance; T12 closes the milestone.

## 11. Expected file changes

Names below are proposed and may be refined after Figma inspection.

### Existing files to update

| Path                                                               | Expected change                                                                            |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------ |
| `package.json`                                                     | Add domain workspace and explicit package checks/build orchestration; frontend E2E command |
| `package-lock.json`                                                | Approved workspace/dependency updates only                                                 |
| `eslint.config.mjs`                                                | Scope shared-package rules appropriately                                                   |
| `apps/mobile/package.json`                                         | Domain dependency; approved localization/service-worker/E2E tooling                        |
| `apps/mobile/angular.json`                                         | Localization, approved assets/styles, service-worker production configuration              |
| `apps/mobile/src/app/core/persistence/local-database.ts`           | Add schema v2 and Journal table                                                            |
| `apps/mobile/src/app/core/persistence/persistence.service.spec.ts` | Update expected version; retain initialization checks                                      |
| `apps/mobile/src/app/app.config.ts`                                | Repository binding, approved localization/offline providers                                |
| `apps/mobile/src/app/app.routes.ts`                                | Lazy Journal route group                                                                   |
| `apps/mobile/src/app/app.{ts,html,scss}`                           | Approved shell styling/localization; no speculative navigation redesign                    |
| `apps/mobile/src/app/app.spec.ts`                                  | Updated shell and route assertions                                                         |
| `apps/mobile/src/app/features/journals/journals.page.ts`           | Functional list                                                                            |
| `apps/mobile/src/styles.scss`                                      | Import theme/font foundations                                                              |
| `apps/mobile/src/main.ts`                                          | Localized startup failure message                                                          |
| `.github/workflows/ci.yml`                                         | Shared-package and frontend E2E checks                                                     |
| `README.md`, `docs/development.md`, feature README                 | Updated behavior, commands, offline/storage limits                                         |

### Proposed new files

```text
packages/domain/
  package.json
  tsconfig.json
  src/
    index.ts
    journal.ts
    journal-validation.ts

apps/mobile/src/app/features/journals/
  journals.page.html
  journals.page.scss
  journals.page.spec.ts
  journals.routes.ts
  data/
    journal.repository.ts
    indexed-db-journal.repository.ts
    indexed-db-journal.repository.spec.ts
  application/
    journal.service.ts
    journal.service.spec.ts
    journal-editor-session.ts
    journal-editor-session.spec.ts
  pages/
    create-journal.page.*
    edit-journal.page.*
  components/
    journal-list-item.*
    journal-form.*
    journal-empty-state.*
    journal-actions-menu.*
  guards/
    pending-journal-changes.guard.ts
    pending-journal-changes.guard.spec.ts

apps/mobile/src/app/shared/
  emoji-picker/                    # Angular wrapper for emoji-picker-element

apps/mobile/src/theme/
  tokens.scss
  fonts.scss

apps/mobile/src/locale/
  messages.xlf
  messages.es.xlf

apps/mobile/src/fonts/              # Locally bundled font assets referenced by the theme
apps/mobile/public/
  assets/                            # Approved local illustrations and icons
  licenses/
  emoji/                           # Local English/Spanish emoji JSON

apps/mobile/e2e/
  journals.spec.ts
apps/mobile/e2e-offline/
  journals-offline.spec.ts

apps/mobile/playwright.config.ts
apps/mobile/ngsw-config.json       # Offline scope approved

docs/journal-management.md
```

Colocate tests with implementations. Shared-domain behavior should have pure tests using an agreed existing-runner arrangement; do not introduce another test framework solely for this package.

No `apps/api` feature, Prisma schema, native project, or HTTP client changes are planned.

## 12. Testing strategy

### Unit tests — existing Jasmine/Karma

Cover:

- Shared normalization and validation rules.
- Journal service state and business logic.
- UUID/time behavior and immutable fields.
- List loading, retry, and stale-response protection.
- Form/component behavior.
- Accessible menu/dialog interactions.
- Autosave sequencing and navigation guards.

Use controlled deferred promises and fake timers rather than timing-dependent sleeps.

Critical autosave cases:

- Many keystrokes produce one debounced save.
- Input B arrives while A is saving.
- A succeeds without incorrectly marking B saved.
- A fails while B remains available.
- Retry persists the latest valid draft.
- Invalid input never overwrites committed data.
- Navigation flushes pending valid input.
- Failed flush blocks navigation unless discard is explicit.
- Discard/destruction leaves no later queued write.

### Integration tests — Dexie and `fake-indexeddb`

Cover:

- Fresh schema v2.
- Migration from an independently constructed real schema-v1 fixture.
- Preservation of known and additional metadata records.
- CRUD, duplicate-key insertion, and missing-record update.
- Immutable identity/creation time.
- Transaction completion and rollback.
- Simulated opening, read, write, quota, and aborted-transaction failures.
- Reopening through a new database owner.
- Stable list ordering.
- Malformed-record handling.

Real-browser tests supplement fake IndexedDB; they are not interchangeable.

### E2E — proposed Playwright addition

There is no established frontend E2E runner to extend. Playwright is recommended as a focused dev dependency because this milestone requires real browser navigation, IndexedDB, reloads, and network controls.

Required scenarios:

1. Initial empty state, without seeded journals.
2. Create journal with name and emoji.
3. Validation prevents invalid creation.
4. Edit name and emoji; autosave reflected in list.
5. Rapid consecutive edits preserve final input.
6. Navigate away during pending autosave.
7. Save failure keeps input and supports retry.
8. Delete confirmation and successful deletion.
9. Cancel deletion.
10. Delete last journal.
11. Reload and new-page/browser-session persistence.
12. Metadata unchanged after CRUD and reopening.
13. CRUD with backend stopped and external/API requests blocked.
14. Production offline reload after app-shell installation.
15. English/Spanish representative flows in light theme, including a device/browser with a dark system preference.
16. Keyboard operation, mobile layout, and basic screen-reader semantics.
17. Emoji picker search/selection in both locales, skin-tone selection, forced light mode, failure/retry, and first picker opening offline after app-shell installation; Journal records/metadata remain independent of its auxiliary cache.

For ordinary backend-independence tests, keep the frontend origin available. Separately test true offline behavior with a service-worker-enabled production build; do not count service-worker caching as evidence of repository correctness.

Use isolated browser profiles/databases. Capture traces/screenshots on failure with synthetic data only.

## 13. Acceptance criteria and Definition of Done

Milestone 2A is complete only when:

- [ ] Users can create, list, edit, and delete local journals.
- [ ] Journals contain exactly the approved baseline domain fields.
- [ ] No predefined journals or excluded display fields appear.
- [ ] All CRUD works without Nest, MySQL, an account, or external requests.
- [ ] Normal reloads/restarts preserve journals.
- [ ] Approved offline reopening behavior is implemented and tested.
- [ ] Existing metadata remains unchanged through migration and CRUD.
- [ ] List state reflects successful persistence, not uncommitted drafts.
- [ ] Autosave is serialized, failures are visible, and navigation protects pending input.
- [ ] Delete requires explicit confirmation and cancellation makes no changes.
- [ ] Empty, loading, missing-record, validation, and persistence-error states work.
- [ ] UI has been checked against the approved Figma nodes.
- [ ] Light theme and both languages work; a dark system preference does not switch the app to dark mode.
- [ ] Fonts/assets are locally bundled and appropriately licensed.
- [ ] Accessibility and responsive checks pass.
- [ ] Relevant unit, integration, and E2E tests pass.
- [ ] Existing lint, formatting, typecheck, test, build, and CI checks still pass.
- [ ] Technical documentation and limitations are updated.
- [ ] No backend feature, synchronization, entry, native, or other excluded functionality is introduced.

No Figma fidelity or native-device persistence should be claimed without the corresponding verification.

## 14. Risks, blockers, assumptions, and open questions

### Remaining design and delivery details

1. **Figma identification resolved.** Links are recorded in Section 5 and the four Journal screens have been inspected. Complete detailed component/token/asset verification; do not claim full design verification yet.
2. **Unverified variants and interactions.** Confirm picker-overlay presentation, exact quick suggestions, delete-confirmation details, and responsive behavior. Bottom navigation’s out-of-scope destinations are acknowledged, not added to this milestone.
3. **Localization delivery.** English/Spanish localized builds are approved; concrete deployment paths and default-locale selection still need agreement.

Non-UI contract, repository, state, and testing planning can proceed independently.

### Approved decisions

| Decision              | Approved decision                                                                                                 |
| --------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Shared package        | Minimal `@aurea/domain` package                                                                                   |
| Name rules            | Trim; 1–80 Unicode code points; single line                                                                       |
| Duplicate names       | Allow                                                                                                             |
| Emoji selection       | Confirmed: `emoji-picker-element` with local English/Spanish data, native Unicode output, and explicit light mode |
| Default emoji         | 📓 on Create; Edit uses the journal’s saved emoji; replacement is optional                                        |
| Emoji suggestions     | Shared Unicode quick suggestions on Create/Edit alongside the full picker; exact set to be specified              |
| Interactive targets   | Minimum 40×40 CSS pixels                                                                                          |
| Component reuse       | Prefer reuse or composition of similar components over new components when in doubt                               |
| Bottom navigation     | Out-of-scope destinations in Figma are acknowledged; no authorization for excluded features or fake navigation    |
| Ordering              | Newest-created first; stable ID tie-breaker                                                                       |
| Row activation        | No Detail navigation in 2A                                                                                        |
| Theme scope           | Confirmed: light only for v1, independent of system preference; dark theme deferred                               |
| Localization          | Angular built-in English/Spanish builds; concrete delivery paths/default remain to be agreed                      |
| Offline reopening     | Include minimal app-shell service worker                                                                          |
| Frontend E2E          | Add Playwright                                                                                                    |
| Forced-close recovery | Warn about unsaved changes; durable draft recovery requires separate approval                                     |

### Principal risks and safeguards

- **Autosave races:** serialize writes; distinguish draft revision from committed revision.
- **Forced termination:** no browser guarantee; state limitations honestly.
- **Storage eviction/quota:** visible failures; no fake fallback or destructive recovery.
- **Migration failure/blocked upgrade:** additive schema, real migration tests, actionable reload guidance.
- **Cross-tab editing:** no conflict-resolution promise; refresh on activation and document limits.
- **Design/accessibility conflicts:** escalate rather than silently changing either.
- **Service-worker updates:** never force reload while editing; keep Journal data solely in IndexedDB.
- **Scope growth:** no full design-system rebuild, general state framework, custom emoji engine, or Settings feature; use the selected picker’s built-in functionality rather than reimplementing it.
- **Bundle growth:** retain existing budgets; measure fonts/assets and dependencies rather than raising limits to hide regressions.
- **Native durability:** remains unverified because native projects are explicitly excluded.

## 15. Suggested commit and PR breakdown

Prefer reviewable vertical groupings:

1. **PR 1 — Contract and local persistence**
   - Shared model/validation.
   - Database v2.
   - Repository and migration/integrity tests.
   - Contract decision record.

2. **PR 2 — Approved visual foundations**
   - Tokens, fonts, assets, light theme, localization.
   - Required shell adjustments.
   - Figma mapping and accessibility review.

3. **PR 3 — Journal list and creation**
   - Application service.
   - List, empty state, menu.
   - Shared form/emoji selector and Create flow.
   - Initial frontend E2E setup.

4. **PR 4 — Editing and deletion**
   - Autosave coordinator and navigation protection.
   - Edit route and error/retry states.
   - Confirmed deletion.
   - Race-condition and user-flow tests.

5. **PR 5 — Offline acceptance and completion**
   - Approved app-shell caching.
   - Production offline E2E and CI.
   - Final visual/accessibility verification and documentation.

Each PR must preserve a working application and current checks. Smaller commits can separate contracts, migrations, state, presentation, and tests without merging incomplete user-facing behavior.

**Approval gate resolved:** the user supplied the Figma links, approved the plan and recommendations, confirmed the out-of-scope navigation destinations, and subsequently approved 40×40 minimum targets and the 📓 default emoji. Implementation may proceed in the approved sequence, completing remaining design verification, 2B contract coordination, and concrete delivery/interaction decisions before the affected work. No feature implementation is included in this documentation update.
