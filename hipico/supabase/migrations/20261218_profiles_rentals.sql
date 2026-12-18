alter table club_settings add column if not exists rent_all boolean not null default true;
alter table horse_care add column if not exists feed_times text;
alter table horses add column if not exists no_rent boolean;
update horses set no_rent = name in ('H','Rosa Negra','Nylah') where no_rent is null;
alter table horses alter column no_rent set default false, alter column no_rent set not null;

alter table instructors
  add column if not exists employee_id uuid unique references employees(id) on delete set null,
  add column if not exists phone text,
  add column if not exists email text,
  add column if not exists notes text;

-- The admin policy stays in place. Families receive only the directory fields.
drop policy if exists read_all on instructors;
create or replace function family_team() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(to_jsonb(i) - array['employee_id','phone','email','notes'] order by sort,name),'[]'::jsonb)
  from instructors i where my_family_id() is not null
$$;

create or replace function can_rent(h horses) returns boolean
language sql stable set search_path = public as $$
  select h.active and h.status not in ('retired','sold') and not h.no_rent and
    ('renta' = any(h.tags) or (not ('privado' = any(h.tags)) and (select rent_all from club_settings where id = 1)))
$$;

create or replace function available_rentals(p_date date, p_time text, p_hours int) returns uuid[]
language sql stable security definer set search_path = public as $$
  select array(select id from horses h where my_family_id() is not null and can_rent(h)
    and p_hours between 1 and 4 and not horse_busy(id,p_date,p_time,p_hours * 60))
$$;

create or replace function assign_class_horse(p_booking uuid,p_horse uuid) returns json
language plpgsql security definer set search_path = public as $$
declare b bookings; sl slots;
begin
  if not is_admin() then return json_build_object('ok',false,'code','notFound'); end if;
  select * into b from bookings where id=p_booking and status='booked' for update;
  if b.id is null then return json_build_object('ok',false,'code','notFound'); end if;
  select * into sl from slots where id=b.slot_id;
  perform pg_advisory_xact_lock(hashtext('horses' || b.date::text));
  if not exists(select 1 from horses where id=p_horse and active and 'escuela'=any(tags)) then
    return json_build_object('ok',false,'code','noHorse');
  end if;
  if b.horse_id is distinct from p_horse and horse_busy(p_horse,b.date,sl.time,coalesce(sl.duration,60)) then
    return json_build_object('ok',false,'code','horseBusy');
  end if;
  update bookings set horse_id=p_horse where id=b.id;
  return json_build_object('ok',true);
end $$;

create or replace function book_rental(p_date date, p_time text, p_hours int, p_horse uuid) returns json
language plpgsql security definer set search_path = public as $$
declare v_family uuid; v_start timestamptz; v_end timestamptz; v_id uuid;
begin
  v_family := my_family_id();
  if v_family is null then return json_build_object('ok', false, 'code', 'notFound'); end if;
  if p_date is null or p_time is null or p_horse is null or p_hours is null or p_hours not between 1 and 4 then
    return json_build_object('ok', false, 'code', 'missing');
  end if;
  if not exists (select 1 from horses where id = p_horse and can_rent(horses)) then return json_build_object('ok', false, 'code', 'notFound'); end if;
  v_start := class_start(p_date, p_time);
  v_end := v_start + make_interval(hours => p_hours);
  if v_start <= now() then return json_build_object('ok', false, 'code', 'past'); end if;
  perform pg_advisory_xact_lock(hashtext('horses' || p_date::text));
  if exists (select 1 from rentals r where r.horse_id = p_horse and r.status <> 'cancelled'
             and class_start(r.date, r.time) < v_end and v_start < class_start(r.date, r.time) + make_interval(hours => r.hours))
     or exists (select 1 from bookings b join slots s on s.id = b.slot_id
                where b.horse_id = p_horse and b.date = p_date and b.status <> 'cancelled'
                  and class_start(b.date, s.time) < v_end and v_start < class_start(b.date, s.time) + make_interval(mins => s.duration)) then
    return json_build_object('ok', false, 'code', 'horseBusy');
  end if;
  insert into rentals (family_id, date, time, hours, horse_id) values (v_family, p_date, p_time, p_hours, p_horse) returning id into v_id;
  insert into payments (family_id, service, amount, meta)
  values (v_family, 'rental', price_of('rental_per_hour') * p_hours, json_build_object('rentalId', v_id)::jsonb);
  return json_build_object('ok', true, 'rental_id', v_id);
end $$;

create or replace function public_site() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'staff', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'role', role, 'titleEs', title_es, 'titleEn', title_en,
        'taglineEs', tagline_es, 'taglineEn', tagline_en, 'bioEs', bio_es, 'bioEn', bio_en,
        'disciplines', disciplines, 'years', years, 'photo', photo, 'photoRiding', photo_riding,
        'photosBg', photos_bg) order by sort, name)
      from instructors where public
    ), '[]'::jsonb),
    'horses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'tags', tags, 'rentTerms', case when can_rent(h) then rent_terms end,
        'rentable', can_rent(h), 'groom', (select i.name from instructors i where i.id=h.groom_id),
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
