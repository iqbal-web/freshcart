# CLAUDE.md — FreshCart

Instructions for Claude Code working in this repository. Read this first, then the doc that matches the task.

## What we are building

FreshCart is a grocery delivery app for **iOS and Android** (one Expo / React Native + TypeScript codebase) plus a **Next.js admin dashboard**, backed by **Supabase**. It is a portfolio project: code quality, tests and docs matter as much as features.

## Where to look

| Task | Read |
| --- | --- |
| What a feature must do | `docs/01-prd.md` |
| Where code goes, how parts talk | `docs/02-architecture.md` |
| Tables, RLS, SQL functions | `docs/03-data-schema.md` |
| Queries, RPCs, Edge Functions, zod schemas | `docs/04-api-contracts.md` |
| Colours, type, spacing, components, iOS vs Android | `docs/05-design-guidelines.md` |
| How to write code here | `docs/06-coding-standards.md` |
| What to test and how | `docs/07-testing-strategy.md` |
| What to build this week | `docs/08-delivery-plan.md` |
| CI, builds, environments, secrets | `docs/09-ci-cd-and-environments.md` |
| Accessibility and performance gates | `docs/10-quality-checklists.md` |
| First-time setup commands | `docs/11-setup-guide.md` |
| Why a choice was made | `docs/12-decisions.md` |
| How the UI should feel | open `prototype/freshcart-prototype.html` in a browser |

## Non-negotiable rules

1. **TypeScript strict.** No `any`, no `@ts-ignore` without a linked issue comment.
2. **Server state in TanStack Query, client state in Zustand.** Never copy server data into Zustand.
3. **Money is integer cents** (`price_cents: number`). Format only at the edge with `formatMoney()`.
4. **Every interactive element has an accessible label** and a 44×44 pt minimum target.
5. **Design tokens only.** No raw hex colours or magic spacing numbers in components; use `@freshcart/ui` tokens / NativeWind classes from the shared preset.
6. **Validate at boundaries with zod** (`packages/types`). Types are inferred from schemas, not hand-written twice.
7. **No secrets in the app.** Stripe secret keys and service-role keys live only in Edge Functions.
8. **Every feature ships with tests** per `docs/07-testing-strategy.md`, and a Storybook story for any new `ui` component.
9. **Small PRs** (< 400 lines changed where possible), Conventional Commits, one feature per branch.

## Commands

```bash
pnpm install              # install all workspaces
pnpm dev:mobile           # Expo dev server (apps/mobile)
pnpm dev:admin            # Next.js dev server (apps/admin)
pnpm storybook            # component library
pnpm lint && pnpm typecheck && pnpm test   # must pass before any commit
pnpm e2e:admin            # Playwright
pnpm e2e:mobile           # Maestro (emulator running)
supabase start            # local Postgres, Auth, Storage
supabase db reset         # re-run migrations + seed
pnpm gen:types            # regenerate DB types into packages/types
```

## Workflow for Claude Code

- Before coding a feature, find its ticket in `docs/08-delivery-plan.md` and its acceptance criteria in `docs/01-prd.md`.
- Propose the file list first for anything larger than one file.
- After changing SQL, run `supabase db reset` and `pnpm gen:types`.
- After finishing, run the full check command above and tick the ticket in `docs/08-delivery-plan.md`.
- When a decision deviates from these docs, add an entry to `docs/12-decisions.md`.
