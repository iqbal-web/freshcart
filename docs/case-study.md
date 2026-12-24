# FreshCart: building a grocery app as if it were going to production

FreshCart is a grocery delivery app for iOS and Android, plus a web dashboard for the store, in one TypeScript monorepo on Supabase. Shoppers fill a basket, book a two-hour delivery slot and follow their order live. The store manager sees every order on one board and moves it along.

It is a portfolio project, so I set myself one rule: build it the way I would build it for a real shop. Every feature ships with tests, every decision that bends the plan gets written down, and nothing is "done" until it has been checked.

**Stack:** Expo and React Native, Next.js, Supabase (Postgres, Auth, Realtime, Storage, Edge Functions), TanStack Query, Zustand, zod, Stripe in test mode, Sentry, pnpm and Turborepo.

## The problem

Three things go wrong in grocery delivery, and I designed against each:

1. **Late surprises.** The shopper finds out at the last step that milk is out of stock or that the 6 pm slot is full.
2. **Weekly re-finding.** Most of a basket is the same every week, but apps make you search for it again.
3. **Store chaos.** Staff juggle orders across chat apps and spreadsheets, and the shopper never knows where their order is.

The goals that came out of this: a returning shopper places an order in under two minutes; stock and slots are known before payment; and a status change reaches the shopper's phone within two seconds.

## Decisions that shaped it

### 1. The database guards the money

Placing an order touches stock, slot capacity, coupon usage and the order itself. If any of that runs in the app, two shoppers can buy the last item, or a retry can place an order twice.

So `place_order` is one Postgres function in one transaction. It locks the shopper's cart, then the stock rows in a fixed order (to avoid deadlocks), then the slot and coupon, and writes the order. Each checkout attempt carries a request id, so a retry after a timeout gets back the order that was already placed instead of a second one. Errors are codes such as `out_of_stock` with the product names as JSON, and the app sends the shopper back to whatever can fix it: the cart, the slot picker or the address step.

**Trade-off:** business rules live partly in SQL. I paid for that with pgTAP tests (268 assertions across 20 files) that run in CI against a fresh database.

### 2. Card payments: the webhook decides, not the app

The app opens Stripe's payment sheet, but an order becomes paid only when Stripe's signed webhook says so. Stripe can deliver an event twice, out of order or hours late, so recording a payment is safe to repeat, and a failure never undoes a success. A card order that is never paid is cancelled after 30 minutes and its stock and slot are released. A payment that arrives after that is refunded automatically.

**Trade-off:** more moving parts than "mark it paid when the sheet closes", but no order can be paid twice or held for ever.

### 3. Server state and client state never mix

TanStack Query owns everything that comes from the server. Zustand owns only what lives on the phone: a guest's cart, the checkout draft, the language. Server data is never copied into a store.

This made the hard features straightforward. Cart changes are optimistic and run one at a time so fast taps reach the server in order; if the server stores less than asked (someone bought the last ones), the stepper rolls back and says why. Offline, cart changes queue up, survive an app restart and replay on reconnect, with a banner that counts them.

### 4. Real-time where it matters, polling where it doesn't

The orders board uses Supabase Realtime: when a manager drags a card from Paid to Picking, the shopper's tracking screen updates and a push notification goes out. Each move is one database function that changes the status and writes the event together, and it names the status it starts from, so two managers moving the same card can't skip a step.

Delivery slots, though, poll every 30 seconds. Capacity changes a few times an hour, and `place_order` checks the slot again under a lock, so a stale "1 spot left" costs at most a retry. Realtime there would have been complexity for nothing.

### 5. Accessibility is part of "done"

Every control has a label and a 44 × 44 point target. Text meets contrast in light and dark mode; I fixed the original colour tokens after measuring them. The admin board can be driven without a mouse: every drag has a "Move to …" button, focus follows the moved card, and a screen reader hears the move. The sales charts come with a table, and their two series differ in shape, not only in colour, because the palette check showed they were too close for colour-blind readers.

All animation (the stepper growing out of the + button, the order timeline filling in, the cart badge bump) stops under the system's reduce-motion setting, from the first frame.

### 6. Write the decision down

The repository has 57 short decision records. Each says what the plan was, what I found, what I chose and what it costs. Some are big (hosted Supabase instead of local Docker, because virtualisation was off on my machine); some are small (why the admin's stock edit keeps the typed value until the save settles). They turned out to be the most useful thing in the repo when I came back to code a week later.

## What went wrong, and what I changed

- **The animation library I planned couldn't be tested.** Reanimated's native setup crashed under Jest even with its official mock. I moved to React Native's built-in `Animated` with the native driver. It covers every animation the design asks for, and the animations are tested.
- **One icon import cost 2.3 MB.** The first production bundle was 12 MB. Breaking it down from the source map showed the icon library at 2.3 MB: importing one icon pulled in all of them. Importing each icon from its own file, plus a lint rule, cut the bundle to 9.4 MB. A CI check now fails if it grows past 10 MB.
- **Coverage looked better than it was.** The apps only counted files that some test loaded. Counting every file dropped the dashboard to 79% of lines, which is the honest number.
- **Tests failed only under load.** When every package ran at once with coverage, as in CI, a few tests timed out or checked a result before it landed. I fixed the race and gave heavy screens more time rather than retrying flaky tests.
- **A security hole in my own schema.** Reviewing the planned SQL showed any shopper could promote themselves to admin through the "update own profile" policy. A trigger now refuses role changes, and a test checks it.

## By the numbers

| | |
| --- | --- |
| Unit and component tests | 858 (Jest and Testing Library) |
| Database tests | 268 pgTAP assertions in 20 files |
| End-to-end flows | 2 Playwright (dashboard, with axe accessibility checks), 3 Maestro (app) |
| Line coverage | types 100%, api 97%, ui 96%, app 89%, dashboard 79% |
| Android JS bundle | 9.4 MB, down from 12 MB (goal: 3.5 MB) |
| Decision records | 57 |
| Languages | English and Bangla, 362 strings each |

Not measured yet: cold start time and scroll frame rate need a real device; the end-to-end flows are written but have not had their first green run in CI; and the 3.5 MB bundle goal is not met. Most of what is left is Sentry, which only tree shaking can trim, and that is still experimental in Expo.

## What's next

Store builds through EAS (an Android APK and TestFlight), screen-reader and large-text passes on real devices, the performance traces, and the next cut to the bundle.

The code, the decision records and the full docs are on GitHub: [link to the repository].
