/**
 * Generates supabase/seed.sql (docs/03-data-schema.md, "Seed"). Deterministic: the same script
 * always writes the same file, so the seed diff is reviewable. Run with `pnpm gen:seed`.
 *
 * Seed users have no password. Nobody can sign in as them; they exist to own sample data.
 * To get an admin on a hosted project, promote your own account (see supabase/README.md).
 */
import { writeFileSync } from 'node:fs';

// --- Deterministic random numbers (mulberry32) ---------------------------------------------
let state = 20261216;
function rand(): number {
  state = (state + 0x6d2b79f5) | 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const randInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

/** Shelf price ending in 9: 1.99, 4.49 ... */
const shelfPrice = (cents: number) => Math.max(49, Math.round(cents / 10) * 10 - 1);
const sql = (s: string) => `'${s.replaceAll("'", "''")}'`;
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replaceAll('&', 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// --- Catalog ---------------------------------------------------------------------------------
type Base = [name: string, unit: string, priceCents: number];
type Variant = { prefix?: string; suffix?: string; unitPrefix?: string; factor: number };
type Category = {
  name: string;
  icon: string;
  blurb: string;
  bases: Base[];
  variants: Variant[];
};

const PLAIN: Variant = { factor: 1 };
const ORGANIC: Variant = { prefix: 'Organic ', factor: 1.4 };
const VALUE_PACK: Variant = { suffix: ', value pack', unitPrefix: '2 × ', factor: 1.8 };

const CATEGORIES: Category[] = [
  {
    name: 'Fruit & veg',
    icon: 'apple',
    blurb: 'Picked ripe and delivered fresh.',
    variants: [PLAIN, ORGANIC],
    bases: [
      ['Bananas', '1 kg', 199],
      ['Gala apples', '1 kg', 329],
      ['Pink Lady apples', '6 pack', 399],
      ['Conference pears', '4 pack', 249],
      ['Navel oranges', '1 kg', 299],
      ['Easy-peel clementines', '600 g', 249],
      ['Lemons', '4 pack', 179],
      ['Limes', '4 pack', 179],
      ['Seedless red grapes', '500 g', 349],
      ['Strawberries', '400 g', 399],
      ['Blueberries', '150 g', 299],
      ['Raspberries', '150 g', 329],
      ['Hass avocados', '2 pack', 279],
      ['Mango', 'each', 149],
      ['Pineapple', 'each', 229],
      ['Watermelon', 'each', 499],
      ['Vine tomatoes', '500 g', 249],
      ['Cherry tomatoes', '250 g', 199],
      ['Cucumber', 'each', 89],
      ['Iceberg lettuce', 'each', 99],
      ['Baby spinach', '200 g', 199],
      ['Broccoli', '350 g', 129],
      ['Cauliflower', 'each', 179],
      ['Carrots', '1 kg', 99],
      ['White potatoes', '2.5 kg', 299],
      ['Sweet potatoes', '1 kg', 229],
      ['Brown onions', '1 kg', 129],
      ['Red peppers', '3 pack', 229],
      ['Courgettes', '500 g', 179],
      ['Garlic', '4 bulbs', 129],
    ],
  },
  {
    name: 'Dairy & eggs',
    icon: 'milk',
    blurb: 'From farms we know by name.',
    variants: [PLAIN, ORGANIC],
    bases: [
      ['Whole milk', '1 L', 129],
      ['Semi-skimmed milk', '1 L', 125],
      ['Skimmed milk', '1 L', 119],
      ['Oat drink', '1 L', 199],
      ['Free-range eggs', '12 pack', 389],
      ['Large eggs', '6 pack', 229],
      ['Salted butter', '250 g', 289],
      ['Unsalted butter', '250 g', 289],
      ['Mature cheddar', '400 g', 449],
      ['Mozzarella', '125 g', 129],
      ['Greek yoghurt', '500 g', 279],
      ['Natural yoghurt', '500 g', 159],
      ['Double cream', '300 ml', 179],
      ['Sour cream', '300 ml', 149],
      ['Cottage cheese', '300 g', 199],
      ['Feta', '200 g', 249],
      ['Parmesan', '150 g', 399],
      ['Cream cheese', '180 g', 179],
      ['Brie', '200 g', 299],
      ['Halloumi', '225 g', 319],
    ],
  },
  {
    name: 'Bakery',
    icon: 'croissant',
    blurb: 'Baked this morning.',
    variants: [PLAIN, VALUE_PACK],
    bases: [
      ['Sourdough loaf', '800 g', 449],
      ['White sandwich loaf', '800 g', 159],
      ['Wholemeal loaf', '800 g', 169],
      ['Seeded batch loaf', '800 g', 249],
      ['Baguette', 'each', 119],
      ['Ciabatta', '2 pack', 189],
      ['Croissants', '4 pack', 249],
      ['Pain au chocolat', '4 pack', 279],
      ['Cinnamon swirls', '4 pack', 299],
      ['Bagels', '5 pack', 199],
      ['English muffins', '6 pack', 149],
      ['Wraps', '8 pack', 169],
      ['Pitta breads', '6 pack', 99],
      ['Brioche buns', '6 pack', 229],
      ['Blueberry muffins', '4 pack', 299],
    ],
  },
  {
    name: 'Meat & fish',
    icon: 'fish',
    blurb: 'Responsibly sourced, butchered and filleted daily.',
    variants: [PLAIN, VALUE_PACK],
    bases: [
      ['Chicken breast fillets', '500 g', 599],
      ['Chicken thighs', '1 kg', 549],
      ['Whole chicken', '1.5 kg', 649],
      ['Beef mince 5% fat', '500 g', 549],
      ['Sirloin steak', '2 × 225 g', 999],
      ['Diced beef', '400 g', 649],
      ['Pork sausages', '6 pack', 349],
      ['Smoked bacon', '300 g', 329],
      ['Pork loin steaks', '4 pack', 449],
      ['Lamb mince', '500 g', 599],
      ['Salmon fillets', '2 pack', 649],
      ['Cod fillets', '2 pack', 599],
      ['King prawns', '200 g', 449],
      ['Smoked salmon', '100 g', 399],
      ['Tuna steaks', '2 pack', 699],
      ['Sea bass fillets', '2 pack', 649],
      ['Turkey breast mince', '500 g', 499],
      ['Cooked ham', '125 g', 229],
      ['Chorizo', '200 g', 299],
      ['Mackerel fillets', '2 pack', 349],
    ],
  },
  {
    name: 'Pantry',
    icon: 'wheat',
    blurb: 'Cupboard staples for every recipe.',
    variants: [PLAIN, VALUE_PACK],
    bases: [
      ['Basmati rice', '1 kg', 299],
      ['Jasmine rice', '1 kg', 279],
      ['Spaghetti', '500 g', 99],
      ['Penne', '500 g', 99],
      ['Fusilli', '500 g', 99],
      ['Egg noodles', '300 g', 149],
      ['Plain flour', '1.5 kg', 129],
      ['Self-raising flour', '1.5 kg', 139],
      ['Caster sugar', '1 kg', 149],
      ['Rolled oats', '1 kg', 189],
      ['Granola', '500 g', 329],
      ['Cornflakes', '500 g', 229],
      ['Chopped tomatoes', '400 g', 69],
      ['Passata', '500 g', 99],
      ['Chickpeas', '400 g', 79],
      ['Red kidney beans', '400 g', 79],
      ['Baked beans', '415 g', 99],
      ['Tuna chunks', '145 g', 149],
      ['Extra virgin olive oil', '500 ml', 599],
      ['Sunflower oil', '1 L', 249],
      ['Balsamic vinegar', '250 ml', 229],
      ['Soy sauce', '150 ml', 179],
      ['Tomato ketchup', '460 g', 229],
      ['Mayonnaise', '400 g', 249],
      ['Peanut butter', '340 g', 249],
      ['Strawberry jam', '340 g', 199],
      ['Clear honey', '340 g', 349],
      ['Ground coffee', '227 g', 449],
      ['English breakfast tea', '80 bags', 349],
      ['Dark chocolate', '100 g', 199],
    ],
  },
  {
    name: 'Drinks',
    icon: 'cup-soda',
    blurb: 'Still, sparkling and everything between.',
    variants: [PLAIN, VALUE_PACK],
    bases: [
      ['Still spring water', '6 × 500 ml', 249],
      ['Sparkling water', '1.5 L', 79],
      ['Orange juice', '1 L', 229],
      ['Apple juice', '1 L', 199],
      ['Cloudy lemonade', '1.5 L', 179],
      ['Cola', '1.5 L', 199],
      ['Zero sugar cola', '1.5 L', 199],
      ['Ginger beer', '4 × 330 ml', 299],
      ['Tonic water', '4 × 150 ml', 229],
      ['Iced tea peach', '1.5 L', 199],
      ['Cold brew coffee', '250 ml', 229],
      ['Coconut water', '1 L', 299],
      ['Elderflower cordial', '500 ml', 299],
      ['Blackcurrant squash', '1 L', 199],
      ['Sports drink', '500 ml', 149],
      ['Kombucha', '330 ml', 249],
      ['Smoothie berry', '750 ml', 349],
      ['Almond drink', '1 L', 199],
      ['Hot chocolate', '300 g', 299],
      ['Energy drink', '4 × 250 ml', 449],
      ['Tomato juice', '1 L', 199],
      ['Pineapple juice', '1 L', 199],
    ],
  },
  {
    name: 'Household',
    icon: 'spray-can',
    blurb: 'Everything for a clean, stocked home.',
    variants: [PLAIN],
    bases: [
      ['Toilet roll', '9 pack', 499],
      ['Kitchen roll', '4 pack', 399],
      ['Washing-up liquid', '450 ml', 149],
      ['Dishwasher tablets', '30 pack', 699],
      ['Laundry liquid', '1.3 L', 599],
      ['Fabric conditioner', '1.2 L', 299],
      ['Multi-surface cleaner', '750 ml', 199],
      ['Bathroom cleaner', '750 ml', 229],
      ['Glass cleaner', '500 ml', 199],
      ['Bin bags', '20 pack', 299],
      ['Food bags', '50 pack', 149],
      ['Cling film', '30 m', 179],
      ['Aluminium foil', '10 m', 199],
      ['Baking paper', '10 m', 179],
      ['Sponge scourers', '6 pack', 129],
      ['Hand soap', '250 ml', 149],
      ['Hand soap refill', '500 ml', 229],
      ['Tissues', '3 pack', 249],
      ['AA batteries', '8 pack', 599],
      ['LED light bulb', 'each', 349],
      ['Matches', '10 boxes', 129],
      ['Candles unscented', '4 pack', 399],
      ['Rubber gloves', 'pair', 149],
      ['Microfibre cloths', '5 pack', 299],
      ['Air freshener', '300 ml', 249],
    ],
  },
];

type Product = {
  category: string;
  name: string;
  slug: string;
  description: string;
  unit: string;
  priceCents: number;
  compareAtCents: number | null;
  stockQty: number;
  popularity: number;
};

const products: Product[] = [];
for (const cat of CATEGORIES) {
  for (const [name, unit, price] of cat.bases) {
    for (const v of cat.variants) {
      const fullName = `${v.prefix ?? ''}${name}${v.suffix ?? ''}`;
      const priceCents = shelfPrice(price * v.factor);
      products.push({
        category: slugify(cat.name),
        name: fullName,
        slug: slugify(fullName),
        description: `${fullName}. ${cat.blurb}`,
        unit: `${v.unitPrefix ?? ''}${unit}`,
        priceCents,
        compareAtCents: null,
        stockQty: randInt(20, 200),
        popularity: randInt(0, 1000),
      });
    }
  }
}

// About 10% on sale, about 5% low stock (a third of those sold out). Disjoint picks.
const shuffled = [...products].sort(() => rand() - 0.5);
const saleCount = Math.round(products.length * 0.1);
const lowCount = Math.round(products.length * 0.05);
for (const p of shuffled.slice(0, saleCount)) {
  p.compareAtCents = shelfPrice(p.priceCents * 1.25) + 10;
}
for (const [n, p] of shuffled.slice(saleCount, saleCount + lowCount).entries()) {
  p.stockQty = n % 3 === 0 ? 0 : randInt(1, 6);
}

// --- Users and order history ---------------------------------------------------------------
const USERS = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    email: 'admin@freshcart.test',
    name: 'Ada Admin',
    role: 'admin',
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    email: 'sam@freshcart.test',
    name: 'Sam Shopper',
    role: 'shopper',
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    email: 'riya@freshcart.test',
    name: 'Riya Shopper',
    role: 'shopper',
  },
] as const;

