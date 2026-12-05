# FT UNESA Store — web · Design direction

Source of truth for the web client's visual identity. Every token, string, and
path below is pulled from the actual code, not invented. When this document and
the code disagree, the code wins; update this file.

## Purpose

FT UNESA Store is the storefront for official Faculty of Engineering
merchandise, Universitas Negeri Surabaya (Fakultas Teknik UNESA), run by the
student council BEM FT UNESA. Buyers browse a limited-drop catalog of tees,
hoodies, and accessories, order online, and pick up at the campus counter or
have it delivered.

The `web/` package is the client: React 19 + Vite + TypeScript SPA, client-side
only, no SSR. All user-facing text is Bahasa Indonesia. Two surfaces share one
design system:

- **Shopper** — landing (`/`), catalog (`/katalog`), product (`/products/$slug`),
  cart, checkout, orders, auth (login, register, verify, reset).
- **Admin ("Dasbor Toko")** — orders, products, users, settings under `/admin`.

## Goals

- Make the first impression feel like a **limited drop**, not a storefront.
  The landing page is deliberately a single camera move ("OneShot") over four
  acts: ARRIVAL → CONVICTION → PROOF → CALL, on a 900vh scroll timeline.
- Sell urgency honestly: "Stok terbatas. Siapa cepat, dia dapat." Stock falls
  when payment is confirmed, not when an order is placed.
- Keep the transactional surfaces calm and legible even though the landing is
  high-motion: reduced-motion and no-JS-like fallbacks are first-class.
- Ship real states, not a happy path: loading, empty, and error states exist
  across catalog, product, cart, and orders via `QueryState`.

## Critical files

| File | Role |
| --- | --- |
| `src/index.css` | The whole token system: Tailwind v4 `@theme`, `:root` CSS variables, and the signature utilities (`font-display`, `text-outline`, `link-sweep`, marquee, `texture-dots`). |
| `src/main.tsx` | Entry. Fonts (`@fontsource/anton`, `@fontsource-variable/archivo`), QueryClient defaults (30s stale, retry 1), router. |
| `src/routes/__root.tsx` | Root shell: `Preloader`, `Header`, `Footer`, `Toasts`, and the 404 page. |
| `src/routes/*.tsx` | File-based TanStack Router routes; one file per page (see Purpose). |
| `src/components/landing/OneShot.tsx` | The landing page dispatcher: desktop scroll film vs. static fallback. |
| `src/components/landing/manifesto.tsx` | `HEADLINE`, `MANIFESTO`, magnetic/scroll character components, shared `EASE`. |
| `src/components/landing/one-shot-desktop.tsx` | The 900vh scroll timeline (acts 1–4). |
| `src/components/landing/one-shot-static.tsx` | Static/reduced-motion/mobile landing. |
| `src/components/landing/ProductPanel.tsx` | The product "panel" card used on the landing strip. |
| `src/components/landing/Preloader.tsx` | Intro counter (0→100), plays once per tab session. |
| `src/components/layout/` | `header.tsx`, `footer.tsx`, `user-menu.tsx`. |
| `src/components/ui/` | shadcn-style primitives (`button`, `badge`, `card`, `input`, `label`, `skeleton`, `separator`, `Dialog`) plus app-level `QueryState`, `PageContainer`, `Toasts`, `ApiErrorBoundary`. |
| `src/lib/api/` | Typed client: `client.ts`, `envelope.ts`, `fetch.ts`, `images.ts`, generated `schema.d.ts`, and `hooks/` (catalog, cart, orders, auth, payments, admin). |
| `src/lib/session/store.ts` | Zustand store for session + UI state only. |
| `src/lib/format.ts` | `formatIDR` (Rupiah, `id-ID`) and `formatDateTime`. |
| `src/lib/auth/` | `guard.ts`, `AdminGate`, session refresh. |
| `src/lib/errors.ts` | `friendlyError` — maps backend messages to Indonesian copy. |
| `vite.config.ts` | TanStack Router plugin, Tailwind, tsconfig paths; port 5173 strict. |
| `components.json` | shadcn config: new-york style, neutral base, lucide icons, `src/index.css`. |

## Visual identity

The identity is a high-contrast, sporty merch look: deep forest green ground,
warm cream surface, one electric "volt" yellow accent, heavy condensed display
type, and sharp corners. No rounded pill look; corners are squared throughout.

### Color — exact tokens from `src/index.css :root`

Core palette (green + cream + volt):

| Token | Hex | Use |
| --- | --- | --- |
| `background` | `#1b3a2a` | Deep forest green; page ground. |
| `foreground` | `#fff9ed` | Warm cream; primary text on green. |
| `volt` | `#ffe57a` | Electric yellow accent. CTA fill, active nav, price, focus ring, selection. |
| `volt-foreground` | `#1b3a2a` | Text on volt. |

Supporting tokens:

