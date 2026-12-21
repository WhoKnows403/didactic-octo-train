# Insight Mini App — Engineering Roadmap

## Mission
Rebuild the Insight Telegram Mini App from a 6,956-line single-file legacy monolith (`v1-legacy-monolith`) into a modular, type-safe **Vite + Vanilla TypeScript** application with zero runtime framework dependencies, an original editorial visual identity, and full behavioral parity with `insight-engine`.

## Sprint Status

| Sprint | Scope | Status |
| :--- | :--- | :--- |
| **Sprint 0** | Toolchain (`Vite`, `TS`, `Vitest`, `Playwright`, `ESLint`, `Stylelint`), local variable fonts, image optimization, runtime `config.json`, baseline docs | Done (`b6cf520`) |
| **Sprint 1** | Design System tokens & base CSS, Types, Sanitizers, Storage/Telegram services, Typed API Client, Router/Store, `HomeView` | Done (`feat/modern-architecture`) |
| **Sprint 2** | Assessment Flow (`little.webp` composition, `questions.json` loader, CloudStorage sync, `preload="none"` audio, submission & error states) | Done (`1d627ba`) |
| **Sprint 3** | Basic Result (`parseBasicReport` dual parser, `RadarChart` High-DPI Canvas, `user_mental_analysis_v1` offline cache, Telegram order CTA) | Done (`5127211`) |
| **Sprint 4** | Inner World (12-role editorial reader, TOC `BottomSheet`, `fantastic.webp`, micro-experiment persistence) & Comparison (60fps dual-wave canvas, footer parser) | Done (`87fd51e`) |
| **Sprint 5** | Full E2E suite (`320px`–`430px`), CI GitHub Pages deploy workflow, bundle budget audit, unused-asset/read-only verification, final docs | Done (`feat/modern-architecture`) |

## Performance & Quality Budgets
- Initial JS bundle: `< 15 KB` gzip
- Initial CSS bundle: `< 8 KB` gzip
- `src/assets/images/little.webp`: `< 95 KB` (measured: `31.1 KB`)
- `public/media/bg-music.mp3`: `<audio preload="none">` (0 bytes on initial load)
- Runtime `dependencies`: `0`
- Backend (`insight-engine`): Strictly Read-Only
- Unused legacy assets (`1973.webp`, `the_little_prince.webp`, `main.html`, `preview/`, root `little.webp`): Preserved
