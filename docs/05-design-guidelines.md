# 05 · Design guidelines

FreshCart looks fresh, calm and fast: white or near-black surfaces, one confident green, and a tomato-red accent only for deals and alerts. The prototype (`prototype/freshcart-prototype.html`) is the visual reference. These tokens are the source of truth.

## 1. Tokens

Tokens live in `packages/ui/src/tokens.ts` and feed the shared Tailwind preset (`@freshcart/ui/tailwind-preset`, see ADR-011) used by NativeWind and the admin.

### Colour

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `bg` | `#F3F6F1` | `#0B120D` | App background (admin), page behind cards |
| `surface` | `#FFFFFF` | `#131C16` | Screens, cards, sheets |
| `surface-soft` | `#EEF3EC` | `#1B261E` | Image wells, chips, inputs |
| `line` | `#DFE6DC` | `#26332A` | Borders, dividers |
| `ink` | `#122017` | `#E9F1EA` | Primary text |
| `ink-muted` | `#5B6B60` | `#9FB2A4` | Secondary text, captions |
| `brand` | `#0F7A3D` | `#3FC274` | Primary buttons, active tab, links, prices in focus |
| `brand-deep` | `#0B5A2D` | `#0B5A2D` | Headers, splash |
| `on-brand` | `#FFFFFF` | `#08140C` | Text/icons on `brand` |
| `accent` | `#FF5A36` | `#FF5A36` | Deal badges, cart badge, favourite heart, destructive |
| `on-accent` | `#122017` | `#122017` | Text on `accent` fills (cart count, deal badge); see ADR-012 |
| `warning` | `#9B6116` | `#D8891F` | Low stock text (darkened for AA, see ADR-012) |
| `danger` | `#B42318` | `#FF8A73` | Form error text and invalid-field borders (`accent` is too light for text; ADR-024) |
| `offline` | `#3B2A12` / text `#FFD79A` | same | Offline banner |

Rules:

- `brand` is the only colour on primary actions. One primary button per screen.
- `accent` is for attention, never for large fills.
- All text/background pairs meet WCAG AA (4.5:1 body, 3:1 large text and icons). Check new pairs with the contrast script `pnpm a11y:contrast`.
- Dark mode follows the system setting. No in-app theme switch in MVP.

### Typography

Font: **Figtree** (Google Fonts, loaded with `expo-font`), fallback system sans.

| Token | Size / line height | Weight | Use |
| --- | --- | --- | --- |
| `display` | 30 / 34 | 800 | iOS large titles |
| `title` | 22 / 28 | 700 (600 on Android) | Android top app bar, screen titles |
| `headline` | 19 / 24 | 800 | Section headings ("Deals this week") |
| `body` | 16 / 24 | 400 | Body text, inputs (never below 16 on inputs) |
| `label` | 15 / 20 | 600 | Product names, list rows |
| `caption` | 13 / 18 | 400 | Units, meta, helper text |
| `micro` | 11 / 14 | 600–700 | Tab labels, badges only |

All text scales with Dynamic Type / font scale up to 200%. Layouts must wrap, never truncate prices. Button and step labels wrap and the control grows (heights are minimums). The one exception is tab labels: five share the bar's width, so they grow to 130% at most, as on the platforms' own tab bars, and each tab's accessible name is its full label (ADR-058).

### Spacing, radius, elevation

- Spacing scale (pt): 4, 8, 12, 16, 20, 24, 32, 40. Screen gutter 16.
- Radius: `sm` 8 (thumbnails), `md` 12 (buttons small, inputs), `lg` 16 (primary buttons, options), `xl` 18–22 (cards, hero blocks), `full` (chips, avatars).
- Elevation: cards use a 1 px `line` border, not shadows. Shadows only on floating elements (toast, push banner, FAB) and only in light mode.

### Icons

Lucide (`lucide-react-native` / `lucide-react`), 24 pt in tabs, 20 pt inline, stroke 2. Never emoji as icons. Product imagery comes from Storage; placeholders use the soft surface with a simple illustration.

## 2. Components (`@freshcart/ui`)

