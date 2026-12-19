-- STEP-108: management adds and removes its own users (the admins table), from Ajustes.
alter table admins add column if not exists added_at timestamptz default now();
alter table admins add column if not exists added_by text;

create or replace function list_admins() returns table (email text, name text, added_at timestamptz)
language sql stable security definer set search_path = public as $$
  select a.email, a.name, a.added_at from admins a where is_admin() order by a.added_at nulls first, a.email
$$;

create or replace function add_admin(p_email text, p_name text) returns json
language plpgsql security definer set search_path = public as $$
declare v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if not is_admin() then return json_build_object('ok', false, 'code', 'forbidden'); end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then return json_build_object('ok', false, 'code', 'email'); end if;
  if exists (select 1 from admins where email = v_email) then return json_build_object('ok', false, 'code', 'adminExists'); end if;
  insert into admins (email, name, added_at, added_by) values (v_email, nullif(left(btrim(coalesce(p_name, '')), 80), ''), now(), jwt_email());
  return json_build_object('ok', true);
end $$;

create or replace function remove_admin(p_email text) returns json
language plpgsql security definer set search_path = public as $$
declare v_email text := lower(btrim(coalesce(p_email, '')));
begin
  if not is_admin() then return json_build_object('ok', false, 'code', 'forbidden'); end if;
  if v_email = jwt_email() then return json_build_object('ok', false, 'code', 'adminSelf'); end if;
  if (select count(*) from admins) <= 1 then return json_build_object('ok', false, 'code', 'adminLast'); end if;
  delete from admins where email = v_email;
  return json_build_object('ok', found);
end $$;

revoke execute on function list_admins() from anon;
revoke execute on function add_admin(text, text) from anon;
revoke execute on function remove_admin(text) from anon;
grant execute on function list_admins() to authenticated;
grant execute on function add_admin(text, text) to authenticated;
grant execute on function remove_admin(text) to authenticated;
