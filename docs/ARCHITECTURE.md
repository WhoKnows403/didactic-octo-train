# Architecture Documentation

## Stack Choice: Vite + Vanilla TypeScript
Selected over React + TypeScript due to Telegram WebView cold-start sensitivity and feature scope (4 linear/tabbed flows with custom Canvas visuals and CSS transitions):
- **0 KB framework runtime** (`dependencies: {}`) vs ~45–55 KB React runtime.
- **Explicit lifecycle management**: Every view extends `Component` with bounded DOM listeners, `AbortController` requests, and deterministic `destroy()` cleanup (preventing listener and `requestAnimationFrame` leaks).
- **CSS-first modularity**: Scoped feature stylesheets co-located with their views, imported only when lazily routed (`import(...)`).

## Directory Structure
```text
src/
├── app/            # Runtime config, router, root shell
├── api/            # HTTP client + typed endpoint modules
├── services/       # Telegram WebApp SDK & storage adapters
├── state/          # Lightweight observable store
├── types/          # Domain, API, and Telegram type definitions
├── utils/          # DOM helpers, HTML escaper, Persian numbers, auth date, swipe
├── styles/         # Fonts, design tokens, global base rules
├── assets/         # Optimized local images & subset variable WOFF2 fonts
├── components/     # Reusable UI primitives (Overlay, Pager, RadarChart, BottomSheet)
└── features/       # Isolated routes: home, assessment, basic-result, inner-world, comparison
```

## Runtime Base URL Configuration
Backend URLs (e.g., temporary tunnels or staging domains) change frequently without frontend code changes. `src/app/config.ts` resolves:
1. `./config.json` fetched with `cache: 'no-store'` at startup (takes precedence so updates require only editing `public/config.json` or `dist/config.json`).
2. `VITE_API_BASE_URL` build-time env fallback.
