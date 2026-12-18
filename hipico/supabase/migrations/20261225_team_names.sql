-- STEP-83H: Mara without surname; Nati joins the instructors. Safe to run twice.
update instructors set name = 'Mara' where name = 'Mara Wills';
insert into instructors (name, role, title_es, title_en, tagline_es, tagline_en, photo, sort, public)
select 'Nati', 'instructor', 'Instructora', 'Instructor',
  'Joven, pero ya es una amazona estelar: compite y gana.', 'Young, but already a stellar rider: she competes and wins.',
  '/img/team/club/nati.webp', 3, true
where not exists (select 1 from instructors where lower(trim(name)) = 'nati');