type SeedOrder = {
  user: (typeof USERS)[number];
  daysAgo: number;
  status: 'delivered' | 'out_for_delivery' | 'cancelled';
  pay: 'card' | 'cash';
  coupon: string | null;
  lines: { slug: string; qty: number }[];
};

const pick = (cat: string) => {
  const inCat = products.filter((p) => p.category === cat && p.stockQty > 10);
  const p = inCat[randInt(0, inCat.length - 1)];
  if (!p) throw new Error(`No well-stocked products in ${cat}`);
  return p;
};
function basket(): { slug: string; qty: number }[] {
  const cats = ['fruit-and-veg', 'dairy-and-eggs', 'bakery', 'pantry', 'drinks'];
  const lines = new Map<string, number>();
  for (const c of cats) lines.set(pick(c).slug, randInt(1, 3));
  return [...lines].map(([slug, qty]) => ({ slug, qty }));
}

const ORDERS: SeedOrder[] = [
  {
    user: USERS[1],
    daysAgo: 21,
    status: 'delivered',
    pay: 'card',
    coupon: 'WELCOME5',
    lines: basket(),
  },
  { user: USERS[1], daysAgo: 12, status: 'delivered', pay: 'card', coupon: null, lines: basket() },
  {
    user: USERS[1],
    daysAgo: 5,
    status: 'delivered',
    pay: 'cash',
    coupon: 'FRESH10',
    lines: basket(),
  },
  {
    user: USERS[1],
    daysAgo: 0,
    status: 'out_for_delivery',
    pay: 'card',
    coupon: null,
    lines: basket(),
  },
  {
    user: USERS[2],
    daysAgo: 16,
    status: 'delivered',
    pay: 'card',
    coupon: 'WELCOME5',
    lines: basket(),
  },
  { user: USERS[2], daysAgo: 9, status: 'delivered', pay: 'card', coupon: null, lines: basket() },
  { user: USERS[2], daysAgo: 3, status: 'cancelled', pay: 'card', coupon: null, lines: basket() },
];

