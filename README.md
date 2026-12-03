# StudentWowDeals

A fast, performance-optimized React + TypeScript + Vite front end for **StudentWowDeals** — verified student discounts, instant promo codes, and stackable cashback rewards.

## Highlights

- **Fast Initial Load**: Vite 6 + React 19 + ES2022 production build with manual vendor chunking (`react-vendor`, `router`, `icons`) and route-level `React.lazy` + `Suspense` code splitting.
- **Zero-Lag Interactions**: `useDeferredValue` for non-blocking search & filtering, `React.memo` on deal cards, and CSS `content-visibility: auto` on below-the-fold sections.
- **Responsive Light & Dark UI**: Built with Tailwind CSS v4, system theme auto-detection without flash of unstyled content, and accessible interactive modals and toasts.
- **Core Student Flows**:
  - Instant search & trending brand shortcuts
  - Category directory (`/deals` and `/deals/:category`) with offer-type filtering and sorting
  - Interactive deal detail modal with promo code reveal, one-click copy, and verification upvote
  - Student email verification flow (`/verify`) with persistent local state
  - Saved deals watchlist (`/saved`)

## Getting Started

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — Start local Vite dev server
- `npm run build` — Type-check with TypeScript and build optimized production bundle
- `npm run lint` — Run TypeScript type check (`tsc --noEmit`)
- `npm run preview` — Preview the production build locally
