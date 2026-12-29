# UI style

The common visual style of SideQuest (task UI-STYLE). Every screen uses it through the design tokens in
`frontend/src/styles/_tokens.scss`, the shared classes in `frontend/src/styles/_components.scss`, the components in
`frontend/src/app/shared/ui/` and the shell in `frontend/src/app/core/layout/`. No UI component library (ADR 0006).

## 1. Direction: "field map"

**Scene.** A player outdoors, in daylight, checks a mission and its timer on the phone; at the exam the same
screens run on a laptop and a projector. Both need calm surfaces, strong text contrast and colors that carry a
meaning, not decoration.

**Choice.** Neutrals tinted toward a green-teal (hue 165), the color of a topographic map; one primary green-teal
for actions and the current selection; one vermilion accent kept for what is urgent in the game: secret missions
and timers. Two alternatives were drawn and discarded: an achromatic "wayfinding" style with a signal yellow (very
recognizable, but loud for a tool used every day) and a refinement of the scaffold indigo (safe, but without an
identity).

**Color strategy: restrained.** Tinted neutrals everywhere; the primary only on actions, links and the current
page; the accent on less than a tenth of any screen.

## 2. Color tokens

All colors are OKLCH custom properties. Components use only these names, so the dark theme
(`prefers-color-scheme: dark`) is one override block.

| Token | Role |
|---|---|
| `--color-bg` | Page background |
| `--color-surface` | Cards, inputs, top bar |
| `--color-surface-2` | Second layer: side navigation, hover, neutral badges |
| `--color-text` / `--color-text-muted` | Body text / secondary text, placeholders |
| `--color-border` / `--color-border-strong` | Dividers / input and button outlines (3:1 against the surface) |
| `--color-primary`, `-hover`, `-soft`, `-contrast` | Primary actions, links, current page (soft = selected background) |
| `--color-accent`, `-soft`, `-contrast` | Secret missions and timers only |
| `--color-success`, `--color-warning`, `--color-danger` (+ `-soft`) | States: confirmations, warnings, errors and destructive actions |
| `--color-focus` | Focus ring (blue, so it differs from the primary) |
| `--color-backdrop` | Overlay behind the mobile drawer and dialogs |

### Contrast (WCAG AA)

Computed from the OKLCH values (WCAG 2 relative luminance). Text needs 4.5:1, outlines and the focus ring 3:1.

| Foreground | Background | Minimum | Light | Dark |
|---|---|---|---|---|
| `--color-text` | `--color-bg` | 4.5:1 | 16.1:1 | 16.1:1 |
| `--color-text` | `--color-surface` | 4.5:1 | 16.8:1 | 14.9:1 |
| `--color-text` | `--color-surface-2` | 4.5:1 | 14.8:1 | 13.4:1 |
| `--color-text-muted` | `--color-bg` | 4.5:1 | 6.8:1 | 8.3:1 |
| `--color-text-muted` | `--color-surface` | 4.5:1 | 7.0:1 | 7.7:1 |
| `--color-text-muted` | `--color-surface-2` | 4.5:1 | 6.2:1 | 7.0:1 |
| `--color-primary` | `--color-surface` | 4.5:1 | 6.5:1 | 8.6:1 |
| `--color-primary` | `--color-bg` | 4.5:1 | 6.3:1 | 9.3:1 |
| `--color-primary` | `--color-primary-soft` | 4.5:1 | 5.5:1 | 6.5:1 |
| `--color-primary-contrast` | `--color-primary` | 4.5:1 | 6.5:1 | 9.3:1 |
| `--color-primary-contrast` | `--color-primary-hover` | 4.5:1 | 8.5:1 | 11.4:1 |
| `--color-accent-contrast` | `--color-accent` | 4.5:1 | 5.5:1 | 7.8:1 |
| `--color-accent` | `--color-accent-soft` | 4.5:1 | 4.8:1 | 5.9:1 |
| `--color-success` | `--color-surface` | 4.5:1 | 6.2:1 | 9.3:1 |
| `--color-success` | `--color-success-soft` | 4.5:1 | 5.4:1 | 7.6:1 |
| `--color-warning` | `--color-surface` | 4.5:1 | 5.7:1 | 10.0:1 |
| `--color-warning` | `--color-warning-soft` | 4.5:1 | 5.0:1 | 7.8:1 |
| `--color-danger` | `--color-surface` | 4.5:1 | 6.1:1 | 6.9:1 |
| `--color-danger` | `--color-danger-soft` | 4.5:1 | 5.3:1 | 5.7:1 |
| `--color-danger-contrast` | `--color-danger` | 4.5:1 | 6.1:1 | 7.5:1 |
| `--color-border-strong` | `--color-surface` | 3:1 | 3.6:1 | 3.7:1 |
| `--color-focus` | `--color-bg` | 3:1 | 5.3:1 | 8.9:1 |
| `--color-focus` | `--color-surface` | 3:1 | 5.6:1 | 8.3:1 |

