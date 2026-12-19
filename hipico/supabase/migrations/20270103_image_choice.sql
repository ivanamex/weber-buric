-- An absent answer is SQL NULL. A signed image release requires an explicit yes or no.
create or replace function sign_consent(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_admin    boolean := is_admin();
  v_rider    riders;
  v_doc      consent_documents;
  v_lang     text := case when p->>'lang' = 'en' then 'en' else 'es' end;
  v_name     text := left(regexp_replace(btrim(coalesce(p->>'signer_name', '')), '\s+', ' ', 'g'), 120);
  v_rel      text := coalesce(p->>'relation', '');
  v_sig      text := coalesce(p->>'signature', '');
  v_id_path  text := nullif(btrim(coalesce(p->>'id_path', '')), '');
  v_answers  jsonb := case when jsonb_typeof(p->'answers') = 'object' then p->'answers' else '{}'::jsonb end;
  v_headers  json;
  v_id       uuid;
begin
  select * into v_rider from riders where id = (p->>'rider')::uuid;
  if not found then return json_build_object('ok', false, 'code', 'notFound'); end if;
  if not v_admin and v_rider.family_id is distinct from my_family_id() then
    return json_build_object('ok', false, 'code', 'forbidden');
  end if;
  select * into v_doc from consent_documents
  where id = p->>'document' and active order by version desc limit 1;
  if not found or v_doc.version <> coalesce((p->>'version')::int, -1)
     or v_doc.version <> (select max(version) from consent_documents where id = v_doc.id) then
    return json_build_object('ok', false, 'code', 'consentOutdated');
  end if;
  if length(v_name) < 5 or position(' ' in v_name) = 0 then return json_build_object('ok', false, 'code', 'consentName'); end if;
  if v_rel not in ('self', 'mother', 'father', 'guardian') then return json_build_object('ok', false, 'code', 'consentRelation'); end if;
  if v_doc.scope = 'rider' and v_rel = 'self' and v_rider.age is not null and v_rider.age < 18 then
    return json_build_object('ok', false, 'code', 'consentMinor');
  end if;
  if v_sig !~ '^data:image/png;base64,' or length(v_sig) < 400 or length(v_sig) > 400000 then
    return json_build_object('ok', false, 'code', 'consentSignature');
  end if;
  if v_id_path is null or split_part(v_id_path, '/', 1) <> v_rider.family_id::text then
    return json_build_object('ok', false, 'code', 'consentId');
  end if;
  if v_doc.id = 'ficha' and (coalesce(btrim(v_answers->'contact1'->>'name'), '') = '' or length(regexp_replace(coalesce(v_answers->'contact1'->>'phone', ''), '\D', '', 'g')) < 8) then
    return json_build_object('ok', false, 'code', 'consentContact');
  end if;
  if v_doc.id = 'imagen' and jsonb_typeof(v_answers->'allow') is distinct from 'boolean' then
    return json_build_object('ok', false, 'code', 'consentChoice');
  end if;
  begin v_headers := nullif(current_setting('request.headers', true), '')::json; exception when others then v_headers := null; end;

  insert into consent_signatures (family_id, rider_id, document_id, version, lang, text_hash, signer_name, signer_relation,
                                  signature, id_path, answers, method, email, ip, user_agent)
  values (v_rider.family_id, case when v_doc.scope = 'family' then null else v_rider.id end, v_doc.id, v_doc.version, v_lang,
          encode(sha256(convert_to(case when v_lang = 'en' then v_doc.body_en else v_doc.body_es end, 'UTF8')), 'hex'),
          v_name, v_rel, v_sig, v_id_path, v_answers, case when v_admin then 'club' else 'app' end, nullif(jwt_email(), ''),
          nullif(btrim(split_part(coalesce(nullif(p->>'ip', ''), v_headers->>'x-forwarded-for', ''), ',', 1)), ''),
          left(coalesce(v_headers->>'user-agent', p->>'user_agent', ''), 300))
  returning id into v_id;
  return json_build_object('ok', true, 'id', v_id);
end $$;

revoke execute on function sign_consent(jsonb) from public, anon;
grant execute on function sign_consent(jsonb) to authenticated;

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
