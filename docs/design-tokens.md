# Oat & Cocoa — design tokens (DUC-15)
Status: implementation draft; user-approved DUC-12 specification remains authoritative.
Base: e809fd97f86344b8ca0cd84d3bf4dac79a788ce5. Design source: https://linear.app/duckdzung/issue/DUC-12/uiux-design-ia-user-flows-and-visual-direction
## Token contract
src/styles/tokens.css owns product primitive palette and semantic roles; src/styles/theme.css exposes namespaced Tailwind 4 utilities using @theme inline. Use semantic role variables (e.g. income, expense, success, danger, focus) not palette variables. Income/expense and success/danger share values but remain independent roles. Category icon tones green/pink/amber/blue/oat/neutral use category roles; budget bars use chart-income/expense/warning. Future Reports chart palette not invented. Icon assets Neko/Logo retain authored static SVG colors (approved exception). Existing global MagicPath neutral export theme in index.css is NOT a second Oat & Cocoa source; it is a legacy compatibility bridge with different names, unchanged pending DUC-16. No new dark palette.
Existing .mk aliases map to product tokens; generated and category CSS use centralized colors, spacing scale, common radii/typography, target and layout metrics; legacy non-scale spacing, line-height 1.45, 28px wordmark, 640px mobile sheet max, exact breakpoint rules and shadow geometry retained for parity. Typography rem scale Display 32/800/40, H1 24/700/32, H2 20/700/28, H3 16/700/24, Body 14/400/20, Label 14/600/20, Caption 12/400/16 at 16px root. Approved values available, not every legacy instance normalized; preserve existing body line-height and weight unless reviewed. Mobile input size token 16px, 44px target; sidebar 240, bottom nav 64 + safe area, desktop dialog max 480, content 1280. Existing CSS media boundaries 767/768 and 1023/1024 stay in place; Tailwind named breakpoint mapping 48rem/64rem at default browser 16px. CSS variables cannot be substituted in native media queries; DUC-16 consolidates cascade and handles zoom. Existing 360px width, 650px height, 1240px special layout retained. Motion fast 150ms/normal 200ms, preserve legacy animation timings in this step; prefer reduced motion. Existing z-index values (20, 5, 1, 21, 30, 31, 22, 2, 3, 12, 24!important) retained; don't normalize overlay order until DUC-16/17. New UI uses semantic roles; examples: transaction amount uses income or expense plus signed text/label; alert uses danger + danger-bg plus explicit message; selected state uses surface-muted + primary-hover plus checkmark; focus outline uses focus role; category labels carry text in addition to icon tone; chart bars need labels/legend and accessible data alternative.
## Contrast audit
WCAG 2.2 1.4.3 and 1.4.11: normal text >=4.5:1, large text and essential non-text >=3:1. Ratios calculated with sRGB relative luminance from approved opaque palette; no rounding for pass/fail. Opacity, compositing, focus adjacency and actual dynamic states require rendered checks; no full WCAG claim.
| Foreground | Background | Ratio | Minimum | Result |
| --- | --- | ---: | ---: | --- |
| on-primary | primary | 5.69 | 4.5 | Pass |
| on-primary | primary-hover | 7.80 | 4.5 | Pass |
| on-primary | primary-pressed | 9.55 | 4.5 | Pass |
| foreground | background | 11.03 | 4.5 | Pass |
| foreground | surface | 12.09 | 4.5 | Pass |
| foreground | surface-muted | 9.39 | 4.5 | Pass |
| foreground | secondary | 6.98 | 4.5 | Pass |
| foreground-muted | background | 5.09 | 4.5 | Pass |
| foreground-muted | surface | 5.58 | 4.5 | Pass |
| foreground-muted | surface-muted | 4.34 | 4.5 | Avoid normal text / review |
| foreground-muted | neutral-bg | 4.71 | 4.5 | Pass |
| primary | background | 5.19 | 4.5 | Pass |
| primary | surface-muted | 4.42 | 4.5 | Avoid normal text / review |
| primary-hover | surface-muted | 6.06 | 4.5 | Pass |
| income | income-bg | 4.69 | 4.5 | Pass |
| expense | expense-bg | 4.64 | 4.5 | Pass |
| success | success-bg | 4.69 | 4.5 | Pass |
| danger | danger-bg | 4.64 | 4.5 | Pass |
| warning | warning-bg | 4.72 | 4.5 | Pass |
| info | info-bg | 4.90 | 4.5 | Pass |
| neutral | neutral-bg | 4.71 | 4.5 | Pass |
| income | surface | 5.34 | 4.5 | Pass |
| expense | surface | 5.33 | 4.5 | Pass |
| warning | surface | 5.32 | 4.5 | Pass |
| info | surface | 5.68 | 4.5 | Pass |
| income | background | 4.87 | 4.5 | Pass |
| expense | background | 4.86 | 4.5 | Pass |
| warning | background | 4.85 | 4.5 | Pass |
| info | background | 5.18 | 4.5 | Pass |
| on-primary | expense | 5.33 | 4.5 | Pass |
| on-primary | accent | 2.30 | 4.5 | Avoid normal text / review |
| foreground | accent | 5.26 | 4.5 | Pass |
| border | surface | 1.45 | 3 | Decorative only |
| input-border | surface | 3.81 | 3 | Pass |
| input-border | background | 3.47 | 3 | Pass |
| focus | surface | 5.69 | 3 | Pass |
| focus | surface-muted | 4.42 | 3 | Pass |
| primary | secondary | 3.28 | 4.5 | Avoid normal text / review |
| disabled-text | disabled-bg | 3.32 | 4.5 | Inactive exception only |
## Findings and migration constraints
- Muted text on muted surface 4.34 and primary on muted surface 4.42: below normal text AA. Existing category unselected tab labels and oat icon backgrounds are review targets; icons may meet non-text 3:1, but normal text may not. Proposed future fix for affected text: foreground or primary-hover on surface-muted; do not change approved palette or existing visuals without review.
- Accent on white/white on accent 2.30: brand/decorative only, use foreground on accent for essential text (5.25). Neutral border on white 1.45: decorative only; essential control boundary uses input-border. Disabled text pair 3.32 exempt only for actually inactive UI, maintain legibility.
- Primary on secondary 3.28: avoid normal text, use foreground (6.98). Check actual controls, focus, keyboard, drag reorder, hover/pressed/disabled/loading/error, labels, and short viewport in DUC-16..18. No contrast fix or UX deviation authorized in DUC-15; propose targeted review instead.
- Font is existing remote Nunito Sans weight 400 import with browser synthesis/fallback; no font provider or font weight download change in this PR. Font reliability/offline and platform WebView are later tasks. Fixed screenshot metadata comparison required. 
- Existing alpha shadow/overlay colors preserve exact source bytes and compositing; not semantic foreground text. Legacy export base theme and broken-image fallback unchanged (DUC-16/23). Raw colors in static logo/mascot SVG allowed. No new dependencies.
- Verification: yarn test (60 existing + 3 token tests), yarn build/lint, isolated Playwright (84 existing + 2 responsive tests), six-viewport visual capture and comparison against approved DUC-14 archive; no merge until checked. Rollback revert this PR; no domain, state or business-rule change.
References: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html ; https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html ; https://tailwindcss.com/docs/theme .
