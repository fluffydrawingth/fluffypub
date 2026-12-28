-- Shop categories and collections (multi-category plan, database step).
-- Run in the SQL Editor of the LIVE project: nwcmmrposnsbqnnuwmxp
--
-- Only adds things. Nothing is deleted or renamed, and the coloring themes
-- (the "categories" table) are not touched.
-- It runs as one transaction: if any line fails, nothing changes.
-- Safe to run again. Running it again also puts any newer product that has no
-- shop category yet under Coloring Books.

begin;

-- Stop if a table with one of these names already exists for something else.
do $$
declare
  t record;
begin
  for t in
    select * from (values
      ('product_categories',  'attribute_schema'),
      ('collections',         'name_en'),
      ('product_collections', 'collection_id')
    ) as x(table_name, expected_column)
  loop
    if to_regclass('public.' || t.table_name) is not null and not exists (
      select 1 from information_schema.columns c
      where c.table_schema = 'public'
        and c.table_name = t.table_name
        and c.column_name = t.expected_column
    ) then
      raise exception 'A different table called % already exists. Nothing was changed.', t.table_name;
    end if;
  end loop;
end $$;

create table if not exists public.product_categories (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique,
  name_th          text not null,
  name_en          text not null,
  description_th   text,
  description_en   text,
  cover_image_url  text,
  sort_order       integer not null default 0,
  active           boolean not null default true,
  show_on_home     boolean not null default true,
  attribute_schema jsonb not null default '[]'::jsonb,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

insert into public.product_categories (slug, name_th, name_en, sort_order) values
  ('coloring-books',  'สมุดระบายสี',         'Coloring Books',    1),
  ('stickers',        'สติกเกอร์',            'Stickers',          2),
  ('pin-badges',      'เข็มกลัด',             'Pin Badges',        3),
  ('lifestyle-gifts', 'ไลฟ์สไตล์และของขวัญ',  'Lifestyle & Gifts', 4)
on conflict (slug) do nothing;

alter table public.products
  add column if not exists product_category_id uuid references public.product_categories(id) on delete restrict,
  add column if not exists attributes jsonb not null default '{}'::jsonb,
  add column if not exists sku text,
  add column if not exists affiliate_eligible boolean not null default true,
  add column if not exists affiliate_commission_thb numeric check (affiliate_commission_thb >= 0);

update public.products
  set product_category_id = (select id from public.product_categories where slug = 'coloring-books')
  where product_category_id is null;

create index if not exists products_product_category_idx on public.products (product_category_id);
create unique index if not exists products_sku_idx on public.products (sku) where sku <> '';

create table if not exists public.collections (
  id              uuid primary key default gen_random_uuid(),
  slug            text not null unique,
  name_th         text not null,
  name_en         text not null,
  cover_image_url text,
  sort_order      integer not null default 0,
  active          boolean not null default true,
  created_at      timestamptz not null default now()
);

create table if not exists public.product_collections (
  collection_id uuid not null references public.collections(id) on delete cascade,
  product_id    uuid not null references public.products(id) on delete cascade,
  sort_order    integer not null default 0,
  primary key (collection_id, product_id)
);

-- Only the website's server reads these tables, so there is no public access:
-- row level security is on with no policies.
alter table public.product_categories  enable row level security;
alter table public.collections         enable row level security;
alter table public.product_collections enable row level security;

grant all on public.product_categories, public.collections, public.product_collections to service_role;

commit;

notify pgrst, 'reload schema';

-- Result to check: 4 shop categories, 0 products without a category.
select
  (select count(*) from public.product_categories)                        as shop_categories,
  (select count(*) from public.products)                                  as all_products,
  (select count(*) from public.products where product_category_id is null) as products_without_category;
