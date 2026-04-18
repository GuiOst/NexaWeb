create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  email text unique,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.photos (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) >= 3),
  description text,
  preview_path text not null unique check (char_length(trim(preview_path)) >= 3),
  original_path text not null unique check (char_length(trim(original_path)) >= 3),
  visibility text not null default 'public' check (visibility in ('public', 'authenticated', 'restricted')),
  created_by uuid references public.profiles(id) on delete set null,
  available boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.photos
add column if not exists visibility text;

alter table public.photos
alter column visibility set default 'public';

update public.photos
set visibility = 'public'
where visibility is null;

alter table public.photos
alter column visibility set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'photos_visibility_check'
  ) then
    alter table public.photos
    add constraint photos_visibility_check
    check (visibility in ('public', 'authenticated', 'restricted'));
  end if;
end $$;

alter table public.photos
add column if not exists created_by uuid references public.profiles(id) on delete set null;

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  plan_type text not null check (
    plan_type in ('soft', 'hard', 'impressao', 'pack_10_hard', 'pack_10_impressao')
  ),
  amount_cents integer not null check (
    (plan_type = 'soft' and amount_cents = 300)
    or (plan_type = 'hard' and amount_cents = 800)
    or (plan_type = 'impressao' and amount_cents = 1300)
    or (plan_type = 'pack_10_hard' and amount_cents = 6000)
    or (plan_type = 'pack_10_impressao' and amount_cents = 11000)
  ),
  created_at timestamptz not null default now(),
  unique (user_id, photo_id)
);

alter table public.purchases
add column if not exists plan_type text;

alter table public.purchases
add column if not exists amount_cents integer;

alter table public.purchases
drop constraint if exists purchases_plan_type_check;

alter table public.purchases
add constraint purchases_plan_type_check
check (
  plan_type in ('soft', 'hard', 'impressao', 'pack_10_hard', 'pack_10_impressao')
);

alter table public.purchases
drop constraint if exists purchases_amount_cents_check;

alter table public.purchases
add constraint purchases_amount_cents_check
check (
  (plan_type = 'soft' and amount_cents = 300)
  or (plan_type = 'hard' and amount_cents = 800)
  or (plan_type = 'impressao' and amount_cents = 1300)
  or (plan_type = 'pack_10_hard' and amount_cents = 6000)
  or (plan_type = 'pack_10_impressao' and amount_cents = 11000)
);

