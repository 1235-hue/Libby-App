# LibbyApp

LibbyApp is a discovery-first reading platform demo built with React, TypeScript, Vite, and a responsive dark interface. It brings publication discovery, creator voices, reading lists, and a focused reader into one consumer-facing experience.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev
```

Copy `.env.example` to `.env.local` to configure the typed API provider seam. The current page components still use local seed data; connecting them to the HTTP provider is future integration work.

## Available commands

- `npm.cmd run dev` — start Vite
- `npm.cmd run build` — strict TypeScript build and production bundle
- `npm.cmd run lint` — run ESLint
- `npm.cmd run test` — run Vitest tests

## Demo functionality

- Responsive discovery home, search with format/language filters, and topic discovery
- Publication details and a text reader with themes, font controls, bookmarks, and progress
- Persistent saved reads, author follows, reading playlists, reader preferences, reader notes/reactions, book-club membership, and creator drafts
- Local-only creator media selection with file type/size checks and an image preview
- Production service worker caches the app shell; it does not cache API responses or protected publications
- Simulated authentication, checkout, creator metrics, and moderation screens are clearly labeled
- Local demo state is stored in the browser via Zustand persistence

The current reader demo renders sample text only. PDF/EPUB rendering, actual media uploads, collaborative/social APIs, full authentication, real payments, and backend authorization require their respective production integrations and are not represented as complete.

## Safety and production boundaries

Frontend state is not an authorization boundary. Premium access, account roles, uploads, payments, and protected content must be validated by the backend. The checkout and admin views in this demo do not process money or perform privileged actions. Do not put provider secrets in `VITE_*` variables.
