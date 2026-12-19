create or replace function save_consent_document(p jsonb) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_id      text := lower(regexp_replace(btrim(coalesce(p->>'id', '')), '[^a-z0-9]+', '-', 'g'));
  v_prev    consent_documents;
  v_title   text := left(btrim(coalesce(p->>'title_es', '')), 160);
  v_body    text := btrim(coalesce(p->>'body_es', ''));
  v_title_en text := nullif(left(btrim(coalesce(p->>'title_en', '')), 160), '');
  v_body_en text := nullif(btrim(coalesce(p->>'body_en', '')), '');
  v_scope   text := coalesce(nullif(p->>'scope', ''), 'rider');
  v_version integer;
begin
  if not is_admin() then return json_build_object('ok', false, 'code', 'forbidden'); end if;
  if length(v_title) < 3 or length(v_body) < 20 then return json_build_object('ok', false, 'code', 'docText'); end if;
  if v_scope not in ('rider', 'family') then v_scope := 'rider'; end if;
  if v_id = '' or v_id = '-' then
    v_id := left(lower(regexp_replace(translate(v_title, 'áéíóúüñÁÉÍÓÚÜÑ', 'aeiouunAEIOUUN'), '[^a-zA-Z0-9]+', '-', 'g')), 40);
    v_id := btrim(v_id, '-');
    if exists (select 1 from consent_documents where id = v_id) then v_id := v_id || '-' || to_char(now(), 'YYMMDDHH24MI'); end if;
  end if;
  select * into v_prev from consent_documents where id = v_id order by version desc limit 1;
  v_version := coalesce(v_prev.version, 0) + 1;
  -- The ficha médica and the uso de imagen keep their own fields; their scope can't change.
  if v_id in ('responsiva', 'ficha', 'imagen') then v_scope := 'rider'; end if;
  if found and v_prev.body_es = v_body and v_prev.title_es = v_title
     and v_prev.title_en = coalesce(v_title_en, v_title) and v_prev.body_en = coalesce(v_body_en, v_body)
     and v_prev.scope = v_scope and v_prev.required = coalesce((p->>'required')::boolean, v_prev.required) then
    return json_build_object('ok', true, 'id', v_id, 'version', v_prev.version, 'unchanged', true);
  end if;
  insert into consent_documents (id, version, scope, required, renew_months, title_es, body_es, title_en, body_en, active)
  values (v_id, v_version, v_scope, coalesce((p->>'required')::boolean, v_prev.required, true),
          coalesce((p->>'renew_months')::int, v_prev.renew_months, 0),
          v_title, v_body, coalesce(v_title_en, v_title), coalesce(v_body_en, v_body), coalesce(v_prev.active, true));
  return json_build_object('ok', true, 'id', v_id, 'version', v_version);
end $$;

revoke execute on function save_consent_document(jsonb) from public, anon;
grant execute on function save_consent_document(jsonb) to authenticated;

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
