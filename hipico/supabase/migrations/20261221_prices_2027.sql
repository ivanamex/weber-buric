-- STEP-83E: Mara's 2027 prices (data/prices-2027.md). Charges already created keep their amount.
insert into prices (key, amount, label) values
  ('class_trial', 250, 'Clase muestra'),
  ('class_single', 950, 'Clase suelta'),
  ('class_extra', 950, 'Clase adicional'),
  ('class_intro', 1250, 'Experiencia de iniciación (1 hora)'),
  ('class_private', 1600, 'Clase privada (1 hora)'),
  ('plan_4', 3200, 'Plan 4 clases / mes'),
  ('plan_8', 5500, 'Plan 8 clases / mes'),
  ('plan_12', 7900, 'Plan 12 clases / mes'),
  ('enrollment_yearly', 2500, 'Inscripción anual'),
  ('pack_5', 4500, 'Paquete de 5 clases'),
  ('pack_10', 8500, 'Paquete de 10 clases'),
  ('pack_15', 12000, 'Paquete de 15 clases'),
  ('pack_20', 15000, 'Paquete de 20 clases'),
  ('rent_partial', 10500, 'Renta parcial / mes'),
  ('rent_half', 13500, 'Media renta / mes')
on conflict (key) do update set amount = excluded.amount, label = excluded.label;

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
