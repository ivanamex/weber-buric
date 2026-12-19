-- STEP-96: where each lead came from (first touch: utm_*, gclid, landing page, referrer) on contact messages and
-- families that enrol on the website; contact messages keep the visitor's language (es, en, fr, ru).
alter table contact_messages add column if not exists source jsonb;
alter table families add column if not exists source jsonb;

create or replace function send_contact_message(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_name    text := left(btrim(coalesce(p->>'name', '')), 120);
  v_phone   text := nullif(left(btrim(coalesce(p->>'phone', '')), 40), '');
  v_email   text := nullif(lower(left(btrim(coalesce(p->>'email', '')), 160)), '');
  v_channel text := coalesce(nullif(p->>'channel', ''), 'whatsapp');
  v_message text := left(btrim(coalesce(p->>'message', '')), 2000);
  v_ip      text;
  v_id      uuid;
  v_recent  integer;
  v_source  jsonb;
  v_k       text;
begin
  if coalesce(p->>'website', '') <> '' then return json_build_object('ok', true); end if; -- a bot filled the hidden field
  if v_name = '' then return json_build_object('ok', false, 'code', 'missing'); end if;
  if v_phone is null and v_email is null then return json_build_object('ok', false, 'code', 'contactRequired'); end if;
  if v_email is not null and v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    return json_build_object('ok', false, 'code', 'badEmail');
  end if;
  if v_phone is not null and length(regexp_replace(v_phone, '\D', '', 'g')) < 8 then
    return json_build_object('ok', false, 'code', 'badPhone');
  end if;
  if v_channel not in ('whatsapp', 'email') then v_channel := 'whatsapp'; end if;
  if v_channel = 'whatsapp' and v_phone is null then v_channel := 'email'; end if;
  if v_channel = 'email' and v_email is null then v_channel := 'whatsapp'; end if;

  -- The sender's address: given by the server function, else the one the API gateway forwards.
  v_ip := nullif(p->>'ip', '');
  if v_ip is null then
    begin
      v_ip := split_part(nullif(current_setting('request.headers', true), '')::json->>'x-forwarded-for', ',', 1);
    exception when others then v_ip := null;
    end;
  end if;
  v_ip := nullif(btrim(v_ip), '');

  select count(*) into v_recent from contact_messages
  where created_at > now() - interval '1 hour'
    and ((v_ip is not null and ip = v_ip) or (v_phone is not null and phone = v_phone) or (v_email is not null and email = v_email));
  if v_recent >= 5 then return json_build_object('ok', false, 'code', 'tooMany'); end if;

  -- STEP-96: the visit's first touch, known keys only, short plain text.
  if jsonb_typeof(p->'source') = 'object' then
    v_source := '{}'::jsonb;
    foreach v_k in array array['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid','landing_page','referrer'] loop
      if jsonb_typeof(p->'source'->v_k) = 'string' and btrim(p->'source'->>v_k) <> '' then
        v_source := v_source || jsonb_build_object(v_k, left(btrim(p->'source'->>v_k), 300));
      end if;
    end loop;
    if v_source = '{}'::jsonb then v_source := null; end if;
  end if;

  insert into contact_messages (name, phone, email, channel, service, message, page, lang, ip, source)
  values (v_name, v_phone, v_email, v_channel, nullif(left(btrim(coalesce(p->>'service', '')), 60), ''), v_message,
          nullif(left(coalesce(p->>'page', ''), 200), ''), case when p->>'lang' in ('en', 'fr', 'ru') then p->>'lang' else 'es' end, v_ip, v_source)
  returning id into v_id;
  return json_build_object('ok', true, 'id', v_id);
end $$;
grant execute on function send_contact_message(jsonb) to anon;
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