const COUPONS = {
  FRESH10: { type: 'percent', value: 10, min: 2000 },
  WELCOME5: { type: 'fixed', value: 500, min: 0 },
} as const;

const bySlug = new Map(products.map((p) => [p.slug, p]));
const subtotal = (o: SeedOrder) =>
  o.lines.reduce((s, l) => s + (bySlug.get(l.slug)?.priceCents ?? 0) * l.qty, 0);

// Drop a coupon the basket does not qualify for, as place_order would refuse it.
for (const o of ORDERS) {
  if (o.coupon && subtotal(o) < COUPONS[o.coupon as keyof typeof COUPONS].min) o.coupon = null;
}

function totals(o: SeedOrder) {
  const sub = subtotal(o);
  let disc = 0;
  if (o.coupon) {
    const c = COUPONS[o.coupon as keyof typeof COUPONS];
    disc = c.type === 'percent' ? Math.floor((sub * c.value) / 100) : Math.min(c.value, sub);
  }
  const fee = sub >= 3500 ? 0 : 299;
  return { sub, disc, fee, total: sub - disc + fee };
}

const PATH: Record<SeedOrder['status'], string[]> = {
  delivered: ['paid', 'picking', 'out_for_delivery', 'delivered'],
  out_for_delivery: ['paid', 'picking', 'out_for_delivery'],
  cancelled: ['paid', 'cancelled'],
};

