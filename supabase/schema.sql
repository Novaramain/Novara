-- ============================================================
-- Novara database. Paste ALL of this into Supabase > SQL Editor > New query > Run.
-- Safe to run once on a fresh project (it uses new table names, it will not touch other apps).
-- ============================================================

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text, username text, role text not null default 'user',
  avatar text, wallet text, created_at timestamptz not null default now()
);
create table if not exists balances (
  user_id uuid references profiles(id) on delete cascade, asset text not null,
  qty numeric not null default 0, primary key (user_id, asset)
);
create table if not exists deposits (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  asset text not null, qty numeric not null check (qty > 0), method text, dest text,
  status text not null default 'pending', created_at timestamptz not null default now()
);
create table if not exists traders (
  id text primary key, name text not null, handle text, market text, gain numeric default 0,
  risk int default 5, copiers int default 0, photo text, bio text, trades jsonb not null default '[]'
);
create table if not exists copies (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  trader_id text not null references traders(id) on delete cascade,
  amount numeric not null check (amount > 0), stop_pct int default 20, active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists settings (key text primary key, value jsonb not null);
create table if not exists admin_log (id bigint generated always as identity primary key, text text, created_at timestamptz not null default now());

-- helper: is the current user an admin?
create or replace function is_admin() returns boolean language sql security definer stable set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

-- every new sign-up gets a profile automatically
create or replace function handle_new_user() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  insert into profiles (id, email, username)
  values (new.id, new.email, coalesce(nullif(new.raw_user_meta_data->>'username',''), split_part(new.email,'@',1)));
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- nobody can make themselves admin
create or replace function protect_role() returns trigger language plpgsql security definer set search_path = public as
$$ begin
  if new.role is distinct from old.role and not is_admin() then new.role := old.role; end if;
  return new;
end $$;
drop trigger if exists protect_role_trg on profiles;
create trigger protect_role_trg before update on profiles for each row execute function protect_role();

-- admin-only money actions (atomic)
create or replace function verify_deposit(dep_id bigint) returns void language plpgsql security definer set search_path = public as
$$ declare d deposits; begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update deposits set status = 'verified' where id = dep_id and status = 'pending' returning * into d;
  if d.id is null then raise exception 'Deposit already handled'; end if;
  insert into balances (user_id, asset, qty) values (d.user_id, d.asset, d.qty)
    on conflict (user_id, asset) do update set qty = balances.qty + excluded.qty;
  insert into admin_log (text) values ('Verified ' || d.qty || ' ' || d.asset || ' deposit');
end $$;
create or replace function reject_deposit(dep_id bigint) returns void language plpgsql security definer set search_path = public as
$$ begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update deposits set status = 'rejected' where id = dep_id and status = 'pending';
  insert into admin_log (text) values ('Rejected deposit #' || dep_id);
end $$;
create or replace function admin_credit(uid uuid, coin text, amount numeric) returns void language plpgsql security definer set search_path = public as
$$ begin
  if not is_admin() then raise exception 'Admins only'; end if;
  insert into balances (user_id, asset, qty) values (uid, coin, greatest(amount, 0))
    on conflict (user_id, asset) do update set qty = greatest(balances.qty + amount, 0);
  insert into admin_log (text) values ('Credited ' || amount || ' ' || coin || ' to ' || coalesce((select username from profiles where id = uid), uid::text));
end $$;

-- row level security
alter table profiles enable row level security;  alter table balances enable row level security;
alter table deposits enable row level security;  alter table traders enable row level security;
alter table copies enable row level security;    alter table settings enable row level security;
alter table admin_log enable row level security;

drop policy if exists p_sel on profiles;   create policy p_sel on profiles for select using (id = auth.uid() or is_admin());
drop policy if exists p_upd on profiles;   create policy p_upd on profiles for update using (id = auth.uid() or is_admin());
drop policy if exists b_sel on balances;   create policy b_sel on balances for select using (user_id = auth.uid() or is_admin());
drop policy if exists d_sel on deposits;   create policy d_sel on deposits for select using (user_id = auth.uid() or is_admin());
drop policy if exists d_ins on deposits;   create policy d_ins on deposits for insert with check (user_id = auth.uid() and status = 'pending');
drop policy if exists t_sel on traders;    create policy t_sel on traders for select using (true);
drop policy if exists t_all on traders;    create policy t_all on traders for all using (is_admin()) with check (is_admin());
drop policy if exists c_sel on copies;     create policy c_sel on copies for select using (user_id = auth.uid() or is_admin());
drop policy if exists c_ins on copies;     create policy c_ins on copies for insert with check (user_id = auth.uid());
drop policy if exists c_upd on copies;     create policy c_upd on copies for update using (user_id = auth.uid() or is_admin());
drop policy if exists s_sel on settings;   create policy s_sel on settings for select using (true);
drop policy if exists s_all on settings;   create policy s_all on settings for all using (is_admin()) with check (is_admin());
drop policy if exists l_all on admin_log;  create policy l_all on admin_log for all using (is_admin()) with check (is_admin());

-- starter traders (sample people, edit or delete them in the Admin > Traders tab)
insert into traders (id, name, handle, market, gain, risk, copiers, photo, bio, trades) values
('mr','Maya Reyes','@maya_swings','Crypto',38.4,4,2184,'/faces/mr.jpg','Swing trader. Mostly majors, a little forex. Lisbon.','[{"pair":"SOL","side":"Buy","entry":96.4,"size":25},{"pair":"BTC","side":"Buy","entry":64200,"size":35},{"pair":"EUR/USD","side":"Sell","entry":1.0842,"size":15},{"pair":"ETH","side":"Buy","entry":3120,"size":20}]'),
('dk','Daniel Kovac','@dk_pips','Forex',21.7,3,1602,'/faces/dk.jpg','Currency pairs only. Slow and steady. Prague.','[{"pair":"GBP/USD","side":"Buy","entry":1.262,"size":40},{"pair":"USD/JPY","side":"Sell","entry":152.4,"size":30}]'),
('ao','Amara Osei','@amara_moon','Meme coins',112.9,9,940,'/faces/ao.jpg','Early in, early out. High risk, high swings. Accra.','[{"pair":"BONK","side":"Buy","entry":0.0000215,"size":30},{"pair":"PEPE","side":"Buy","entry":0.0000109,"size":30},{"pair":"SHIB","side":"Buy","entry":0.0000172,"size":20}]'),
('lb','Liam Brooks','@liam_hodl','Crypto',16.2,2,3310,'/faces/lb.jpg','Long-term holder. Bitcoin and Ethereum, nothing flashy. Toronto.','[{"pair":"BTC","side":"Buy","entry":61800,"size":60},{"pair":"ETH","side":"Buy","entry":2980,"size":30}]'),
('sl','Sofia Lindqvist','@sofia_fx','Forex',-4.8,6,412,'/faces/sl.jpg','Macro trader. Rough quarter, still learning. Stockholm.','[{"pair":"AUD/USD","side":"Buy","entry":0.6585,"size":35},{"pair":"EUR/USD","side":"Buy","entry":1.0935,"size":35}]'),
('kw','Kenji Watanabe','@kenji_degen','Meme coins',57.3,8,1255,'/faces/kw.jpg','Momentum and meme coins. Fast hands. Osaka.','[{"pair":"DOGE","side":"Buy","entry":0.147,"size":40},{"pair":"SHIB","side":"Buy","entry":0.0000168,"size":25}]')
on conflict (id) do nothing;

-- ============================================================
-- AFTER you have signed up on your site with YOUR email, run this one line (change the email) to make yourself admin:
--   update profiles set role = 'admin' where email = 'you@example.com';
-- ============================================================
