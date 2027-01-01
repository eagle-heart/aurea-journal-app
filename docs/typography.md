# Typography

Shared typography classes are defined in `apps/mobile/src/theme/typography.scss`
and loaded globally by `styles.scss`. They mirror the Typography section in the
[Figma design](https://www.figma.com/design/Do7pXktA4YIJKm1FLE2mqr/Aurea-Journal-App?node-id=2-10).

| Class                                  | Font               | Size at default browser settings | Weight    |
| -------------------------------------- | ------------------ | -------------------------------- | --------- |
| `aurea-display-xl`                     | Cormorant Garamond | 48px                             | 400       |
| `aurea-display-l`                      | Cormorant Garamond | 40px                             | 400       |
| `aurea-heading-l`                      | Cormorant Garamond | 32px                             | 400       |
| `aurea-heading-m`                      | Cormorant Garamond | 26px                             | 400       |
| `aurea-heading-s`                      | Cormorant Garamond | 22px                             | 400       |
| `aurea-body-l` / `aurea-body-l-bold`   | Manrope            | 18px                             | 400 / 700 |
| `aurea-body-m` / `aurea-body-m-bold`   | Manrope            | 16px                             | 400 / 700 |
| `aurea-body-s` / `aurea-body-s-bold`   | Manrope            | 14px                             | 400 / 700 |
| `aurea-body-xs` / `aurea-body-xs-bold` | Manrope            | 12px                             | 400 / 700 |

Sizes use `rem` to respect browser font-size preferences. All styles use normal
(automatic) line height and zero letter spacing. Both fonts are bundled locally;
no network font service is required.

```html
<h1 class="aurea-heading-l">Journals</h1>
<p class="aurea-body-s">Supporting text</p>
```

Classes only set typography, not margins, colors, or layout. Body text defaults to
`aurea-body-m`. Shared Aurea buttons and inputs apply their classes automatically;
icons and emoji retain independent sizing.
