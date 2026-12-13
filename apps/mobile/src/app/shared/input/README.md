# Aurea input

Import `AureaInputDirective` and Ionic's `IonInput` in the consuming standalone component.

```html
<ion-input aurea-input formControlName="name" placeholder="Enter your name" />
```

The directive adds the `aurea-input` class. Shared styles are loaded once from
`src/styles.scss` and only apply to opted-in inputs. They provide the surface color,
14px radius, horizontal padding, typography, and no focus underline.

Ionic continues to handle input types, forms, validation, and events. Labels, error
messages, and surrounding layout remain the consuming page's responsibility.
