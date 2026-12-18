# FreshCart admin

Next.js 16 (App Router) dashboard for orders, inventory and products. Uses the same design tokens as the mobile app through the shared Tailwind preset.

## Run

```bash
pnpm dev:admin         # from the repo root, http://localhost:3000
pnpm --filter admin build
```

## What is wired up

| Piece | Where |
| --- | --- |
| Tailwind 3.4 with `@freshcart/ui/tailwind-preset` | `tailwind.config.ts`, `postcss.config.js`, `app/globals.css` |
| Light/dark via the system setting (`--fc-*` variables) | from the preset |
| Figtree via `next/font` (`--font-figtree`) | `app/layout.tsx`, `tailwind.config.ts` |
| ESLint: Next core-web-vitals + full `jsx-a11y` strict + shared base | `eslint.config.js` |
| Jest (`next/jest`, jsdom) + Testing Library | `jest.config.js`, `jest.setup.ts` |
| Sign in by emailed code, admin-only access (FC-34) | `proxy.ts`, `lib/supabase/`, `features/auth/` |

Routes in `app/` stay thin and render components from `features/`. The sidebar layout arrives in FC-34.
