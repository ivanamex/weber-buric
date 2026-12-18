-- STEP-83D: Nico, the club's café, in Equipo.
insert into instructors (name, role, title_es, title_en, tagline_es, tagline_en, photo, sort, public)
select 'Nico', 'staff', 'Café del club', 'Club café',
  'Gracias a él nadie se queda con hambre ni con sed. Su café es donde el club se junta a platicar.',
  'Thanks to him, nobody goes hungry or thirsty. His café is where the club gathers to talk.',
  '/img/team/club/nico.webp', 5, true
where not exists (select 1 from instructors where lower(trim(name)) = 'nico');