| Token | Hex | Use |
| --- | --- | --- |
| `secondary` / `foreground` flip | `#fff9ed` | Light surface; the catalog page swaps to `bg-secondary text-secondary-foreground`. |
| `card` / `popover` | `#224433` | Raised surfaces on the green ground. |
| `muted` / `muted-foreground` | `#2a4a3a` / `#b9c8a2` | Muted surface / sage muted text. |
| `sage` | `#b9c8a2` | Secondary muted green. |
| `ink` | `#4a5d4e` | Muted dark-green text on light surfaces. |
| `border` / `input` | `#3a5c48` | Hairlines and input borders. |
| `ring` | `#ffe57a` | Focus rings. |
| `destructive` / `danger` | `#c2461f` / `#ff9d7a` | Out-of-stock ("Habis"), errors. |
| `primary` / `accent` | `#ffe57a` | Alias for volt (shadcn `primary`/`accent`). |

Note: `primary`, `accent`, and `volt` all resolve to the same yellow `#ffe57a`.
The distinctive name is `volt`; it is the single accent the whole UI leans on.

### Typography

- **Display** — `Anton` (heavy condensed grotesque), via `--font-display`.
  All-caps, tight leading (`leading-[0.86]`–`0.95`), used for headlines,
  product names, the "FT"/"FT UNESA" wordmarks, prices, and the 404.
- **Body/UI** — `Archivo Variable` (grotesque sans), via `--font-sans`.
- **Data labels** — system `font-mono` for small factual text: counter hours,
  email, Instagram handles, "Tanpa spam" note.

Recurring type treatments:

- Eyebrows: `text-[10px]`/`text-xs`, bold, uppercase, wide tracking
  (`tracking-[0.2em]`–`tracking-[0.4em]`).
- Buttons/CTAs: uppercase, bold, `tracking-widest`, sharp corners.
- Display sizes are `clamp()`-based so the huge type survives any width.

### Radius & shape

`--radius: 0.375rem` (6px) with scale multipliers up to `4xl`, but the app
overrides to `rounded-none` on product cards, buttons, badges, and inputs.
Treat **square corners** as the identity; the shadcn radius tokens exist but are
rarely the visible choice.

### Motion

- Signature easing everywhere: `EASE = [0.22, 1, 0.36, 1]`.
- Landing "OneShot" is a scroll-scrubbed film (framer-motion `useScroll` +
  `useTransform`): hero hold → manifesto reveal → horizontal product strip with
  inner parallax → full-bleed volt call-to-action.
- Magnetic headline characters follow the pointer (`MagneticChar`).
- `Preloader`: intro counter 0→100 once per tab session
  (`sessionStorage "ft-unesa.introSeen"`), exits upward.
- Marquee utilities: `animate-marquee` (22s) / `animate-marquee-reverse` (28s).
- `prefers-reduced-motion: reduce` disables the marquee and switches the landing
  to the static layout.

### Signature utilities (`src/index.css`)

- `.text-outline` / `.text-outline-volt` — transparent fill with a 2px stroke;
  the outlined "FT"/"FT UNESA" wordmarks.
- `.link-sweep` — animated underline that sweeps in on hover.
- `.texture-dots` / `.texture-dots-dark` — 22px dot-grid texture overlays.
- `.animate-marquee` / `.animate-marquee-reverse`.

### Component patterns

- Primary CTA: `bg-volt text-volt-foreground`, uppercase, bold, wide tracking,
  square, `hover:-translate-y-0.5`.
- Secondary/outline: `border border-volt text-volt` (or `border-border`),
  inverts to volt fill on hover.
- Product panel: sharp image frame, `01 / 04 — <category>` index label, name in
  display face, price in volt; out-of-stock gets a `destructive` "Habis" chip.
- Header: sticky, blurred, `FT UNESA` display wordmark + `STORE` volt eyebrow;
  cart count in a volt square.
- Footer: volt "drop list" newsletter block, four info columns (address, hours,
  email, Instagram), giant outlined "FT UNESA" wordmark, "Ke atas" button.

## Terminology & real copy

- Headline: **"Pakai Identitas Kampusmu."**
- Manifesto: "Merch resmi Fakultas Teknik UNESA. Bukan kaos pasaran dengan logo
  tempelan. Diproduksi terbatas, dijual terjangkau, dipakai dengan bangga."
- Hero sub: "Kaos, hoodie, dan aksesoris resmi FT UNESA. Dipesan online, diambil
  di counter atau diantar."
- Closing: "Stok terbatas. Siapa cepat, dia dapat." / "Jangan kehabisan."
- Catalog note: "Harga sudah termasuk semua biaya. Stok berkurang saat
  pembayaran dikonfirmasi."

Vocabulary to keep consistent: Katalog, Keranjang, Pesanan saya, Masuk, Daftar
akun, Lihat katalog, Tambah ke keranjang, Ukuran, Stok tersedia / Stok habis /
Habis, Barang Terbaru, Semua Barang, Pengelola / Dasbor Toko, Pesanan / Produk /
Pengguna / Pengaturan. Currency is IDR (`formatIDR`), dates are `id-ID`.

## Design dials (observed, not proposed)

- **Landing** — ENERGY 3 / RHYTHM 2 / MOTION 3. Bold, film-like, one focal
  point per act.
- **Catalog / product / cart / checkout / admin** — ENERGY 1 / RHYTHM 1 /
  MOTION 1. Calm, legible, `whileInView` reveals only, sharp list layouts.
