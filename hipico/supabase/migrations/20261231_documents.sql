-- STEP-103: Documentos. Management edits the documents families sign (each save = a new version; signed versions never
-- change), adds new ones (per rider or per family, required or optional), pauses them; and keeps the club's own files
-- (contracts, paper cartas responsivas, insurance, permits…) in a private bucket.

-- ───────── Documents to sign: management writes through functions ─────────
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
  if found and v_prev.body_es = v_body and v_prev.title_es = v_title and coalesce(v_prev.body_en, '') = coalesce(v_body_en, v_prev.body_en, '')
     and v_prev.scope = v_scope and v_prev.required = coalesce((p->>'required')::boolean, v_prev.required) then
    return json_build_object('ok', true, 'id', v_id, 'version', v_prev.version, 'unchanged', true);
  end if;
  insert into consent_documents (id, version, scope, required, renew_months, title_es, body_es, title_en, body_en, active)
  values (v_id, v_version, v_scope, coalesce((p->>'required')::boolean, v_prev.required, true),
          coalesce((p->>'renew_months')::int, v_prev.renew_months, 0),
          v_title, v_body, coalesce(v_title_en, v_title), coalesce(v_body_en, v_body), coalesce(v_prev.active, true));
  return json_build_object('ok', true, 'id', v_id, 'version', v_version);
end $$;

create or replace function set_consent_document_active(p_id text, p_on boolean) returns json
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then return json_build_object('ok', false, 'code', 'forbidden'); end if;
  update consent_documents set active = p_on where id = p_id;
  return json_build_object('ok', found);
end $$;

-- ───────── What a rider still has to sign, now with family-wide documents ─────────
create or replace function consents_missing(p_rider uuid) returns text[]
language sql stable security definer set search_path = public as $$
  with r as (select id, family_id from riders where id = p_rider),
  cur as (
    select d.* from consent_documents d
    where d.active and d.required
      and d.version = (select max(version) from consent_documents x where x.id = d.id))
  select coalesce(array_agg(cur.id order by cur.id), '{}')
  from cur, r
  where not exists (
    select 1 from consent_signatures s
    where s.document_id = cur.id and s.version = cur.version
      and (case when cur.scope = 'family' then s.family_id = r.family_id else s.rider_id = r.id end)
      and (cur.renew_months = 0 or s.signed_at > now() - make_interval(months => cur.renew_months)))
$$;

-- sign_consent: a family-wide document is stored once for the family (no rider). Same checks otherwise.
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
  if v_doc.id = 'imagen' and jsonb_typeof(v_answers->'allow') <> 'boolean' then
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

-- ───────── The club's files ─────────
create table if not exists club_files (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  category    text not null default 'other' check (category in ('contract', 'paper_consent', 'insurance', 'permit', 'rules', 'other')),
  family_id   uuid references families (id) on delete set null,
  horse_id    uuid references horses (id) on delete set null,
  doc_date    date,
  expires_on  date,
  notes       text,
  path        text not null,
  file_name   text,
  mime        text,
  size_bytes  integer,
  uploaded_at timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table club_files enable row level security;
drop policy if exists club_files_admin on club_files;
create policy club_files_admin on club_files for all to authenticated using (is_admin()) with check (is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('club-docs', 'club-docs', false, 26214400,
        array['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif',
              'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists club_docs_admin on storage.objects;
create policy club_docs_admin on storage.objects for all to authenticated
using (bucket_id = 'club-docs' and public.is_admin()) with check (bucket_id = 'club-docs' and public.is_admin());

revoke execute on function save_consent_document(jsonb) from anon;
revoke execute on function set_consent_document_active(text, boolean) from anon;
revoke execute on function sign_consent(jsonb) from anon;
revoke execute on function consents_missing(uuid) from anon;
grant execute on function save_consent_document(jsonb) to authenticated;
grant execute on function set_consent_document_active(text, boolean) to authenticated;
grant execute on function sign_consent(jsonb) to authenticated;
grant execute on function consents_missing(uuid) to authenticated;
