-- ============================================================
-- Novara update 1: coin swaps, withdrawals, admin-added profit.
-- Paste ALL of this into Supabase > SQL Editor > New query > Run.
-- Safe to run more than once. It does not touch your existing users or balances.
-- ============================================================

create table if not exists swaps (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  from_coin text not null, from_qty numeric not null,
  to_coin text not null, to_qty numeric not null,
  created_at timestamptz not null default now()
);
create table if not exists withdrawals (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  asset text not null, qty numeric not null check (qty > 0),
  address text not null, network text,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create table if not exists copy_profits (
  id bigint generated always as identity primary key,
  user_id uuid not null references profiles(id) on delete cascade,
  copy_id bigint not null references copies(id) on delete cascade,
  trader_id text, amount numeric not null check (amount > 0), note text,
  seen boolean not null default false,
  created_at timestamptz not null default now()
);

-- user swaps one coin for another (rate comes from live prices on the site; admin can see every swap)
create or replace function swap_coins(from_coin text, to_coin text, from_qty numeric, to_qty numeric) returns void
language plpgsql security definer set search_path = public as
$$ declare me uuid := auth.uid(); have numeric; begin
  if me is null then raise exception 'Please log in first'; end if;
  if from_coin = to_coin then raise exception 'Pick two different coins'; end if;
  if from_qty is null or to_qty is null or from_qty <= 0 or to_qty <= 0 then raise exception 'Enter an amount'; end if;
  select qty into have from balances where user_id = me and asset = from_coin for update;
  if have is null or have < from_qty then raise exception 'Not enough % in your balance', from_coin; end if;
  update balances set qty = qty - from_qty where user_id = me and asset = from_coin;
  insert into balances (user_id, asset, qty) values (me, to_coin, to_qty)
    on conflict (user_id, asset) do update set qty = balances.qty + excluded.qty;
  insert into swaps (user_id, from_coin, from_qty, to_coin, to_qty) values (me, from_coin, from_qty, to_coin, to_qty);
end $$;

-- user asks to withdraw. The amount is taken off their balance straight away and held until admin sends it.
create or replace function request_withdrawal(coin text, amount numeric, addr text, net text) returns void
language plpgsql security definer set search_path = public as
$$ declare me uuid := auth.uid(); have numeric; begin
  if me is null then raise exception 'Please log in first'; end if;
  if amount is null or amount <= 0 then raise exception 'Enter an amount'; end if;
  if addr is null or length(trim(addr)) < 10 then raise exception 'Enter the wallet address to send to'; end if;
  select qty into have from balances where user_id = me and asset = coin for update;
  if have is null or have < amount then raise exception 'Not enough % in your balance', coin; end if;
  update balances set qty = qty - amount where user_id = me and asset = coin;
  insert into withdrawals (user_id, asset, qty, address, network) values (me, coin, amount, trim(addr), net);
end $$;

-- admin marks a withdrawal as sent (after sending the coins from the company wallet)
create or replace function approve_withdrawal(wid bigint) returns void
language plpgsql security definer set search_path = public as
$$ declare w withdrawals; begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update withdrawals set status = 'paid' where id = wid and status = 'pending' returning * into w;
  if w.id is null then raise exception 'Withdrawal already handled'; end if;
  insert into admin_log (text) values ('Withdrawal sent: ' || w.qty || ' ' || w.asset || ' to ' || coalesce((select username from profiles where id = w.user_id), '?'));
end $$;

-- admin rejects a withdrawal: the money goes back to the user's balance
create or replace function reject_withdrawal(wid bigint) returns void
language plpgsql security definer set search_path = public as
$$ declare w withdrawals; begin
  if not is_admin() then raise exception 'Admins only'; end if;
  update withdrawals set status = 'rejected' where id = wid and status = 'pending' returning * into w;
  if w.id is null then raise exception 'Withdrawal already handled'; end if;
  insert into balances (user_id, asset, qty) values (w.user_id, w.asset, w.qty)
    on conflict (user_id, asset) do update set qty = balances.qty + excluded.qty;
  insert into admin_log (text) values ('Withdrawal rejected and refunded: ' || w.qty || ' ' || w.asset);
end $$;

-- admin adds profit to someone's copied trade. It is paid into their USDT balance and shows on their dashboard.
create or replace function admin_add_profit(cid bigint, amt numeric, memo text) returns void
language plpgsql security definer set search_path = public as
$$ declare c copies; begin
  if not is_admin() then raise exception 'Admins only'; end if;
  if amt is null or amt <= 0 then raise exception 'Enter a profit amount above zero'; end if;
  select * into c from copies where id = cid;
  if c.id is null then raise exception 'Trade not found'; end if;
  insert into copy_profits (user_id, copy_id, trader_id, amount, note) values (c.user_id, c.id, c.trader_id, amt, nullif(trim(memo), ''));
  insert into balances (user_id, asset, qty) values (c.user_id, 'USDT', amt)
    on conflict (user_id, asset) do update set qty = balances.qty + excluded.qty;
  insert into admin_log (text) values ('Added $' || amt || ' profit to ' || coalesce((select username from profiles where id = c.user_id), '?') || ' (copy #' || c.id || ')');
end $$;

-- user has seen their new profit notices
create or replace function mark_profits_seen() returns void
language sql security definer set search_path = public as
$$ update copy_profits set seen = true where user_id = auth.uid() and not seen $$;

-- row level security: people read their own rows, admin reads all. All writes go through the functions above.
alter table swaps enable row level security;
alter table withdrawals enable row level security;
alter table copy_profits enable row level security;
drop policy if exists sw_sel on swaps;         create policy sw_sel on swaps for select using (user_id = auth.uid() or is_admin());
drop policy if exists wd_sel on withdrawals;   create policy wd_sel on withdrawals for select using (user_id = auth.uid() or is_admin());
drop policy if exists cp_sel on copy_profits;  create policy cp_sel on copy_profits for select using (user_id = auth.uid() or is_admin());

-- let the website use the new tables and functions
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;
notify pgrst, 'reload schema';
