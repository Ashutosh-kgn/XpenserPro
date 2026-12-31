# XpenserPro — Design System Specification (Loop 2: Design)

## 1. Design Direction
Restrained hybrid dark/light fintech workspace inspired by Linear, Stripe, Revolut, and Apple.
- Crisp 1px borders (`--border`), calm charcoal/midnight surfaces in dark mode, warm stone off-white surfaces in light mode.
- Avoid generic purple/blue gradient fills, excessive glow effects, decorative floating blobs, or overly rounded cards.

## 2. Color Tokens
| Role | Light | Dark | Usage |
|---|---|---|---|
| Background | `#fafaf9` | `#090a0c` | Primary viewport canvas |
| Surface | `#ffffff` | `#111317` | Cards, panels, tables |
| Surface Muted | `#f2f2ef` | `#181b21` | Subtle wells, hover rows |
| Border | `rgba(17,19,23,0.1)` | `rgba(255,255,255,0.085)` | Hairline structural dividers |
| Income (Emerald) | `#0d9f6e` | `#10b981` | Income, positive delta, primary focus ring |
| Expense (Muted Red) | `#c93b3b` | `#e05a5a` | Expenses, budget overruns |
| Info (Soft Blue) | `#3f73b0` | `#5d94d4` | Secondary info, transfers |
| Highlight (Subtle Gold) | `#b38c36` | `#d4af59` | Goals, selected accents |

## 3. Typography
- **Sans:** Geist (`--font-geist-sans`) via `next/font/google`
- **Mono:** Geist Mono (`--font-geist-mono`) for badges, dates, and code labels
- **Financial Figures:** Always use `.tabular-nums` so currency columns align cleanly.

## 4. Glassmorphism Rules
Apply `.glass-surface` selectively: sticky navigation bar, modal dialogs, command/search palette, and key floating hero previews — never on every dashboard card.

## 5. Motion & Accessibility
- Respect `prefers-reduced-motion: reduce` globally in `globals.css`.
- Maintain `:focus-visible` emerald outline across interactive elements.
- Semantic HTML landmarks and WCAG AA contrast across both themes.
