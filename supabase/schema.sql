-- Bizbite Smart School Canteen - Supabase PostgreSQL Schema
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor -> New Query

-- 1. Tabel Stand Kantin
create table if not exists public.stands (
  id text primary key,
  name text not null,
  tagline text not null default '',
  category text not null,
  owner_name text not null,
  phone text not null default '',
  location text not null default '',
  image_url text not null default '',
  open_time text not null default '07:00',
  close_time text not null default '15:30',
  is_manual_open boolean not null default true,
  rating numeric(3, 1) not null default 5.0,
  total_reviews integer not null default 0,
  description text not null default '',
  created_at timestamptz not null default now()
);

-- 2. Tabel Produk / Menu
create table if not exists public.products (
  id text primary key,
  stand_id text not null references public.stands(id) on delete cascade,
  name text not null,
  subtitle text not null default '',
  description text not null default '',
  category text not null,
  price integer not null default 0,
  cost_price integer not null default 0,
  stock integer not null default 0,
  min_stock_alert integer not null default 5,
  image_url text not null default '',
  is_popular boolean not null default false,
  total_sold integer not null default 0,
  created_at text not null default ''
);

-- 3. Tabel Transaksi Kasir (POS)
create table if not exists public.transactions (
  id text primary key,
  invoice_number text not null,
  stand_id text not null references public.stands(id) on delete cascade,
  stand_name text not null,
  timestamp timestamptz not null default now(),
  items jsonb not null default '[]'::jsonb,
  total_amount integer not null default 0,
  total_cost integer not null default 0,
  total_profit integer not null default 0,
  payment_method text not null,
  cash_paid integer,
  change integer,
  buyer_name text
);

-- 4. Tabel Ulasan & Rating Produk
create table if not exists public.product_reviews (
  id text primary key,
  product_id text not null references public.products(id) on delete cascade,
  product_name text not null,
  stand_id text not null references public.stands(id) on delete cascade,
  buyer_name text not null,
  buyer_grade text not null default '',
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null,
  original_comment text,
  has_profanity boolean not null default false,
  flagged_words jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  reply_from_merchant text
);

-- 5. Tabel Pengumuman Sekolah
create table if not exists public.school_announcements (
  id text primary key,
  title text not null,
  message text not null,
  date text not null,
  author text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. Tabel Akun Pengguna (Hanya diakses oleh server via SUPABASE_SECRET_KEY / service_role)
create table if not exists public.app_users (
  id text primary key,
  username text not null unique,
  full_name text not null,
  role text not null check (role in ('buyer', 'merchant')),
  stand_id text,
  grade_or_title text,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Aktifkan Row Level Security (RLS) pada semua tabel
alter table public.stands enable row level security;
alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.product_reviews enable row level security;
alter table public.school_announcements enable row level security;
alter table public.app_users enable row level security;

-- Kebijakan akses untuk klien browser (menggunakan Publishable / Anon Key)
-- Catatan: public.app_users sengaja TIDAK diberi policy anon agar hash password hanya diakses server.
drop policy if exists "Public access stands" on public.stands;
create policy "Public access stands" on public.stands for all to anon, authenticated using (true) with check (true);

drop policy if exists "Public access products" on public.products;
create policy "Public access products" on public.products for all to anon, authenticated using (true) with check (true);

drop policy if exists "Public access transactions" on public.transactions;
create policy "Public access transactions" on public.transactions for all to anon, authenticated using (true) with check (true);

drop policy if exists "Public access product_reviews" on public.product_reviews;
create policy "Public access product_reviews" on public.product_reviews for all to anon, authenticated using (true) with check (true);

drop policy if exists "Public access school_announcements" on public.school_announcements;
create policy "Public access school_announcements" on public.school_announcements for all to anon, authenticated using (true) with check (true);
