alter table instructors
  add column if not exists role text not null default 'instructor' check (role in ('owner','instructor','groom','staff')),
  add column if not exists title_es text, add column if not exists title_en text,
  add column if not exists tagline_es text, add column if not exists tagline_en text,
  add column if not exists bio_es text, add column if not exists bio_en text,
  add column if not exists disciplines text[] not null default '{}',
  add column if not exists years int check (years >= 0),
  add column if not exists photo text, add column if not exists photo_riding text,
  add column if not exists photos_bg text[] not null default '{}',
  add column if not exists public boolean not null default false,
  add column if not exists sort int not null default 100;

alter table horses
  add column if not exists public boolean,
  add column if not exists bio_es text, add column if not exists bio_en text,
  add column if not exists favorite_instructor uuid references instructors(id) on delete set null,
  add column if not exists groom_id uuid references instructors(id) on delete set null,
  add column if not exists groom_note text,
  add column if not exists rent_terms text,
  add column if not exists tags text[] not null default '{}' check (tags <@ array['escuela','privado','renta','venta']),
  add column if not exists photos_public boolean[];

create table if not exists club_app_photos (path text primary key, image text not null);
alter table club_app_photos enable row level security;
revoke all on club_app_photos from anon, authenticated;
grant select on club_app_photos to authenticated;
drop policy if exists club_photo_read on club_app_photos;
create policy club_photo_read on club_app_photos for select to authenticated
using (is_admin() or my_family_id() is not null);

create or replace function check_horse_groom() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.groom_id is not null then
    perform 1 from instructors where id = new.groom_id and role = 'groom' for share;
    if not found then raise exception 'Invalid groom'; end if;
  end if;
  return new;
end $$;
drop trigger if exists horse_groom on horses;
create trigger horse_groom before insert or update of groom_id on horses
  for each row execute function check_horse_groom();

create or replace function clear_groom_assignments() returns trigger
language plpgsql set search_path = public as $$
begin
  update horses set groom_id = null, groom_note = null where groom_id = old.id;
  return new;
end $$;
drop trigger if exists groom_role on instructors;
create trigger groom_role after update of role on instructors
  for each row when (old.role = 'groom' and new.role <> 'groom')
  execute function clear_groom_assignments();

create or replace function tag_horses(ids uuid[], tag text) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() or tag is null or tag not in ('escuela','privado','renta','venta') then
    return json_build_object('ok',false,'code','missing');
  end if;
  update horses set tags = array_append(tags,tag) where id = any(ids) and not tag = any(tags);
  return json_build_object('ok',true);
end $$;


-- Keep the visibility of each retained photo when the gallery changes.
create or replace function horse_public_defaults() returns trigger
language plpgsql set search_path = public as $$
begin
  new.public := coalesce(new.public, true);
  if tg_op = 'UPDATE' and new.photos_public is not distinct from old.photos_public then
    new.photos_public := array(select coalesce(old.photos_public[array_position(old.photos, p)], true)
      from unnest(new.photos) p);
  else
    new.photos_public := array(select coalesce(new.photos_public[i], true)
      from generate_subscripts(new.photos, 1) i);
  end if;
  for i in 1..coalesce(cardinality(new.photos),0) loop
    if new.photos[i] in ('/img/horses/club/vainilla-1.webp','/img/horses/club/luminous-1.webp','/img/horses/club/luminous-2.webp') then
      new.photos_public[i] := false;
    end if;
  end loop;
  return new;
end $$;
drop trigger if exists horse_public_fields on horses;
create trigger horse_public_fields before insert or update of photos, photos_public, public on horses
  for each row execute function horse_public_defaults();
