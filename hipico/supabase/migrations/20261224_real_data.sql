-- STEP-83F: only real data in the live club (Ivana, 18 Dec). Safe to run twice.
-- Invented instructors and the sample weekly classes they teach.
delete from slots where instructor_id in (select id from instructors where name in ('Mariana López', 'Diego Ramírez', 'Sofía Castillo'));
delete from instructors where name in ('Mariana López', 'Diego Ramírez', 'Sofía Castillo');

-- Ivana's test plans and charges from Sep–Oct 2026 (old prices, never paid). The families Weber and Familia Buric stay.
delete from payments where status = 'pending' and service = 'plan' and created_at < '2026-11-01';
delete from plans where paid = false and used = 0 and ends_on < '2026-12-01';
update riders set plan_classes = null where plan_classes is not null and not exists (select 1 from plans p where p.rider_id = riders.id);

-- The sample summer camp (no real camp yet: the website box shows "Pedir informes").
delete from events where type = 'camp' and start_date = '2027-07-05' and price = 12500;

-- Equipo: Oficina as a role. Horses: weight in kg.
alter table horses add column if not exists weight_kg numeric;
alter table instructors drop constraint if exists instructors_role_check;
alter table instructors add constraint instructors_role_check check (role in ('owner','instructor','groom','staff','office'));
