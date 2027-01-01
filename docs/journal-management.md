# Journal management

Journals are stored locally in the existing Dexie database `aurea-journal`. The version-2 migration adds a `journals` table and preserves all version-1 metadata. The browser is the sole active source of truth; Journal operations make no API requests and do not require an account or Internet connection.

## Behavior

- The list shows the journal emoji and name with a contextual Edit/Delete menu. The row itself does not navigate to a detail route.
- Creating a journal starts with 📓. Users may keep it, choose a quick suggestion, or select an emoji through the picker. A choice is not required before creation.
- Editing uses a 500ms debounced, serialized autosave. The screen distinguishes saved, saving, unsaved, and failed states. Invalid drafts are not persisted. The editor warns before leaving unsaved changes and offers explicit discard after a failed/invalid flush.
- Delete is permanent and requires explicit confirmation. Cancel makes no change.
- Names are trimmed, single-line, and limited to 1–80 Unicode code points. Duplicate names are allowed. Emoji are stored as Unicode strings, including compound sequences, with a shared 64-code-point limit.
- Records are ordered newest-created first; stable ID is the tie-breaker. Editing does not change list order.

## Offline and storage limitations

Production Angular service-worker builds precache app-shell files, local fonts/design assets, and picker data for both locales. Offline reopening requires a successful prior online load and completed service-worker installation/caching. First-ever offline visits are unsupported. The picker uses same-origin data URLs, not its package CDN default. Its internal IndexedDB cache/preferences are ancillary picker state; Journal records remain only in `aurea-journal`.

IndexedDB is not a backup, encryption, or eviction guarantee. Forced termination/crashes can lose the latest asynchronous autosave. Concurrent editing across tabs is not coordinated. Clearing site storage deletes local Journals.

## Localization, theme, and assets

Production output has English and Spanish builds. The default output is English; Spanish is in the `es` output path. Hosting must serve the locale entry point and provide SPA fallback for deep links. Journal names remain as entered. The v1 interface forces light color scheme regardless of OS preference. Fonts, illustration/icons, emoji data, and third-party license notices are bundled locally.

## Verification

Run `npm test` for unit/integration tests, `npm run e2e --workspace @aurea/mobile` for browser flows, and `npm run build` for production locale/service-worker bundles. Offline acceptance must use a production build served over HTTP(S), after app-shell installation; a development-server test does not establish offline reload support.
