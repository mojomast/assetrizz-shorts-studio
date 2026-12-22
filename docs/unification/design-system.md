# Design system

One stylesheet: `public/unification.css`. All new and migrated surfaces use its
tokens and `.rz-*` components. Legacy page-specific styles remain for advanced
controls; overrides are additive and namespaced where possible.

## Direction

Premium dark creative workstation: restrained graphite surfaces, clear
hierarchy, useful density, one warm amber accent, teal/blue secondary accents
only for semantic states. No decorative gradients, glow, glassmorphism or card
soup. Content (preview/stage) is the visual priority.

## Tokens (approved)

- Backgrounds: `--rz-bg #0d0f12`, `--rz-bg-raised #14171c`, `--rz-surface #1a1e24`,
  `--rz-surface-2 #20252d`, `--rz-surface-3 #282e37`.
- Borders/dividers: `--rz-border #343b46`, `--rz-border-strong #4a5462`,
  `--rz-divider rgba(255,255,255,.08)`.
- Text: `--rz-text #eef2f6`, `--rz-text-secondary #b8c1cd`,
  `--rz-text-muted #8792a0`.
- Accent: `--rz-accent #f5b942`, `--rz-accent-ink #201805`,
  `--rz-selection #2b3a4d`, focus ring `--rz-focus #7cc7ff`.
- Semantic: success `#54d39a`, warning `#f2c14e`, error `#ff6b6b`, info `#7cc7ff`,
  disabled text `#69727e`.
- Spacing scale: 4, 8, 12, 16, 20, 24, 32, 40, 48 px (`--rz-s1`..`--rz-s8`).
- Type: system UI stack; sizes 12/13/14/16/20/24/32; weights 500/600/700;
  line heights 1.25/1.45. Monospace for IDs/time.
- Radius: 4, 6, 8, 12 px only (`--rz-r1`..`--rz-r4`). Pills for status only.
- Shadow: single low elevation `--rz-shadow-1`, modal `--rz-shadow-2`.
- Timing: 120ms/180ms/240ms; respect `prefers-reduced-motion`.
- Layers: shell 40, drawer 60, popover 70, dialog 80, toast 90.

## Components

Buttons (primary/secondary/ghost/danger/icon), inputs/select/textarea, checkbox,
toggle, segmented control, tabs (`role=tablist`, arrow keys), toolbar, menu/popover,
dialog, tooltip via title + accessible label, notifications/status pill, progress,
search, asset card, data table, inspector, timeline controls, empty/error states.
Every icon-only button has an `aria-label` and visible hover/focus. Focus uses
`outline: 2px solid var(--rz-focus); outline-offset: 2px`, never removed.
Hit targets minimum 32px (40px for primary touch actions). Motion reduced under
`prefers-reduced-motion: reduce`.

## Icons

Local inline SVG symbols in `public/unification-icons.mjs`, 24x24 grid, 2px
stroke, currentColor, MIT-style original drawing (no third-party icon font/CDN).

## Reference implementations

1. Home (`home.html`)
2. Creative workspace shell (`create.html` + shell)
3. Network overview (`network.html`)
4. Component reference (`component-reference.html`)

Screenshots live in `docs/unification/screenshots/`.
