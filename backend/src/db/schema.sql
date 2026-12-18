CREATE TABLE IF NOT EXISTS users (
  id              SERIAL PRIMARY KEY,
  name            TEXT        NOT NULL,
  surname         TEXT        NOT NULL,
  email           TEXT        NOT NULL UNIQUE,
  password_hash   TEXT        NOT NULL,
  contact_number  TEXT        NOT NULL,
  address         TEXT        NOT NULL,
  role            TEXT        NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);


CREATE TABLE IF NOT EXISTS cards (
  id           SERIAL PRIMARY KEY,
  user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  holder_name  TEXT    NOT NULL,
  brand        TEXT    NOT NULL,
  last4        CHAR(4) NOT NULL,
  expiry       TEXT    NOT NULL,
  is_default   BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS categories (
  id    SERIAL PRIMARY KEY,
  name  TEXT NOT NULL UNIQUE,
  emoji TEXT NOT NULL DEFAULT '🍽️',
  sort  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS food_items (
  id           SERIAL PRIMARY KEY,
  category_id  INTEGER NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name         TEXT    NOT NULL,
  description  TEXT    NOT NULL DEFAULT '',
  price        NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  image_url    TEXT,
  emoji        TEXT    NOT NULL DEFAULT '🍽️',
  prep_minutes INTEGER NOT NULL DEFAULT 15,
  available    BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);


CREATE TABLE IF NOT EXISTS item_options (
  id          SERIAL PRIMARY KEY,
  item_id     INTEGER NOT NULL REFERENCES food_items(id) ON DELETE CASCADE,
  kind        TEXT    NOT NULL CHECK (kind IN ('side', 'drink', 'extra', 'ingredient')),
  name        TEXT    NOT NULL,
  price       NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0)
);

CREATE TABLE IF NOT EXISTS restaurant (
  id            INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name          TEXT NOT NULL,
  address       TEXT NOT NULL,
  phone         TEXT NOT NULL,
  email         TEXT NOT NULL,
  opening_hours TEXT NOT NULL,
  delivery_fee  NUMERIC(10,2) NOT NULL DEFAULT 20
);

CREATE TABLE IF NOT EXISTS orders (
  id               SERIAL PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES users(id),
  customer_name    TEXT NOT NULL,
  contact_number   TEXT NOT NULL,
  delivery_address TEXT NOT NULL,
  card_last4       CHAR(4) NOT NULL,
  subtotal         NUMERIC(10,2) NOT NULL,
  delivery_fee     NUMERIC(10,2) NOT NULL,
  total            NUMERIC(10,2) NOT NULL,
  status           TEXT NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'preparing', 'on_the_way', 'delivered', 'cancelled')),
  payment_ref      TEXT NOT NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS order_items (
  id          SERIAL PRIMARY KEY,
  order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id     INTEGER REFERENCES food_items(id) ON DELETE SET NULL,
  item_name   TEXT NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  unit_price  NUMERIC(10,2) NOT NULL,
  line_total  NUMERIC(10,2) NOT NULL,
  options     JSONB NOT NULL DEFAULT '[]'
);

CREATE INDEX IF NOT EXISTS idx_food_items_category ON food_items(category_id);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);