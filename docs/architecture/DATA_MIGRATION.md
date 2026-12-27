# Phase 09A migration and recovery

No destructive schema migration is necessary. Dexie opens the existing BetiStudio database at v3. Version 1 projects and originals and version 2 presets and stars retain their keys. New project generations are optional on pre-existing rows. Editor saves compare the generation and revision and reject missing or deleted records in the write transaction. Metadata mutations increment revision. Workspace replacement rotates generation even when an ID is reused. Legacy drafts remain readable. New sessions own distinct draft keys and clear only their own after commit. The editor offers an unsaved project download on conflict.

The historical archives under scripts/fixtures were generated with the Phase 08 implementation using the bundled icon. Version 1 workspaces retain their legacy kit, which also becomes a default profile. Version 1 carries no template or shortcut collection. Device reminder timestamps never migrate. A pre-existing archive cannot recover resources its writer omitted.

Preserve inserts missing records and keeps matching IDs. Project and original form a single resource. History for an incompatible original is skipped. Conflicting child ownership, orphaned input and unsafe replacements that would attach existing history to another photo fail. Replace requires explicit confirmation and leaves unrelated records alone. Preserve keeps the destination default kit. Empty or absent portable settings are handled per resource.

The seven IndexedDB stores participate in one transaction. Configuration writes happen synchronously at its end. If the transaction fails, compensation restores previous localStorage values in reverse order and reports rollback failures. A process crash between those stores or a concurrent settings writer cannot be made atomic by IndexedDB. Close other settings editors during migration and retain a separate backup. For manual verification use a disposable profile, restore, reopen and compare originals and exports before relying on the new copy.

Run node check-migration.mjs, node check-tabs.mjs and node check-workspace.mjs for isolated upgrade, concurrency, compatibility, cancellation and fresh-profile checks. Never run destructive fixture setup against an existing browser profile.

## Phase 09F.1 compatibility and rollback

No schema bump, index, data rewrite or archive version change. Existing projects can lack `editRevision`. Metadata updates and unchanged edit saves initialize that optional value from the previous revision. Unknown earlier revision gaps are treated as possible competing edits. Old unsuffixed drafts without a base name remain readable for matching project generations, including generation-less original records. Unrelated newer names take precedence.

Workspace export omits local edit lineage. Restore seeds the boundary from the destination revision on insert or confirmed replacement. Preserve keeps existing identity. Verify with `node check-recovery-metadata.mjs` in addition to the earlier migration checks. A rollback to older clients restores their timestamp filter and can leave the optional field stale after writes. Export unsaved versions separately and keep a workspace backup first. Avoid mixing old and new writers in one origin. A backup excludes pending recovery drafts.
