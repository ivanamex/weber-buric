-- STEP-92: French and Russian for the club's own texts (team and horses), and public_site() returns them.
alter table instructors add column if not exists title_fr text, add column if not exists title_ru text, add column if not exists tagline_fr text, add column if not exists tagline_ru text, add column if not exists bio_fr text, add column if not exists bio_ru text;
alter table horses add column if not exists bio_fr text, add column if not exists bio_ru text;
update instructors set title_fr = coalesce(title_fr, 'Monitrice'), title_ru = coalesce(title_ru, 'Тренер'), tagline_fr = coalesce(tagline_fr, 'Exigeante sur la piste, c''est pour ça que vos bases tiennent ; son sourire arrive quand vous faites bien.'), tagline_ru = coalesce(tagline_ru, 'Строгая на манеже — поэтому основы у вас крепкие; её улыбка появляется, когда у вас получается.') where name = 'Emi';
update instructors set title_fr = coalesce(title_fr, 'Moniteur de saut d''obstacles'), title_ru = coalesce(title_ru, 'Тренер по конкуру'), tagline_fr = coalesce(tagline_fr, 'Si vous voulez sauter plus haut, c''est avec lui.'), tagline_ru = coalesce(tagline_ru, 'Хотите прыгать выше — вам к нему.') where name = 'Ro';
update instructors set title_fr = coalesce(title_fr, 'Café du club'), title_ru = coalesce(title_ru, 'Кафе клуба'), tagline_fr = coalesce(tagline_fr, 'Grâce à lui, personne n''a faim ni soif. Son café, c''est là où le club se retrouve pour discuter.'), tagline_ru = coalesce(tagline_ru, 'Благодаря ему никто не остаётся голодным или без воды. Его кафе — место, где клуб собирается поговорить.') where name = 'Nico';
update instructors set title_fr = coalesce(title_fr, 'Fondatrice · Hípico Riviera Maya'), title_ru = coalesce(title_ru, 'Основательница · Hípico Riviera Maya'), tagline_fr = coalesce(tagline_fr, 'La grande cavalière du club : elle concourt, monte sur le podium et vous donne envie d''y arriver.'), tagline_ru = coalesce(tagline_ru, 'Главная всадница клуба: выступает, поднимается на пьедестал и заражает желанием дойти до него.') where name = 'Mara';
update instructors set title_fr = coalesce(title_fr, 'Monitrice'), title_ru = coalesce(title_ru, 'Тренер'), tagline_fr = coalesce(tagline_fr, 'Jeune, mais déjà une cavalière brillante : elle concourt et elle gagne.'), tagline_ru = coalesce(tagline_ru, 'Молодая, но уже звёздная всадница: выступает и побеждает.') where name = 'Nati';
update instructors set title_fr = coalesce(title_fr, 'Palefrenier'), title_ru = coalesce(title_ru, 'Конюх') where title_es = 'Caballerango';
update instructors set title_fr = coalesce(title_fr, 'Entretien'), title_ru = coalesce(title_ru, 'Обслуживание') where title_es = 'Mantenimiento';
update horses set bio_fr = coalesce(bio_fr, 'L''une des meilleures maîtresses du club : c''est avec elle que nous avons appris à monter. Patiente, noble et toujours calme ; enfants et adultes l''adorent.'), bio_ru = coalesce(bio_ru, 'Одна из лучших наставниц клуба: с ней мы научились ездить верхом. Терпеливая, благородная и всегда спокойная; её любят и дети, и взрослые.') where name = 'Suri';
update horses set bio_fr = coalesce(bio_fr, 'Une maîtresse patiente et noble : avec elle, beaucoup d''enfants et d''adultes ont fait leurs premiers pas à cheval. Calme et affectueuse, tout le monde l''aime.'), bio_ru = coalesce(bio_ru, 'Терпеливая и благородная наставница: с ней многие дети и взрослые впервые сели в седло. Спокойная и ласковая, её все любят.') where name = 'Lucy';

create or replace function public_site() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'staff', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', id, 'name', name, 'role', role, 'titleEs', title_es, 'titleEn', title_en,
        'taglineEs', tagline_es, 'taglineEn', tagline_en, 'bioEs', bio_es, 'bioEn', bio_en,
        'titleFr', title_fr, 'titleRu', title_ru, 'taglineFr', tagline_fr, 'taglineRu', tagline_ru, 'bioFr', bio_fr, 'bioRu', bio_ru,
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
        'sex', sex, 'bioEs', bio_es, 'bioEn', bio_en, 'bioFr', bio_fr, 'bioRu', bio_ru) order by name)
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
