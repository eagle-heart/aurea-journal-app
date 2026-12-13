# Aurea card

Import `AureaCardComponent` from `shared/card/aurea-card.component` into a standalone component.

```html
<aurea-card
  title="Training"
  subtitle="Track your progress"
  leftIcon="fitness_center"
  rightIcon="chevron_forward"
/>
<aurea-card title="Reading notes" leftEmoji="📖" />
```

`title` is required. `subtitle`, `leftIcon`, `leftEmoji`, and `rightIcon` are optional.
Icons are Material Symbol names. If both left inputs are supplied, the emoji takes precedence.
Icons and emoji are decorative; the text conveys the card's meaning.

For an interactive trailing action, project a native button or link with `aurea-card-action`
instead of supplying `rightIcon`. The caller owns its styling, accessible name, events, and
state. The card itself is a non-interactive layout and does not add a tab stop.

```html
<aurea-card [title]="journal.name" [leftEmoji]="journal.emoji">
  <button aurea-card-action type="button" aria-label="Journal actions" (click)="openMenu()">
    <span class="material-symbols-outlined" aria-hidden="true">more_vert</span>
  </button>
</aurea-card>
```

The card fills its container and grows for long text rather than clipping content.