update horses set public = true where public is null;
alter table horses alter column public set not null, alter column public set default true;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('team-photos', 'team-photos', true, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
drop policy if exists team_photos_read on storage.objects;
create policy team_photos_read on storage.objects for select to anon, authenticated using (bucket_id = 'team-photos');
drop policy if exists team_photos_admin on storage.objects;
create policy team_photos_admin on storage.objects for all to authenticated
using (bucket_id = 'team-photos' and public.is_admin()) with check (bucket_id = 'team-photos' and public.is_admin());

insert into instructors (name,role,title_es,title_en,sort)
select n,'groom','Caballerango','Groom',10 + pos
from unnest(array['Carlos', 'Pepe', 'David', 'Mario', 'Fran', 'Jorgito', 'Hector', 'Trino']) with ordinality as g(n,pos)
where not exists (select 1 from instructors where lower(trim(name)) = lower(n));

insert into instructors (name,role,title_es,title_en,sort)
select 'Oscar','staff','Mantenimiento','Maintenance',30
where not exists (select 1 from instructors where lower(trim(name)) = 'oscar');

-- Preserve later edits, including deliberate reassignments and tag removals.
with roster(name, groom, note, tags, photos, flags) as (values
  ('Minis', 'Carlos', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Fabian', 'Carlos', null, array['privado'], array['/img/horses/club/fabian-1.webp','/img/horses/club/fabian-2.webp']::text[], array[true,true]::boolean[]),
  ('Hercules', 'Carlos', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Finidi', 'Carlos', null, '{}'::text[], array['/img/horses/club/finidi-1.webp']::text[], array[true]::boolean[]),
  ('Libertador', 'Carlos', null, '{}'::text[], array['/img/horses/club/libertador-1.webp','/img/horses/club/libertador-2.webp']::text[], array[true,true]::boolean[]),
  ('Ibalak', 'Carlos', null, array['privado'], array['/img/horses/club/ibalak-1.webp','/img/horses/club/ibalak-2.webp']::text[], array[true,true]::boolean[]),
  ('Suri', 'Carlos', null, '{}'::text[], array['/img/horses/club/suri-1.webp']::text[], array[true]::boolean[]),
  ('Duquesa', 'Pepe', null, '{}'::text[], array['/img/horses/club/duquesa-1.webp','/img/horses/club/duquesa-2.webp']::text[], array[true,true]::boolean[]),
  ('Capish', 'Pepe', null, '{}'::text[], array['/img/horses/club/capish-1.webp','/img/horses/club/capish-2.webp','/img/horses/club/capish-3.webp']::text[], array[true,true,true]::boolean[]),
  ('Cristiano', 'Pepe', null, '{}'::text[], array['/img/horses/club/cristiano-1.webp','/img/horses/club/cristiano-2.webp']::text[], array[true,true]::boolean[]),
  ('Ginto', 'Pepe', null, array['privado'], array['/img/horses/club/ginto-1.webp','/img/horses/club/ginto-2.webp']::text[], array[true,true]::boolean[]),
  ('Zoe', 'Pepe', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Churrito', 'Pepe', null, '{}'::text[], array['/img/horses/club/churrito-1.webp','/img/horses/club/churrito-2.webp']::text[], array[true,true]::boolean[]),
  ('Eek', 'Pepe', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Ziva', 'Pepe', null, '{}'::text[], array['/img/horses/club/ziva-1.webp','/img/horses/club/ziva-2.webp']::text[], array[true,true]::boolean[]),
  ('Monty', 'David', null, '{}'::text[], array['/img/horses/club/monty-1.webp']::text[], array[true]::boolean[]),
  ('H', 'David', null, '{}'::text[], array['/img/horses/club/hache-1.webp']::text[], array[true]::boolean[]),
  ('Diggy', 'David', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Cassandra', 'David', null, '{}'::text[], array['/img/horses/club/cassandra-1.webp','/img/horses/club/cassandra-2.webp']::text[], array[true,true]::boolean[]),
  ('Nylah', 'David', null, '{}'::text[], array['/img/horses/club/nylah-1.webp','/img/horses/club/nylah-2.webp']::text[], array[true,true]::boolean[]),
  ('Rosa Negra', 'David', null, '{}'::text[], array['/img/horses/club/rosa-negra-1.webp']::text[], array[true]::boolean[]),
  ('Haiku', 'David', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Holy Moly', 'David', null, '{}'::text[], array['/img/horses/club/holy-moly-1.webp']::text[], array[true]::boolean[]),
  ('Rio', 'David', null, array['privado'], array['/img/horses/club/rio-1.webp','/img/horses/club/rio-2.webp']::text[], array[true,true]::boolean[]),
  ('Cometa', 'Mario', 'Lo cubre: Carlos', '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Riskal', 'Mario', 'Lo cubre: David', '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Pacífico', 'Mario', 'Lo cubre: Hector', '{}'::text[], array['/img/horses/club/pacifico-1.webp','/img/horses/club/pacifico-2.webp']::text[], array[true,true]::boolean[]),
  ('Darry''s', 'Mario', 'Lo cubre: Carlos', '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Wizard', 'Mario', 'Lo cubre: Trino', '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Perla', 'Mario', 'Lo cubre: Fran', '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Troya', 'Mario', 'Lo cubre: Pepe', '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Kamelia', 'Mario', 'Lo cubre: Jorgito', '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Apolo', 'Fran', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Harley', 'Fran', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Caetano', 'Fran', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Inox', 'Fran', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Eduard', 'Fran', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Henry', 'Fran', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Paloma', 'Fran', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Alexander', 'Fran', null, '{}'::text[], array['/img/horses/club/alexander-1.webp']::text[], array[true]::boolean[]),
  ('Dolly', 'Jorgito', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Lucy', 'Jorgito', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Marengo', 'Jorgito', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Chocolate', 'Jorgito', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Elias', 'Jorgito', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Mani', 'Jorgito', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Ritual', 'Jorgito', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Violeta', 'Jorgito', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Alaska', 'Hector', null, '{}'::text[], array['/img/horses/club/alaska-1.webp','/img/horses/club/alaska-2.webp','/img/horses/club/alaska-3.webp']::text[], array[true,true,true]::boolean[]),
  ('Antares', 'Hector', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Maui', 'Hector', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Cubana', 'Hector', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Dante', 'Hector', null, '{}'::text[], array['/img/horses/club/dante-1.webp']::text[], array[true]::boolean[]),
  ('Tekax', 'Hector', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Tucán', 'Hector', null, '{}'::text[], array['/img/horses/club/tucan-1.webp','/img/horses/club/tucan-2.webp']::text[], array[true,true]::boolean[]),
  ('Cacao', 'Hector', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Mad Hatter', 'Trino', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Floki', 'Trino', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Luminous', 'Trino', null, '{}'::text[], array['/img/horses/club/luminous-1.webp','/img/horses/club/luminous-2.webp']::text[], array[false,false]::boolean[]),
  ('Star', 'Trino', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Chula', 'Trino', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Mafalda', 'Trino', null, '{}'::text[], array[]::text[], array[]::boolean[]),
  ('Vainilla', 'Trino', null, '{}'::text[], array['/img/horses/club/vainilla-1.webp']::text[], array[false]::boolean[]),
  ('Raitos', 'Trino', null, '{}'::text[], array[]::text[], array[]::boolean[])
), matched as (
  select r.*, i.id as groom_id from roster r
  join instructors i on lower(trim(i.name)) = lower(r.groom) and i.role = 'groom'
), added as (
  insert into horses (name, type, status, groom_id, groom_note, tags, photos, photos_public)
  select name, 'school', 'school', groom_id, note, tags, photos, flags from matched m
  where not exists (select 1 from horses h where lower(trim(h.name)) = lower(m.name))
)
update horses h set groom_id = coalesce(h.groom_id,m.groom_id),
  groom_note = coalesce(h.groom_note,m.note),
  tags = case when cardinality(h.tags) = 0 then m.tags else h.tags end,
  photos = case when coalesce(cardinality(h.photos),0) = 0 then m.photos else h.photos end,
  photos_public = case when coalesce(cardinality(h.photos),0) = 0 then m.flags else h.photos_public end
from matched m where lower(trim(h.name)) = lower(m.name) and h.groom_id is null;

create or replace function pick_horse(p_rider uuid, p_date date, p_time text, p_minutes int default 60) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_horse uuid; v_own uuid; v_want int;
begin
  select horse_id, level_rank(level) into v_own, v_want from riders where id = p_rider;
  if v_want is null or v_want = 99 then v_want := 0; end if;
  perform pg_advisory_xact_lock(hashtext('horses' || p_date::text));
  select h.id into v_horse from horses h
  where h.id = v_own and h.active and 'escuela' = any(h.tags)
    and not horse_busy(h.id, p_date, p_time, p_minutes);
  if v_horse is null then
    select h.id into v_horse from horses h
    where 'escuela' = any(h.tags) and h.active and not horse_busy(h.id, p_date, p_time, p_minutes)
    order by abs(level_rank(h.level) - v_want), level_rank(h.level), h.name collate "C"
    limit 1;
  end if;
  return v_horse;
end $$;

with staff(name, role, title_es, title_en, tagline_es, tagline_en, photo, photo_riding, sort) as (values
  ('Mara Wills', 'owner', 'Fundadora · Hípico Riviera Maya', 'Founder · Hípico Riviera Maya', 'La gran amazona del club: compite, sube al podio y te contagia las ganas de llegar ahí.', 'The club''s grand horsewoman: she competes, reaches the podium, and makes you want to get there too.', '/img/team/club/mara-wills.webp', '/img/team/club/mara-wills-podium.webp', 0),
  ('Ro', 'instructor', 'Instructor principal', 'Head instructor', 'Entrena a los jinetes más avanzados: si quieres saltar más alto, es con él.', 'Coaches the club''s most advanced riders: if you want to jump higher, he''s your coach.', '/img/team/club/ro.webp', '/img/team/club/ro-riding.webp', 1),
  ('Emi', 'instructor', 'Instructora', 'Instructor', 'Estricta en la pista, por eso tus bases quedan firmes; su sonrisa llega cuando lo haces bien.', 'Strict in the arena, which is why your basics stick; her smile comes when you get it right.', '/img/team/club/emi.webp', '/img/team/club/emi-candid.webp', 2)
), added as (
  insert into instructors (name, role, title_es, title_en, tagline_es, tagline_en, photo, photo_riding, sort, public)
  select s.*, true from staff s where not exists
    (select 1 from instructors i where lower(trim(i.name)) = lower(s.name))
)
update instructors i set photo = coalesce(nullif(i.photo,''),s.photo),
  photo_riding = coalesce(nullif(i.photo_riding,''),s.photo_riding)
from staff s where lower(trim(i.name)) = lower(s.name)
  and (nullif(i.photo,'') is null or nullif(i.photo_riding,'') is null);

create or replace function public_site() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'staff', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', name, 'role', role, 'titleEs', title_es, 'titleEn', title_en,
        'taglineEs', tagline_es, 'taglineEn', tagline_en, 'bioEs', bio_es, 'bioEn', bio_en,
        'disciplines', disciplines, 'years', years, 'photo', photo, 'photoRiding', photo_riding,
        'photosBg', photos_bg) order by sort, name)
      from instructors where public
    ), '[]'::jsonb),
    'horses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'name', name, 'tags', tags, 'rentTerms', case when 'renta' = any(tags) then rent_terms end,
        'salePrice', case when 'venta' = any(tags) then sale_price end,
        'photo', gallery[1], 'photos', gallery, 'level', level, 'coat', coat,
        'age', coalesce(extract(year from club_now())::int - birth_year, age),
        'bioEs', bio_es, 'bioEn', bio_en) order by name)
      from horses h cross join lateral (select array(
        select photos[i] from generate_subscripts(photos, 1) i
        where photos_public[i] and not (photos[i] = any(coalesce(hidden_photos, '{}'))) order by i
      ) as gallery) visible
      where h.public
    ), '[]'::jsonb),
    'prices', coalesce((
      select jsonb_object_agg(key, amount) from prices
      where key like 'plan\_%' or key in ('class_trial', 'class_single', 'boarding_monthly')
    ), '{}'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'type', type, 'startDate', start_date, 'endDate', end_date, 'ages', ages, 'price', price
      ) order by start_date)
      from events where active and end_date >= club_now()::date
    ), '[]'::jsonb),
    'sales', case when coalesce((select module_sales from club_settings where id = 1), false) then coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'level', level, 'breed', breed, 'sex', sex,
        'age', coalesce(age, extract(year from club_now())::int - birth_year),
        'photo', (select photos[i] from generate_subscripts(photos,1) i where photos_public[i] and not (photos[i] = any(coalesce(hidden_photos,'{}'))) order by i limit 1)
      ) order by name)
      from horses where status = 'for_sale' and public
    ), '[]'::jsonb) end,
    'bank', (select jsonb_build_object('bankName', bank_name, 'accountHolder', account_holder, 'clabe', clabe) from club_settings where id = 1)
  )
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on all functions in schema public to authenticated;
grant execute on function public_site() to anon;
grant execute on function send_contact_message(jsonb) to anon;
grant execute on function web_enroll(jsonb) to anon;
grant execute on function submit_web_receipt(uuid, text) to anon;
grant execute on function web_receipt_folder_ok(text) to anon;
grant execute on function web_pay_at_club(uuid) to anon;
grant execute on function promote_demo() to anon;
grant execute on function public_shop() to anon;
grant execute on function shop_order(jsonb) to anon;
grant execute on function public_fre_catalog(jsonb) to anon;
grant execute on function fre_price(numeric, numeric, numeric, numeric) to anon;
grant execute on function send_wishlist(jsonb) to anon;
revoke execute on function set_plan_for(uuid, int, date) from authenticated;
revoke execute on function card_payment_result(uuid, text, text) from authenticated;
revoke execute on function create_family_record(jsonb, boolean) from authenticated;
revoke execute on function apply_plan_payment(payments) from authenticated;
revoke execute on function release_booking(bookings) from authenticated;
revoke execute on function pick_horse(uuid, date, text, integer) from authenticated;
revoke execute on function horse_busy(uuid, date, text, integer) from authenticated;
revoke execute on function rider_busy(uuid, date, text, integer, uuid) from authenticated;
revoke execute on function mark_moved(uuid, text, text, date, date) from authenticated;
revoke execute on function open_period(riders, date) from authenticated;
revoke execute on function plan_at(uuid, date) from authenticated;
revoke execute on function plans_fill_period() from authenticated;
revoke execute on function slot_with(slots, jsonb) from authenticated;
revoke execute on function payment_due(payments) from authenticated;
revoke execute on function payments_fill_due() from authenticated;
revoke execute on function materialize_due_charges(date) from authenticated;
revoke execute on function reminders_due(date) from authenticated;
revoke execute on function reminder_mark(uuid, text) from authenticated;
revoke execute on function reminders_finish(boolean) from authenticated;
