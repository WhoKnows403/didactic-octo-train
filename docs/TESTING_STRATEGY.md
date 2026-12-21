# Testing Strategy

## Pyramid
1. **Static Verification (`npm run typecheck && npm run lint`)**
   - TypeScript strict mode (`noUncheckedIndexedAccess`, `noUnusedLocals`, `noImplicitReturns`)
   - ESLint (`typescript-eslint` strictTypeChecked) + Stylelint (`stylelint-config-standard`)
2. **Unit & Component Tests (`npm run test` via Vitest + Happy DOM)**
   - Runtime config loader, API error/timeout handling, XSS sanitization, Persian numerals, `authDate` expiry checks
   - Parsers (`parseBasicReport` with `##` and emoji headings, `parseComparison` footer split, `sectionRegistry` optional/unknown roles)
   - Component lifecycle verification (`destroy()` removes event listeners and cancels `requestAnimationFrame`)
3. **End-to-End Mobile Tests (`npm run test:e2e` via Playwright on Pixel 7 viewport)**
   - Built bundle served at `/didactic-octo-train/` via `vite preview`
   - Route dispatch (`?flow=home|quiz|result|inner_world|comparison`), offline cache, `404/429/500` overlays, swipe navigation, responsive widths (`320px`–`430px`), and `>=44px` touch target verification
4. **Production Build & Budget Audit (`npm run build`)**
   - Verify bundle sizes (`Initial JS < 15 KB gzip`, `Initial CSS < 8 KB gzip`) and relative asset resolution.
