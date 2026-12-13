# Aurea bottom menu

Shared bottom navigation with journal and settings links, plus disabled Home, create entry,
and Aurea AI placeholders. The center edit icon is reserved for creating an entry within a
journal and does not navigate yet. Icons use Material Symbols.

```html
<aurea-bottom-menu />
```

Import `AureaBottomMenuComponent` from `./shared/bottom-menu/aurea-bottom-menu.component`.
The component requires Angular router providers and is fixed to the bottom of the viewport.
The app shell reserves 64px for it. Menu links, accessible labels, and styles live here.
