# FreshCart mobile

Expo (SDK 58) + React Native app for iOS and Android. Routes use Expo Router in `app/`; screens are built from `features/`.

## Run

```bash
pnpm dev:mobile        # from the repo root; press a for Android, i for iOS
```

Expo Go works today. Once native modules arrive (Stripe, MMKV), use a development build.

## What is wired up

| Piece | Where |
| --- | --- |
| Expo Router, typed routes, `freshcart://` scheme | `app/`, `app.config.ts` |
| NativeWind with the shared token preset | `tailwind.config.js`, `global.css`, `babel.config.js`, `metro.config.js` |
| Light/dark theme following the system | `lib/theme.ts` (`--fc-*` variables via `vars()`, navigation theme) |
| Figtree 400/600/700/800 as one family | `lib/fonts.ts` |

## Rules

- Keep `app/` to route files only: Expo Router turns every `.ts(x)` there into a route, so tests and components live in `features/`.
- Native colours in `app.config.ts` mirror the tokens; `app.config.test.ts` fails if they drift.
