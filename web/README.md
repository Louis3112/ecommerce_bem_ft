# FT UNESA Store — web

React 19 + Vite + TypeScript client for the store API. Client-side only, no SSR.

## Stack

Vite 7 · React 19 · TanStack Router (file-based via Vite plugin) · TanStack
Query v5 · openapi-typescript types + openapi-fetch typed client · RHF + Zod ·
Tailwind v4 · Zustand (session + UI state only).

## First run

```bash
cp .env.example .env   # VITE_API_URL to the backend (tunnel or localhost)
bun install
bun run gen:api --spec=http://localhost:3000/api-json
bun run dev            # serves on :5173 (strict)
```
