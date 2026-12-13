# Aurea button

Import `AureaButtonComponent` from `shared/button/aurea-button.component` into a standalone component.
Apply `aurea-button` to a native button for actions or a native anchor for navigation:

```html
<button aurea-button type="submit" [disabled]="busy()">Create journal</button>
<button aurea-button type="button" variant="secondary" (click)="cancel()">Cancel</button>
<button aurea-button type="button" variant="tertiary" icon="refresh">Retry</button>
<a aurea-button routerLink="/journals/new" icon="edit">Create your first journal</a>
```

`variant` defaults to `primary`; `icon` is an optional leading Material Symbol name.
Labels preserve the capitalization of their translated content. Native attributes,
events, form submission, accessibility labels, and router links work as usual. Set the button
`type` explicitly (`button` for non-submit actions). Use native `disabled` on buttons; anchors
are for available navigation and do not support disabling.