## 3. Typography

- One family: the system UI font (`system-ui`, Segoe UI, Roboto…). No font download, no dependency, familiar on
  every device.
- Fixed rem scale with ratio about 1.2: `--font-size-sm` 0.875rem, `-md` 1rem, `-lg` 1.125rem, `-xl` 1.375rem,
  `-2xl` 1.75rem. Product screens are read at a fixed size, so the scale is not fluid.
- Headings: weight `--font-weight-bold` (650), letter-spacing -0.01em, `text-wrap: balance`. Paragraphs use
  `text-wrap: pretty`.
- Numbers that change (timers, counters, points): class `numeric` or the `badge` class, which use tabular digits.

## 4. Space, shape, elevation, motion

- Spacing scale `--space-1` … `--space-7` (0.25rem to 3rem).
- Radii: `--radius-sm` inputs, `--radius-md` buttons and navigation items, `--radius-lg` cards, `--radius-pill`
  badges.
- Elevation: `--shadow-sm` on cards, `--shadow-md` on toasts and dialogs only.
- Motion only for state changes, 150–200 ms with `--ease-out`: drawer, hover, toast entrance. Reduced motion turns
  it off (`_base.scss`).
- Stacking order: `--z-sticky` (top bar) < `--z-overlay` (backdrop) < `--z-drawer` < `--z-toast` < `--z-skip-link`.

## 5. Components

| Pattern | Use |
|---|---|
| `.btn`, `.btn-primary`, `.btn-danger` | One primary action per view; danger only for destructive actions. Hover, active, focus and disabled states are defined. |
| `.badge` (+ `-primary`, `-accent`, `-success`, `-danger`) | Short states: Draft, Published, Secret · 45:00. `badge-accent` only for secret missions and timers. |
| `.card` | Groups of fields or a summary; never a card inside a card. Lists of items are rows, not grids of cards. |
| Inputs | Outline `--color-border-strong`, focus ring `--color-focus`, invalid state `--color-danger`. |
| Toasts, error banner | Tinted background and full border in the state color (no colored side stripe). |
| Icons | Inline SVG, 24×24 grid, 2px stroke, `currentColor`. |

## 6. Navigation

The side navigation follows the session (`core/layout/nav-links.ts`, `visibleLinks()`): "Log in" only for
visitors, personal pages and "Log out" only when logged in, "Admin" only for administrators. It reads
`AuthService.isAuthenticated()` and `isAdmin()`; it does not change `core/auth`. Hiding a link is only
convenience: the route guards and the backend still check every request.

## 7. Screenshots

| Before (scaffold) | After, light | After, dark | Mobile, 360 px |
|---|---|---|---|
| ![before](img/ui-style-before-1280.png) | ![light](img/ui-style-light-1280.png) | ![dark](img/ui-style-dark-1280.png) | ![mobile](img/ui-style-nav-360.png) |

## 8. Rules for the feature pages

- Use the tokens and the shared classes; no hex or rgb colors in feature styles.
- New states or colors go into `_tokens.scss` through a contract-change, with their contrast checked.
- Check every new page at 360, 768 and 1280 px and in the dark theme (QA-RESPONSIVE checks all of them at M6).
