# Design System Documentation

## Visual Identity
Derived directly from Insight's painterly twilight artwork (`little.webp`, `analysis_image.webp`, `inner_world.webp`, `comparison_analysis.webp`, `fantastic.webp`):
- **Canvas Surface:** `--bg: #111317`, `--surface: #181b21`, `--surface-2: #20242c`
- **Typography Ink:** `--ink: #efece3` (warm ivory), `--ink-lead: #f7f4ec`, `--ink-2: #b3aea2`, `--ink-3: #706d64`
- **Semantic Accents:** `--sage: #8da88b` (`--sage-ink: #0f140f`) for primary reflective actions; `--amber: #d8af7b` (`--amber-prose: #e7d2b4`) for warm highlights and quotes.
- **Hairlines:** `--hairline: rgba(239, 236, 227, 0.1)`, `--hairline-strong: rgba(239, 236, 227, 0.2)`

## Typography
- **Display:** `Estedad` (variable `600 800`, self-hosted WOFF2)
- **Body & UI:** `Vazirmatn` (variable `300 700`, self-hosted WOFF2)
- Strictly avoids calligraphic fonts (`Amiri`, `Noto Naskh Arabic`) and applies `letter-spacing: 0` across Persian text so cursive glyph connections stay intact.
- Editorial prose measures use generous line-height (`1.95`–`2.0`) and `overflow-wrap: break-word` to support long Persian/mixed outputs without clipping.

## Anti-AI-Pattern Guardrails
- No decorative neon glows, arbitrary backdrop-blur glassmorphism stacks, or generic SaaS metric cards.
- No fake telemetry or decorative shimmer on static views.
- Each feature honors its real data structure: `little.webp` stays framed cleanly (`18%–45%` horizon zone clear), `RadarChart` renders crisp geometric Canvas nodes, `InnerWorldView` adapts to variable section counts (`1..12`), and `ComparisonView` renders a borderless 60fps dual-wave synthesis canvas.
