# Feature boundaries

`journals/` owns Journal CRUD presentation and application state. Its IndexedDB adapter is the only active Journal persistence implementation and uses the shared `LOCAL_DATABASE`. The shared `@aurea/domain` package is framework-independent. `settings/` remains its existing route. Future `entries/` and `ai/` features belong in separate boundaries when their workflows are designed; they are intentionally not scaffolded as empty modules.
