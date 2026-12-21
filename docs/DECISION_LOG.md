# Architecture Decision Log

## ADR-001: Vite + Vanilla TypeScript over React
- **Decision:** Use Vite + strict Vanilla TypeScript (`0` runtime dependencies).
- **Context:** The Telegram Mini App has 4 distinct flows (`assessment`, `basic-result`, `inner-world`, `comparison`), custom Canvas graphics, and mobile WebView performance constraints on low-to-mid-range Android devices.
- **Consequences:** Zero framework bundle overhead, complete control over scroll/touch/Canvas lifecycle, explicit `Component.destroy()` discipline tested with Vitest.

## ADR-002: Runtime `public/config.json` + Build-time Env for API Base URL
- **Decision:** Load `./config.json` with `cache: 'no-store'` in `loadRuntimeConfig()` before API calls, falling back to `VITE_API_BASE_URL`.
- **Context:** Backend base URLs change frequently between environments and tunnels.
- **Consequences:** Backend URL updates can be deployed or edited without touching source files or forcing full JS changes.

## ADR-003: Self-Hosted Variable WOFF2 Font Subsets
- **Decision:** Self-host 4 deduplicated variable WOFF2 files (`vazirmatn-{arabic,latin}.woff2`, `estedad-{arabic,latin}.woff2`), dropping external Google Fonts CDN and calligraphic fonts (`Amiri` / `Noto Naskh Arabic`).
- **Context:** Eliminates third-party CDN latency inside Telegram WebView (~101 KB loaded for Arabic script only) and aligns typography with the approved editorial aesthetic.

## ADR-004: Preservation of Legacy Storage Keys & Unused Assets
- **Decision:** Preserve `user_answers_v1`, `current_index_v1`, and `user_mental_analysis_v1` storage keys, and retain `1973.webp`, `the_little_prince.webp`, `main.html`, and legacy assets untouched.
- **Context:** Existing returning users keep in-progress quiz answers and cached reports seamlessly, and user requested unused images remain preserved.
