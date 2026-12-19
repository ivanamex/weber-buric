-- A grant inherited from PUBLIC survives a revoke from anon alone. Preserve
-- the authenticated entry points and their existing checks inside each RPC.
do $$
declare
  routine regprocedure;
begin
  for routine in
    select oid::regprocedure from pg_proc
    where pronamespace = 'public'::regnamespace
      and proname in ('add_admin', 'remove_admin', 'list_admins', 'set_consents_required',
        'save_consent_document', 'set_consent_document_active', 'sign_consent')
  loop
    execute format('revoke execute on function %s from public, anon', routine);
    execute format('grant execute on function %s to authenticated', routine);
  end loop;
end $$;

-- Only the booking trigger needs to check a rider by ID.
revoke execute on function public.consents_missing(uuid), public.bookings_need_consents()
  from public, anon, authenticated;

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
