# 10 · Quality checklists

Use these before merging a PR and at the end of each phase.

## Pull request checklist

- [ ] Ticket id in title; Conventional Commit messages
- [ ] Screenshots: iOS + Android, light + dark
- [ ] `pnpm lint && pnpm typecheck && pnpm test` pass locally
- [ ] New logic has unit tests; new `ui` component has a story and test
- [ ] All strings translated (en, bn); no hard-coded text
- [ ] No raw colours or spacing numbers outside tokens
- [ ] Accessibility checklist below passes for touched screens
- [ ] Loading, empty, error and offline states handled
- [ ] No secrets, no `console.log`
- [ ] Docs or ADR updated if behaviour or a decision changed

## Accessibility (WCAG 2.2 AA)

- [ ] Every control has role, label and state
- [ ] Touch targets ≥ 44×44 pt
- [ ] Text contrast ≥ 4.5:1 (body), ≥ 3:1 (large text, icons, borders of inputs)
- [ ] Information never by colour alone
- [ ] Dynamic Type / font scale 200%: no clipped text or overlapping UI
- [ ] VoiceOver (iOS) and TalkBack (Android) can complete: search → add → checkout → track
- [ ] Focus order logical; sheets trap focus and return it on close
- [ ] Toasts, quantity changes and status changes are announced
- [ ] Reduce motion disables non-essential animation
- [ ] Admin: keyboard-only use works, visible focus, axe zero violations

## Performance budgets

| Metric | Budget | How measured |
| --- | --- | --- |
| Android cold start (mid-range device) | < 2.5 s | Sentry app start / Flashlight |
| Scroll 1,000-item list | ≥ 58 fps average | Flashlight |
| JS bundle (Android, production) | < 3.5 MB (goal; today 9.4 MB, CI ceiling 10 MB, ADR-057) | `expo export` Hermes bytecode, `bundle.yml` (`pnpm bundle:check`) |
| Product image | ≤ 60 KB, WebP, sized per device | Storage transform |
| Time to first product (warm cache) | < 300 ms | Sentry span |
| Admin LCP | < 2.0 s | Lighthouse CI |
| Admin Lighthouse perf / a11y | ≥ 95 / ≥ 95 | Lighthouse CI |

Performance habits:

- [ ] FlashList with `estimatedItemSize`, memoised rows, stable keys
- [ ] No inline functions or objects passed to list items without memoisation
- [ ] Images via `expo-image` with caching and placeholders
- [ ] Heavy screens lazy-loaded; avoid large dependencies (check bundle diff)
- [ ] Queries select only needed columns

## Security

- [ ] RLS enabled and tested for every new table
- [ ] Edge Function input validated with zod
- [ ] No service-role or Stripe secret in client code
- [ ] Tokens in SecureStore; nothing sensitive in MMKV or logs
- [ ] Webhooks verify signatures and are idempotent
- [ ] Dependencies scanned (`pnpm audit`, Dependabot)

## Release checklist (end of phase 5)

- [ ] All gates in `08-delivery-plan.md` met
- [ ] Crash-free sessions ≥ 99.5% in preview testing
- [ ] App icon, splash, store screenshots (iOS + Android, light + dark)
- [ ] Privacy note in README (test data only, no real payments)
- [ ] Demo accounts documented
- [ ] Tag `v1.0.0`, release notes, APK attached