create table if not exists public.photo_access_grants (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (photo_id, user_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_type text not null check (
    plan_type in ('soft', 'hard', 'impressao', 'pack_10_hard', 'pack_10_impressao')
  ),
  total_amount_cents integer not null check (
    (plan_type = 'soft' and total_amount_cents = 300)
    or (plan_type = 'hard' and total_amount_cents = 800)
    or (plan_type = 'impressao' and total_amount_cents = 1300)
    or (plan_type = 'pack_10_hard' and total_amount_cents = 6000)
    or (plan_type = 'pack_10_impressao' and total_amount_cents = 11000)
  ),
  photo_count integer not null check (photo_count > 0),
  created_at timestamptz not null default now()
);

create table if not exists public.order_photos (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (order_id, photo_id)
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    new.email
  )
  on conflict (id) do update
  set
    full_name = excluded.full_name,
    email = excluded.email;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin(check_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = check_user
      and is_admin = true
  );
$$;

create or replace function public.create_order_with_photos(
  selected_plan_type text,
  selected_photo_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_user uuid := auth.uid();
  expected_count integer;
  total_cents integer;
  accessible_count integer;
  unique_count integer;
  created_order_id uuid;
begin
  if current_user is null then
    raise exception 'Usuario nao autenticado.';
  end if;

  if selected_plan_type = 'soft' then
    expected_count := 1;
    total_cents := 300;
  elsif selected_plan_type = 'hard' then
    expected_count := 1;
    total_cents := 800;
  elsif selected_plan_type = 'impressao' then
    expected_count := 1;
    total_cents := 1300;
  elsif selected_plan_type = 'pack_10_hard' then
    expected_count := 10;
    total_cents := 6000;
  elsif selected_plan_type = 'pack_10_impressao' then
    expected_count := 10;
    total_cents := 11000;
  else
    raise exception 'Plano invalido.';
  end if;

  if coalesce(array_length(selected_photo_ids, 1), 0) <> expected_count then
    raise exception 'Quantidade de fotos invalida para o plano selecionado.';
  end if;

  select count(distinct photo_id)
  into unique_count
  from unnest(selected_photo_ids) as photo_id;

  if unique_count <> expected_count then
    raise exception 'Nao repita a mesma foto na selecao.';
  end if;

  select count(*)
  into accessible_count
  from public.photos
  where public.photos.id = any(selected_photo_ids)
    and public.photos.available = true
    and (
      public.photos.visibility in ('public', 'authenticated')
      or public.photos.created_by = current_user
      or public.is_admin(current_user)
      or exists (
        select 1
        from public.photo_access_grants grants
        where grants.photo_id = public.photos.id
          and grants.user_id = current_user
      )
    );

  if accessible_count <> expected_count then
    raise exception 'Uma ou mais fotos selecionadas nao estao liberadas para este usuario.';
  end if;

  insert into public.orders (user_id, plan_type, total_amount_cents, photo_count)
  values (current_user, selected_plan_type, total_cents, expected_count)
  returning id into created_order_id;

  insert into public.order_photos (order_id, photo_id)
  select created_order_id, photo_id
  from unnest(selected_photo_ids) as photo_id;

  return created_order_id;
end;
$$;

insert into public.profiles (id, full_name, email)
select
  users.id,
  coalesce(users.raw_user_meta_data->>'full_name', ''),
  users.email
from auth.users as users
on conflict (id) do update
set
  full_name = excluded.full_name,
  email = excluded.email;

alter table public.profiles enable row level security;
alter table public.photos enable row level security;
alter table public.purchases enable row level security;
alter table public.photo_access_grants enable row level security;
alter table public.orders enable row level security;
alter table public.order_photos enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
on public.profiles
for select
to authenticated
using (auth.uid() = id);

drop policy if exists "Admins can view all profiles" on public.profiles;
create policy "Admins can view all profiles"
on public.profiles
for select
to authenticated
using (public.is_admin(auth.uid()));

drop policy if exists "Public can view public photos" on public.photos;
create policy "Public can view public photos"
on public.photos
for select
using (available = true and visibility = 'public');

drop policy if exists "Authenticated can view eligible photos" on public.photos;
create policy "Authenticated can view eligible photos"
on public.photos
for select
to authenticated
using (
  available = true
  and (
    visibility in ('public', 'authenticated')
    or created_by = auth.uid()
    or public.is_admin(auth.uid())
    or exists (
      select 1
      from public.photo_access_grants grants
      where grants.photo_id = public.photos.id
        and grants.user_id = auth.uid()
    )
  )
);

drop policy if exists "Admins can insert photos" on public.photos;
create policy "Admins can insert photos"
on public.photos
for insert
to authenticated
with check (public.is_admin(auth.uid()) and created_by = auth.uid());

drop policy if exists "Admins can update photos" on public.photos;
create policy "Admins can update photos"
on public.photos
for update
to authenticated
using (public.is_admin(auth.uid()))
with check (public.is_admin(auth.uid()));

drop policy if exists "Admins can delete photos" on public.photos;
create policy "Admins can delete photos"
on public.photos
for delete
to authenticated
using (public.is_admin(auth.uid()));

drop policy if exists "Authenticated users can create own purchases" on public.purchases;
create policy "Authenticated users can create own purchases"
on public.purchases
for insert
to authenticated
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from public.photos
    where public.photos.id = photo_id
      and public.photos.available = true
      and (
        public.photos.visibility in ('public', 'authenticated')
        or public.is_admin(auth.uid())
        or exists (
          select 1
          from public.photo_access_grants grants
          where grants.photo_id = public.photos.id
            and grants.user_id = auth.uid()
        )
      )
  )
);

drop policy if exists "Users can view own purchases" on public.purchases;
create policy "Users can view own purchases"
on public.purchases
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Admins can manage purchases" on public.purchases;
create policy "Admins can manage purchases"
on public.purchases
for select
to authenticated
using (public.is_admin(auth.uid()));

drop policy if exists "Users can view own orders" on public.orders;
create policy "Users can view own orders"
on public.orders
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Admins can view all orders" on public.orders;
create policy "Admins can view all orders"
on public.orders
for select
to authenticated
using (public.is_admin(auth.uid()));

drop policy if exists "Users can insert own orders" on public.orders;
create policy "Users can insert own orders"
on public.orders
for insert
to authenticated
with check (auth.uid() = user_id);