| Component | Variants / props | Notes |
| --- | --- | --- |
| `Button` | `primary`, `secondary`, `ghost`, `destructive`; `size` md 44 / lg 54; `loading` | Full-width in sticky footers; spinner replaces icon, label stays |
| `IconButton` | `size` 36/40/44 | Requires `accessibilityLabel` (TS-enforced) |
| `Chip` | `selected` | Category filters; `accessibilityState.selected` |
| `QuantityStepper` | `value`, `max`, `onChange`, `compact` | Minus at 1 → remove (with Undo); announces new value |
| `ProductCard` | `product`, `layout` grid/rail | Heart top-right, badge top-left (deal or low stock), add → stepper, which grows out of the + button (`ExpandIn`) |
| `PriceTag` | `cents`, `compareAtCents` | Strikethrough compare price, never colour alone |
| `Badge` | `deal`, `lowStock`, `count` | Cart count on tab |
| `ListRow` | `icon`, `title`, `meta`, `chevron`, `right` | Account menus, settings |
| `TextField` | `label`, `error`, `hint`, `disabled`, `ref` | 16 pt text, 44 pt min height; error turns the border `danger` and is read with the field |
| `SearchField` | `value`, `onChangeText`, `label`, `clearLabel`, `icons` | search role; leading icon, clear button once there is text; 16 pt text, 44 pt min height |
| `Checkbox` | `label`, `checked`, `icon`, `error` | Whole row is the 44 pt target; `accessibilityRole="checkbox"` |
| `OtpInput` | `value`, `onChange`, `onComplete`, `error` | 6 boxes over one hidden field: auto-advance, backspace, paste, one-time-code autofill |
| `TabBar` | `items`, `activeKey`, `badge` | iOS icon + label, active in `brand`; Android adds a pill behind the active icon; count read with the tab name; badge bounces when the count goes up (static under reduce motion) |
| `Switch` | | Native switch per platform |
| `OptionCard` | radio/checkbox | Address, slot, payment selection; `disabled` with reason text |
| `StepIndicator` | `steps`, `current` | Checkout; `accessibilityRole="progressbar"` |
| `Timeline` | `steps`, `current`, `finished`, `label`, `stateLabels`, `icon` | Order tracking: done steps filled with a check, the current one pulsing; a step finished while the screen is open fills its line and pops its check in, one step after another (static under reduce motion); a list read one step at a time with its state |
| `ProgressBar` | `value` | Free delivery progress |
| `Toast` | `message`, `action` | Bottom, above tab bar, 2.6 s (4 s with action) |
| `Banner` | `offline`, `syncing`, `info` | Under the app bar, pushes content down |
| `Skeleton` | `shape` | Shimmer; static under reduce motion |
| `EmptyState` | `title`, `body`, `action` | Every list has one |
| `Sheet` | | Bottom sheet (gorhom) for filters and quick add |

Each component has a Storybook story showing every variant in light and dark, and a test.

## 3. Screen patterns

- **Tab roots** (Home, Search, Cart, Orders, Account): no back button. iOS uses a large left-aligned title; Android a 22 pt top app bar.
- **Pushed screens** (Product, Order details, Tracking, Wishlist, Checkout, and Orders when opened from Account): back button; iOS centred 17 pt title with "‹ Back", Android left-aligned title with ← arrow.
- **Sticky footer CTA** for Cart, Checkout and Wishlist. It must never cover content when scrolled to the end; add bottom padding equal to its height.
- **Lists**: FlashList, 2-column grid for products, rails with snap scrolling for deals and "Buy again".
- **Loading**: skeleton on first load only; cached data afterwards with a quiet refetch.
- **Errors**: inline message with retry for lists; toast for mutations; never a blank screen.

## 4. iOS vs Android

| Element | iOS | Android |
| --- | --- | --- |
| Title | Large title (30/800) collapsing on scroll | Top app bar 22/600, left aligned |
| Back | Chevron + "Back", swipe from edge | Arrow icon, system back gesture/button |
| Tab bar | Icons + labels, active in brand colour | Material 3 nav bar with pill indicator behind active icon |
| Sheets | Native modal sheet detents | Bottom sheet with drag handle |
| Switch | iOS switch | Material switch |
| Haptics | Light impact on add to cart, success on order placed | Same via expo-haptics, respects system setting |
| Ripple | Opacity feedback | Ripple (`android_ripple`) |
| Safe areas | Notch / Dynamic Island, home indicator | Status bar, gesture bar |

Use `Platform.select` only inside `@freshcart/ui` components, never in feature screens.

## 5. Motion

- Durations: 150 ms (press), 250 ms (toast, banner), 350 ms (sheet, screen).
- Easing: standard ease-out for enter, ease-in for exit.
- Signature moments: cart badge bump on add, stepper expand from + button, timeline step fill, push banner drop-in.
- `useReducedMotion()` from `@freshcart/ui` (built on `AccessibilityInfo`, ADR-016 and ADR-053) disables all non-essential animation: under reduce motion every signature moment shows its end state at once.

## 6. Content and tone

- Plain, short, friendly: "Only 3 left", "Add $4.20 for free delivery", "Checkout needs a connection".
- Sentence case everywhere; no ALL CAPS labels.
- Prices always with currency symbol from locale; units after name ("Bananas · 1 kg").
- Bangla strings reviewed for length; buttons must fit 30% longer text.

## 7. Accessibility

- Every touchable: `accessibilityRole`, `accessibilityLabel`, and state (`selected`, `disabled`, `checked`).
- Quantity changes and toasts announce via `AccessibilityInfo.announceForAccessibility`.
- Focus order follows visual order; sheets trap focus; closing returns focus to the trigger.
- Never convey state by colour only (deal badge has text, stock has text).
- Test with VoiceOver and TalkBack each sprint (see `10-quality-checklists.md`).

## 8. Admin dashboard

Same tokens. Layout: 240 px sidebar, 1240 px max content. Tables with sticky header, sortable columns, inline edit. Kanban columns per status with counts. Charts with Recharts using `brand` for the main series and `ink-muted` for comparison. Keyboard support for every action; axe has zero violations.