// --- SQL -----------------------------------------------------------------------------------
const out: string[] = [];
const emit = (s = '') => out.push(s);

emit('-- GENERATED by scripts/gen-seed.ts. Do not edit by hand; run `pnpm gen:seed`.');
emit(
  `-- ${products.length} products in ${CATEGORIES.length} categories, ${ORDERS.length} sample orders.`,
);
emit('-- Seed users have no password: nobody can sign in as them (see supabase/README.md).');
emit();
emit('begin;');
emit();
emit('-- Categories');
emit('insert into categories(name, slug, icon, sort_order) values');
emit(
  CATEGORIES.map(
    (c, i) => `  (${sql(c.name)}, ${sql(slugify(c.name))}, ${sql(c.icon)}, ${i})`,
  ).join(',\n') + ';',
);
emit();
emit('-- Products');
emit(
  'insert into products(category_id, name, slug, description, unit, price_cents, compare_at_cents, popularity)',
);
emit(
  'select c.id, v.name, v.slug, v.description, v.unit, v.price_cents, v.compare_at_cents, v.popularity',
);
emit('from (values');
emit(
  products
    .map(
      (p) =>
        `  (${sql(p.category)}, ${sql(p.name)}, ${sql(p.slug)}, ${sql(p.description)}, ${sql(p.unit)}, ` +
        `${p.priceCents}, ${p.compareAtCents ?? 'null::int'}, ${p.popularity})`,
    )
    .join(',\n'),
);
emit(') as v(category, name, slug, description, unit, price_cents, compare_at_cents, popularity)');
emit('join categories c on c.slug = v.category;');
emit();
emit('-- Inventory');
emit('insert into inventory(product_id, stock_qty)');
emit('select p.id, v.stock_qty from (values');
emit(products.map((p) => `  (${sql(p.slug)}, ${p.stockQty})`).join(',\n'));
emit(') as v(slug, stock_qty) join products p on p.slug = v.slug;');
emit();
emit('-- Delivery slots: today and the next 6 days, 6 two-hour slots a day from 08:00 (UTC)');
emit('insert into delivery_slots(starts_at, ends_at, capacity)');
emit('select d + make_interval(hours => 8 + 2 * s), d + make_interval(hours => 10 + 2 * s),');
emit('       4 + ((extract(doy from d)::int * 7 + s * 3) % 7)');
emit(
  "from generate_series(date_trunc('day', now()), date_trunc('day', now()) + interval '6 days',",
);
emit("                     interval '1 day') as d, generate_series(0, 5) as s;");
emit();
emit('-- Coupons');
emit('insert into coupons(code, type, value, min_order_cents, max_uses) values');
emit("  ('FRESH10', 'percent', 10, 2000, null),");
emit("  ('WELCOME5', 'fixed', 500, 0, 1000);");
emit();
emit('-- Users (no password). The on_auth_user_created trigger adds each profile and cart.');
emit(
  'insert into auth.users(instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,',
);
emit('  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,');
emit('  confirmation_token, recovery_token, email_change_token_new, email_change) values');
emit(
  USERS.map(
    (u) =>
      `  ('00000000-0000-0000-0000-000000000000', ${sql(u.id)}, 'authenticated', 'authenticated', ` +
      `${sql(u.email)}, '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '')`,
  ).join(',\n') + ';',
);
emit(
  'insert into auth.identities(id, user_id, provider_id, provider, identity_data, created_at, updated_at) values',
);
emit(
  USERS.map(
    (u) =>
      `  (gen_random_uuid(), ${sql(u.id)}, ${sql(u.id)}, 'email', ` +
      `jsonb_build_object('sub', ${sql(u.id)}, 'email', ${sql(u.email)}, 'email_verified', true), now(), now())`,
  ).join(',\n') + ';',
);
for (const u of USERS) {
  emit(
    `update profiles set full_name = ${sql(u.name)}, role = ${sql(u.role)} where id = ${sql(u.id)};`,
  );
}
emit();
emit('-- Addresses');
emit('insert into addresses(user_id, label, line1, city, is_default) values');
emit(
  USERS.slice(1)
    .map(
      (u, i) =>
        `  (${sql(u.id)}, 'Home', ${sql(`${12 + i * 31} Market Street`)}, 'Springfield', true)`,
    )
    .join(',\n') + ';',
);
emit();
emit(
  '-- Order history. Inserted directly (not via place_order), so stock and slots are set by hand:',
);
emit('-- the active order holds a reservation and a booked slot, like a real one.');
for (const [n, o] of ORDERS.entries()) {
  const t = totals(o);
  const num = `FC-${1000 + n}`;
  const at = `now() - interval '${o.daysAgo} days' - interval '2 hours'`;
  emit(`with s as (`);
  emit(`  insert into delivery_slots(starts_at, ends_at, capacity, booked)`);
  emit(
    `  values (${at} + interval '4 hours', ${at} + interval '6 hours', 6, ${o.status === 'cancelled' ? 0 : 1}) returning id`,
  );
  emit(`), o as (`);
  emit(
    `  insert into orders(number, user_id, address_id, slot_id, coupon_code, pay_method, status,`,
  );
  emit(
    `                     subtotal_cents, discount_cents, delivery_fee_cents, total_cents, created_at)`,
  );
  emit(
    `  select ${sql(num)}, ${sql(o.user.id)}, a.id, s.id, ${o.coupon ? sql(o.coupon) : 'null'}, ` +
      `${sql(o.pay)}, ${sql(o.status)},`,
  );
  emit(`         ${t.sub}, ${t.disc}, ${t.fee}, ${t.total}, ${at}`);
  emit(`  from s, addresses a where a.user_id = ${sql(o.user.id)} returning id`);
  emit(`), i as (`);
  emit(
    `  insert into order_items(order_id, product_id, name_snapshot, unit_snapshot, unit_price_cents, qty)`,
  );
  emit(`  select o.id, p.id, p.name, p.unit, p.price_cents, v.qty from o,`);
  emit(
    `    (values ${o.lines.map((l) => `(${sql(l.slug)}, ${l.qty})`).join(', ')}) as v(slug, qty)`,
  );
  emit(`    join products p on p.slug = v.slug`);
  emit(`)`);
  emit(`insert into order_events(order_id, status, created_at)`);
  emit(`select o.id, v.status::order_status, ${at} + v.step * interval '30 minutes' from o,`);
  emit(
    `  (values ${['pending_payment', ...PATH[o.status]].map((s, k) => `(${sql(s)}, ${k})`).join(', ')}) ` +
      `as v(status, step);`,
  );
  if (o.status === 'out_for_delivery') {
    emit(`update inventory i set reserved_qty = reserved_qty + v.qty from`);
    emit(
      `  (values ${o.lines.map((l) => `(${sql(l.slug)}, ${l.qty})`).join(', ')}) as v(slug, qty)`,
    );
    emit(`  join products p on p.slug = v.slug where i.product_id = p.id;`);
  }
  if (o.coupon)
    emit(`update coupons set used_count = used_count + 1 where code = ${sql(o.coupon)};`);
  emit();
}
emit(`select setval('order_number_seq', ${1000 + ORDERS.length - 1});`);
emit();
emit('commit;');

writeFileSync(new URL('../supabase/seed.sql', import.meta.url), out.join('\n') + '\n');
console.warn(`seed.sql: ${products.length} products, ${ORDERS.length} orders`);