drop policy if exists "Users can view own order photos" on public.order_photos;
create policy "Users can view own order photos"
on public.order_photos
for select
to authenticated
using (
  exists (
    select 1
    from public.orders
    where public.orders.id = order_photos.order_id
      and public.orders.user_id = auth.uid()
  )
);

drop policy if exists "Admins can view all order photos" on public.order_photos;
create policy "Admins can view all order photos"
on public.order_photos
for select
to authenticated
using (public.is_admin(auth.uid()));

drop policy if exists "Users can view own grants" on public.photo_access_grants;
create policy "Users can view own grants"
on public.photo_access_grants
for select
to authenticated
using (auth.uid() = user_id);

drop policy if exists "Admins can view all grants" on public.photo_access_grants;
create policy "Admins can view all grants"
on public.photo_access_grants
for select
to authenticated
using (public.is_admin(auth.uid()));

drop policy if exists "Admins can insert grants" on public.photo_access_grants;
create policy "Admins can insert grants"
on public.photo_access_grants
for insert
to authenticated
with check (public.is_admin(auth.uid()));

drop policy if exists "Admins can delete grants" on public.photo_access_grants;
create policy "Admins can delete grants"
on public.photo_access_grants
for delete
to authenticated
using (public.is_admin(auth.uid()));

insert into storage.buckets (id, name, public)
values ('photo-previews', 'photo-previews', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('photo-originals', 'photo-originals', false)
on conflict (id) do nothing;

update storage.buckets
set public = false
where id in ('photo-previews', 'photo-originals');

drop policy if exists "Public can view preview images" on storage.objects;
create policy "Public can view preview images"
on storage.objects
for select
to public
using (
  bucket_id = 'photo-previews'
  and exists (
    select 1
    from public.photos
    where public.photos.preview_path = storage.objects.name
      and public.photos.available = true
      and public.photos.visibility = 'public'
  )
);

drop policy if exists "Authenticated can view eligible preview images" on storage.objects;
create policy "Authenticated can view eligible preview images"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'photo-previews'
  and exists (
    select 1
    from public.photos
    where public.photos.preview_path = storage.objects.name
      and public.photos.available = true
      and (
        public.photos.visibility in ('public', 'authenticated')
        or public.photos.created_by = auth.uid()
        or public.is_admin(auth.uid())
        or exists (
          select 1
          from public.photo_access_grants grants
          where grants.photo_id = public.photos.id
            and grants.user_id = auth.uid()
        )
      )
  )
);

drop policy if exists "Authenticated users can view purchased originals" on storage.objects;
create policy "Authenticated users can view purchased originals"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'photo-originals'
  and exists (
    select 1
    from public.photos photos
    where photos.original_path = storage.objects.name
      and (
        public.is_admin(auth.uid())
        or photos.created_by = auth.uid()
        or exists (
          select 1
          from public.order_photos order_photos
          join public.orders orders on orders.id = order_photos.order_id
          where orders.user_id = auth.uid()
            and order_photos.photo_id = photos.id
        )
        or exists (
          select 1
          from public.purchases purchases
          where purchases.user_id = auth.uid()
            and purchases.photo_id = photos.id
        )
      )
  )
);

drop policy if exists "Admins can upload preview images" on storage.objects;
create policy "Admins can upload preview images"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'photo-previews'
  and public.is_admin(auth.uid())
);

drop policy if exists "Admins can delete preview images" on storage.objects;
create policy "Admins can delete preview images"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'photo-previews'
  and public.is_admin(auth.uid())
);

drop policy if exists "Admins can upload originals" on storage.objects;
create policy "Admins can upload originals"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'photo-originals'
  and public.is_admin(auth.uid())
);

drop policy if exists "Admins can delete originals" on storage.objects;
create policy "Admins can delete originals"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'photo-originals'
  and public.is_admin(auth.uid())
);

insert into public.photos (title, description, preview_path, original_path, visibility)
values
  (
    'Golden Portrait',
    'Ensaio com contraste cinematografico e luz quente.',
    'golden-portrait-preview.jpg',
    'golden-portrait.jpg',
    'public'
  ),
  (
    'Urban Motion',
    'Editorial noturno com textura urbana e reflexos.',
    'urban-motion-preview.jpg',
    'urban-motion.jpg',
    'authenticated'
  ),
  (
    'Soft Horizon',
    'Composicao delicada para retratos com foco em atmosfera.',
    'soft-horizon-preview.jpg',
    'soft-horizon.jpg',
    'public'
  )
on conflict (original_path) do nothing;
