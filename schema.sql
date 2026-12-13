-- MONETRA: ejecutar una sola vez en Supabase > SQL Editor.
-- Todas las tablas privadas usan Row Level Security (RLS).

create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 140),
  amount numeric(14,2) not null check (amount > 0),
  type text not null check (type in ('expense', 'income')),
  category text not null default 'Otros',
  transaction_date date not null default current_date,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_date_idx
  on public.transactions (user_id, transaction_date desc);

alter table public.transactions enable row level security;

drop policy if exists "Users can view their own transactions" on public.transactions;
create policy "Users can view their own transactions"
  on public.transactions for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert their own transactions" on public.transactions;
create policy "Users can insert their own transactions"
  on public.transactions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own transactions" on public.transactions;
create policy "Users can update their own transactions"
  on public.transactions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own transactions" on public.transactions;
create policy "Users can delete their own transactions"
  on public.transactions for delete
  using (auth.uid() = user_id);

-- Preferencias de interfaz guardadas en la cuenta, para sincronizarlas entre dispositivos.
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  accent text not null default '#8b7cff',
  currency text not null default 'USD',
  compact boolean not null default false,
  show_chart boolean not null default true,
  show_recent boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

drop policy if exists "Users can view their own preferences" on public.user_preferences;
create policy "Users can view their own preferences"
  on public.user_preferences for select using (auth.uid() = user_id);

drop policy if exists "Users can insert their own preferences" on public.user_preferences;
create policy "Users can insert their own preferences"
  on public.user_preferences for insert with check (auth.uid() = user_id);

drop policy if exists "Users can update their own preferences" on public.user_preferences;
create policy "Users can update their own preferences"
  on public.user_preferences for update using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- NOTA: el frontend inicial guarda preferencias localmente. En la siguiente fase
-- conectaremos esta tabla para sincronizarlas con la cuenta del usuario.
