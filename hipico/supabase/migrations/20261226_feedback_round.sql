-- STEP-83J: Ivana's feedback round. Safe to run twice.
-- The pensión price was an example from the first build: no price until Mara gives it.
delete from prices where key = 'boarding_monthly' and amount = 9500;

-- Suri and Lucy: one horse per card, so the line is singular; both are mares ("La cuida").
update horses set sex = 'mare' where name in ('Suri', 'Lucy') and sex is null;
update horses set
  bio_es = 'Una de las mejores maestras del club: con ella aprendimos a montar. Paciente, noble y siempre tranquila; la quieren niños y adultos.',
  bio_en = 'One of the club''s best teachers: we learned to ride with her. Patient, noble and always calm; kids and adults love her.'
where name = 'Suri' and bio_es like 'Las mejores maestras%';
update horses set
  bio_es = 'Maestra paciente y noble: con ella muchos niños y adultos dieron sus primeros pasos a caballo. Tranquila y cariñosa, la quieren todos.',
  bio_en = 'A patient, noble teacher: many kids and adults took their first steps in the saddle with her. Calm and gentle, everyone loves her.'
where name = 'Lucy' and bio_es like 'Las mejores maestras%';

-- public_site() also returns each horse's sex (for "La cuida" / "Lo cuida").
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
        'sex', sex, 'bioEs', bio_es, 'bioEn', bio_en) order by name)
      from horses h cross join lateral (select array(
        select photos[i] from generate_subscripts(photos, 1) i
        where photos_public[i] and not (photos[i] = any(coalesce(hidden_photos, '{}'))) order by i
      ) as gallery) visible
      where h.public
    ), '[]'::jsonb),
    'prices', coalesce((
      select jsonb_object_agg(key, amount) from prices
      where key like 'plan\_%' or key like 'pack\_%' or key like 'rent\_%'
        or key in ('class_trial', 'class_single', 'class_intro', 'class_private', 'enrollment_yearly', 'boarding_monthly')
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

-- STEP-83J: packages (5 · 10 · 15 · 20) bought on the website or at the club, shared by the family, valid 6 months.
alter table payments drop constraint if exists payments_service_check;
alter table payments add constraint payments_service_check check (service in ('plan','boarding','camp','rental','events','class','shop','pack'));
create table if not exists class_packs (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families(id) on delete cascade,
  classes int not null check (classes > 0),
  used int not null default 0 check (used >= 0),
  starts_on date not null,
  expires_on date not null,
  payment_id uuid references payments(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists class_packs_payment on class_packs(payment_id) where payment_id is not null;
alter table class_packs enable row level security;
drop policy if exists class_packs_admin on class_packs;
create policy class_packs_admin on class_packs for all using (is_admin()) with check (is_admin());
drop policy if exists class_packs_family on class_packs;
create policy class_packs_family on class_packs for select to authenticated using (family_id = my_family_id());
alter table bookings add column if not exists pack_id uuid references class_packs(id) on delete set null;
alter table bookings drop constraint if exists bookings_kind_check;
alter table bookings add constraint bookings_kind_check check (kind in ('plan','trial','single','extra','pack'));

-- Management adds a package sold at the club: a pending charge; marking it paid creates the package.
create or replace function admin_add_pack(p_family uuid, p_classes int) returns json
language plpgsql security definer set search_path = public as $$
declare v_price int; v_pay uuid;
begin
  if not is_admin() then return json_build_object('ok', false, 'code', 'notFound'); end if;
  v_price := price_of('pack_' || p_classes);
  if v_price is null then return json_build_object('ok', false, 'code', 'badPlan'); end if;
  insert into payments (family_id, service, amount, due_on, meta)
  values (p_family, 'pack', v_price, club_now()::date, jsonb_build_object('kind', 'pack', 'classes', p_classes))
  returning id into v_pay;
  return json_build_object('ok', true, 'payment_id', v_pay, 'amount', v_price);
end $$;

create or replace function web_enroll(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_option text := coalesce(p ->> 'option', '');
  v_email text := lower(btrim(coalesce(p ->> 'email', '')));
  v_contact text := left(btrim(coalesce(p ->> 'contact', '')), 120);
  v_phone text := nullif(left(btrim(coalesce(p ->> 'phone', '')), 40), '');
  v_rname text := left(btrim(coalesce(p -> 'rider' ->> 'name', '')), 80);
  v_age int;
  v_start date;
  v_ip text := nullif(btrim(coalesce(p ->> 'ip', '')), '');
  v_family families; v_rider riders; v_classes int; v_price int; v_pay uuid; v_per record; v_month text; v_new boolean := false; v_recent int;
begin
  if coalesce(p ->> 'website', '') <> '' then return json_build_object('ok', true, 'bot', true); end if; -- a bot filled the hidden field
  if v_option not in ('trial', 'single', '4', '8', '12', 'pack_5', 'pack_10', 'pack_15', 'pack_20') then return json_build_object('ok', false, 'code', 'badPlan'); end if;
  if v_rname = '' or v_contact = '' then return json_build_object('ok', false, 'code', 'missing'); end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then return json_build_object('ok', false, 'code', 'badEmail'); end if;
  if v_phone is not null and length(regexp_replace(v_phone, '\D', '', 'g')) < 8 then return json_build_object('ok', false, 'code', 'badPhone'); end if;
  begin
    v_age := nullif(p -> 'rider' ->> 'age', '')::int;
    v_start := coalesce(nullif(p ->> 'start', '')::date, club_now()::date);
  exception when others then return json_build_object('ok', false, 'code', 'missing');
  end;
  if v_age is not null and v_age not between 2 and 99 then return json_build_object('ok', false, 'code', 'missing'); end if;
  if v_start < club_now()::date then v_start := club_now()::date; end if;
  if v_option in ('trial', 'single') then
    v_price := price_of('class_' || v_option);
  elsif v_option like 'pack\_%' then
    v_price := price_of(v_option);
  else
    v_classes := v_option::int;
    v_price := price_of('plan_' || v_classes);
  end if;
  if v_price is null then return json_build_object('ok', false, 'code', 'badPlan'); end if;

  -- At most 5 enrolments an hour from one address or email.
  select count(*) into v_recent from payments
  where meta ->> 'web' = 'true' and created_at > now() - interval '1 hour'
    and ((v_ip is not null and meta ->> 'ip' = v_ip) or family_id in (select id from families where email = v_email));
  if v_recent >= 5 then return json_build_object('ok', false, 'code', 'tooMany'); end if;

  perform pg_advisory_xact_lock(hashtext('web_enroll:' || v_email));
  select * into v_family from families where email = v_email;
  if v_family.id is not null and (v_family.deleted_at is not null or not v_family.active) then
    return json_build_object('ok', false, 'code', 'accountBlocked');
  end if;
  if v_family.id is null then
    insert into families (name, contact, email, phone, self_signup)
    values ('Familia ' || coalesce(nullif(split_part(v_contact, ' ', array_length(regexp_split_to_array(v_contact, '\s+'), 1)), ''), v_contact),
            v_contact, v_email, v_phone, true)
    returning * into v_family;
    v_new := true;
  elsif v_phone is not null and v_family.phone is null then
    update families set phone = v_phone where id = v_family.id;
  end if;
  -- The rider, by name inside the family (a second payment for the same child adds nothing).
  select * into v_rider from riders where family_id = v_family.id and lower(name) = lower(v_rname) and active order by created_at limit 1;
  if v_rider.id is null then
    insert into riders (family_id, name, age, level) values (v_family.id, v_rname, v_age, 'beginner') returning * into v_rider;
  elsif v_age is not null and v_rider.age is distinct from v_age then
    update riders set age = v_age where id = v_rider.id;
  end if;

  if v_option like 'pack\_%' then
    -- A package: one charge; the family's package is created when it's paid (apply_plan_payment).
    insert into payments (family_id, service, amount, due_on, meta)
    values (v_family.id, 'pack', v_price, club_now()::date,
            jsonb_build_object('kind', 'pack', 'classes', split_part(v_option, '_', 2)::int, 'riderId', v_rider.id, 'web', 'true', 'ip', v_ip, 'lang', coalesce(p ->> 'lang', 'es')))
    returning id into v_pay;
  elsif v_classes is not null then
    -- A plan from the start date: the charge first, then the plan (which stays unpaid until the charge is).
    if exists (select 1 from payments where family_id = v_family.id and service = 'plan' and status = 'pending'
               and meta ->> 'riderId' = v_rider.id::text and coalesce(receipt_status, '') = 'review') then
      return json_build_object('ok', false, 'code', 'pendingExists');
    end if;
    select * into v_per from period_of(v_start, greatest(v_start, club_now()::date));
    v_month := to_char(v_per.starts_on, 'YYYY-MM');
    select id into v_pay from payments where family_id = v_family.id and service = 'plan' and status = 'pending'
      and meta ->> 'riderId' = v_rider.id::text and coalesce(meta ->> 'kind', '') <> 'upgrade' and meta ->> 'month' = v_month limit 1;
    if v_pay is null then
      insert into payments (family_id, service, amount, due_on, meta)
      values (v_family.id, 'plan', v_price, v_per.starts_on,
              jsonb_build_object('riderId', v_rider.id, 'classes', v_classes, 'month', v_month, 'start', v_per.starts_on, 'web', 'true', 'ip', v_ip, 'lang', coalesce(p ->> 'lang', 'es')))
      returning id into v_pay;
    else
      update payments set meta = meta || jsonb_build_object('web', 'true', 'ip', v_ip) where id = v_pay;
    end if;
    perform set_plan_for(v_rider.id, v_classes, v_start);
    select amount into v_price from payments where id = v_pay;
  else
    -- A sample or single class: the charge now; the day and time are set with the club (the app links the booking to it).
    insert into payments (family_id, service, amount, due_on, meta)
    values (v_family.id, 'class', v_price, v_start,
            jsonb_build_object('riderId', v_rider.id, 'kind', v_option, 'date', v_start, 'web', 'true', 'ip', v_ip, 'lang', coalesce(p ->> 'lang', 'es')))
    returning id into v_pay;
  end if;
  return json_build_object('ok', true, 'payment_id', v_pay, 'amount', v_price, 'family_id', v_family.id, 'family_name', v_family.name,
                           'rider_id', v_rider.id, 'new_family', v_new, 'option', v_option, 'start', v_start);
end $$;

create or replace function book_single_class(p_rider uuid, p_slot uuid, p_date date, p_kind text) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_rider riders; v_slot slots; v_taken int; v_horse uuid; v_id uuid; v_pay uuid; v_price int; v_has_plan boolean; v_pack class_packs;
begin
  if not (is_admin() or owns_rider(p_rider)) or p_kind not in ('trial', 'single', 'extra', 'pack') then
    return json_build_object('ok', false, 'code', 'notFound');
  end if;
  select * into v_rider from riders where id = p_rider and active;
  select * into v_slot from slots where id = p_slot and active;
  if v_rider.id is null or v_slot.id is null or not slot_runs(v_slot, p_date) then
    return json_build_object('ok', false, 'code', 'notFound');
  end if;
  if p_kind = 'pack' then
    v_price := 0;
  else
    v_price := price_of('class_' || p_kind);
    if v_price is null then return json_build_object('ok', false, 'code', 'notFound'); end if;
  end if;
  if class_start(p_date, v_slot.time) <= now() then return json_build_object('ok', false, 'code', 'past'); end if;
  if club_closed(p_date) then return json_build_object('ok', false, 'code', 'closed'); end if;
  if exists (select 1 from slot_cancellations where slot_id = p_slot and date = p_date) then
    return json_build_object('ok', false, 'code', 'classCancelled');
  end if;
  v_has_plan := (plan_at(p_rider, p_date)).id is not null;
  if p_kind = 'extra' and not v_has_plan then return json_build_object('ok', false, 'code', 'noPlan'); end if;
  if p_kind in ('trial', 'single') and v_has_plan then return json_build_object('ok', false, 'code', 'hasPlan'); end if;
  if p_kind = 'trial' and exists (select 1 from bookings where rider_id = p_rider and kind = 'trial' and status <> 'cancelled') then
    return json_build_object('ok', false, 'code', 'trialUsed');
  end if;
  if p_kind = 'pack' then
    -- The family's package that expires first and still has classes on that date.
    select * into v_pack from class_packs where family_id = v_rider.family_id and used < classes
      and p_date between starts_on and expires_on order by expires_on, starts_on limit 1 for update;
    if v_pack.id is null then return json_build_object('ok', false, 'code', 'noPack'); end if;
  end if;
  perform pg_advisory_xact_lock(hashtext(p_slot::text || p_date::text));
  if exists (select 1 from bookings where slot_id = p_slot and date = p_date and rider_id = p_rider and status <> 'cancelled') then
    return json_build_object('ok', false, 'code', 'already');
  end if;
  if rider_busy(p_rider, p_date, v_slot.time, coalesce(v_slot.duration, 60), p_slot) then
    return json_build_object('ok', false, 'code', 'overlap');
  end if;
  select count(*) into v_taken from bookings where slot_id = p_slot and date = p_date and status <> 'cancelled';
  if v_taken >= v_slot.capacity then return json_build_object('ok', false, 'code', 'full'); end if;
  if v_rider.level <> v_slot.level then return json_build_object('ok', false, 'code', 'level'); end if;
  v_horse := pick_horse(p_rider, p_date, v_slot.time, coalesce(v_slot.duration, 60));
  if v_horse is null then return json_build_object('ok', false, 'code', 'noHorse'); end if;
  if p_kind = 'pack' then
    insert into bookings (slot_id, date, rider_id, horse_id, kind, pack_id) values (p_slot, p_date, p_rider, v_horse, 'pack', v_pack.id) returning id into v_id;
    update class_packs set used = used + 1 where id = v_pack.id;
    return json_build_object('ok', true, 'booking_id', v_id, 'pack_id', v_pack.id, 'left', v_pack.classes - v_pack.used - 1);
  end if;
  insert into bookings (slot_id, date, rider_id, horse_id, kind) values (p_slot, p_date, p_rider, v_horse, p_kind) returning id into v_id;
  -- A class of this kind paid (or charged) on the website and not yet used: this booking takes it.
  select id into v_pay from payments
  where family_id = v_rider.family_id and service = 'class' and meta ->> 'web' = 'true' and meta ->> 'kind' = p_kind
    and meta ->> 'riderId' = p_rider::text and coalesce(meta ->> 'bookingId', '') = ''
  order by (status = 'paid') desc, created_at limit 1;
  if v_pay is not null then
    update payments set meta = meta || jsonb_build_object('date', p_date, 'slotId', p_slot, 'bookingId', v_id), due_on = least(due_on, p_date) where id = v_pay;
  else
    insert into payments (family_id, service, amount, meta)
    values (v_rider.family_id, 'class', v_price,
            json_build_object('riderId', p_rider, 'kind', p_kind, 'date', p_date, 'slotId', p_slot, 'bookingId', v_id)::jsonb)
    returning id into v_pay;
  end if;
  update bookings set payment_id = v_pay where id = v_id;
  return json_build_object('ok', true, 'booking_id', v_id, 'payment_id', v_pay, 'amount', (select amount from payments where id = v_pay));
end $$;

create or replace function apply_plan_payment(v_p payments) returns void
language plpgsql security definer set search_path = public as $$
begin
  if v_p.service = 'shop' then
    if v_p.meta ->> 'kind' = 'shop' then
      update shop_orders set status = 'pagado', updated_at = now()
      where id::text = v_p.meta ->> 'order' and status in ('nuevo', 'apartado');
    end if;
    return;
  end if;
  if v_p.service = 'pack' then
    -- A paid package becomes the family's classes, valid 6 months from the payment (once per charge).
    insert into class_packs (family_id, classes, starts_on, expires_on, payment_id)
    select v_p.family_id, (v_p.meta ->> 'classes')::int, club_now()::date, (club_now()::date + interval '6 months')::date, v_p.id
    where not exists (select 1 from class_packs where payment_id = v_p.id) and (v_p.meta ->> 'classes') is not null;
    return;
  end if;
  if v_p.service <> 'plan' then return; end if;
  if v_p.meta ->> 'kind' = 'upgrade' then
    update plans set total = greatest(total, (v_p.meta ->> 'classes')::int)
    where rider_id = (v_p.meta ->> 'riderId')::uuid and month = v_p.meta ->> 'month';
  else
    update plans set paid = true where rider_id = (v_p.meta ->> 'riderId')::uuid and month = v_p.meta ->> 'month';
  end if;
end $$;

create or replace function release_booking(v_b bookings) returns void
language plpgsql security definer set search_path = public as $$
begin
  if v_b.kind = 'plan' then
    update plans set used = greatest(used - 1, 0) where rider_id = v_b.rider_id and v_b.date between starts_on and ends_on;
  elsif v_b.kind = 'pack' then
    update class_packs set used = greatest(used - 1, 0) where id = v_b.pack_id;
  elsif v_b.payment_id is not null then
    delete from payments where id = v_b.payment_id and status = 'pending' and coalesce(receipt_status, '') <> 'review';
  end if;
end $$;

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
grant execute on function web_enroll(jsonb) to anon;
revoke execute on function admin_add_pack(uuid, int) from anon;
