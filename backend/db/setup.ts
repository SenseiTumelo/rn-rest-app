import bcrypt from 'bcryptjs';
import { readFileSync } from 'fs';
import { join } from 'path';
import { pool } from './pool';

// Creates the tables and fills them with demo data. Run with: npm run db:setup
async function main() {
  await pool.query(readFileSync(join(__dirname, '../../src/db/schema.sql'), 'utf8'));

  const { rows } = await pool.query('SELECT count(*)::int AS n FROM categories');
  if (rows[0].n > 0) {
    console.log('Database already has data, schema is up to date.');
    return pool.end();
  }

  await pool.query(
    `INSERT INTO restaurant (id, name, address, phone, email, opening_hours, delivery_fee)
     VALUES (1, 'FoodHub Kitchen', '12 Main Street, Johannesburg', '011 555 0100', 'hello@foodhub.test', 'Mon-Sun 09:00 - 22:00', 20)`,
  );

  const admin = await bcrypt.hash('admin123', 10);
  const customer = await bcrypt.hash('password123', 10);
  await pool.query(
    `INSERT INTO users (name, surname, email, password_hash, contact_number, address, role) VALUES
     ('Admin', 'User', 'admin@foodhub.test', $1, '0110000000', '12 Main Street, Johannesburg', 'admin'),
     ('Demo', 'Customer', 'demo@foodhub.test', $2, '0821234567', '5 Park Road, Sandton', 'customer')`,
    [admin, customer],
  );
  await pool.query(
    `INSERT INTO cards (user_id, holder_name, brand, last4, expiry, is_default) VALUES (2, 'Demo Customer', 'Visa', '4242', '12/30', true)`,
  );

  const cats = [
    ['Burgers', '🍔'], ['Mains', '🍗'], ['Starters', '🥗'],
    ['Desserts', '🍰'], ['Beverages', '🥤'], ['Alcohol', '🍺'],
  ];
  for (const [i, [name, emoji]] of cats.entries()) {
    await pool.query('INSERT INTO categories (name, emoji, sort) VALUES ($1,$2,$3)', [name, emoji, i]);
  }

  // [category, name, description, price, emoji, prep minutes]
  const items: [string, string, string, number, string, number][] = [
    ['Burgers', 'Classic Beef Burger', 'Beef patty, lettuce, tomato, cheese and house sauce', 89, '🍔', 15],
    ['Burgers', 'Crispy Chicken Burger', 'Fried chicken fillet, mayo, pickles and lettuce', 79, '🍔', 15],
    ['Burgers', 'Veggie Burger', 'Bean patty, avocado, tomato and salad leaves', 75, '🥬', 12],
    ['Mains', 'Grilled Chicken and Pap', 'Flame-grilled chicken, pap and tomato gravy', 95, '🍗', 25],
    ['Mains', 'Beef Stew and Rice', 'Slow-cooked beef, carrots, potatoes and rice', 105, '🍲', 25],
    ['Mains', 'Peri-Peri Chicken', 'Half chicken in peri-peri sauce', 99, '🍗', 25],
    ['Starters', 'Chicken Wings', 'Six wings in honey and chilli glaze with ranch dip', 59, '🍗', 12],
    ['Starters', 'Garden Salad', 'Mixed leaves, cucumber, tomato and feta', 49, '🥗', 8],
    ['Starters', 'Garlic Bread', 'Toasted loaf with garlic butter', 35, '🥖', 8],
    ['Desserts', 'Malva Pudding', 'Warm apricot sponge with custard', 45, '🍮', 8],
    ['Desserts', 'Chocolate Brownie', 'Fudgy brownie with vanilla ice cream', 42, '🍫', 8],
    ['Beverages', 'Fresh Orange Juice', 'Pressed to order, served over ice', 28, '🍊', 5],
    ['Beverages', 'Iced Tea', 'Rooibos iced tea with lemon', 25, '🥤', 5],
    ['Alcohol', 'Craft Beer', 'Local lager, 440 ml', 45, '🍺', 3],
    ['Alcohol', 'Red Wine (glass)', 'Pinotage, 175 ml', 55, '🍷', 3],
  ];
  const ids: Record<string, number> = {};
  for (const [cat, name, desc, price, emoji, mins] of items) {
    const r = await pool.query(
      `INSERT INTO food_items (category_id, name, description, price, emoji, prep_minutes)
       VALUES ((SELECT id FROM categories WHERE name = $1), $2, $3, $4, $5, $6) RETURNING id`,
      [cat, name, desc, price, emoji, mins],
    );
    ids[name] = r.rows[0].id;
  }

  // Options: sides (included), drinks (add-on), extras (add-on), ingredients (can be removed).
  const opt = (name: string, kind: string, label: string, price = 0) =>
    pool.query('INSERT INTO item_options (item_id, kind, name, price) VALUES ($1,$2,$3,$4)', [ids[name], kind, label, price]);

  const withSides = ['Classic Beef Burger', 'Crispy Chicken Burger', 'Veggie Burger', 'Grilled Chicken and Pap', 'Beef Stew and Rice', 'Peri-Peri Chicken'];
  for (const n of withSides) {
    for (const s of ['Chips', 'Pap', 'Garden salad', 'Rice']) await opt(n, 'side', s);
    await opt(n, 'drink', 'Coke 330 ml', 18);
    await opt(n, 'drink', 'Iced tea', 20);
    await opt(n, 'extra', 'Extra chips', 25);
    await opt(n, 'extra', 'Extra sauce', 8);
    await opt(n, 'extra', 'Cheese slice', 10);
  }
  for (const n of ['Classic Beef Burger', 'Crispy Chicken Burger', 'Veggie Burger']) {
    for (const i of ['Lettuce', 'Tomato', 'Onion', 'Pickles']) await opt(n, 'ingredient', i);
  }
  for (const n of ['Chicken Wings', 'Garden Salad', 'Garlic Bread', 'Malva Pudding', 'Chocolate Brownie']) {
    await opt(n, 'extra', 'Extra dipping sauce', 8);
  }
  await opt('Chocolate Brownie', 'extra', 'Extra ice cream scoop', 12);

  console.log('Database ready. Admin: admin@foodhub.test / admin123   Customer: demo@foodhub.test / password123');
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});