-- Website round 2 (Equipo y caballos): coats from the club's notes, Ro's title. Safe to run twice; only fills empty coats.
update horses h set coat = v.coat
from (values
  ('Suri', 'Alazán'), ('Pacífico', 'Alazán'), ('Cristiano', 'Alazán'), ('Capish', 'Alazán'), ('Finidi', 'Alazán'),
  ('Alexander', 'Castaño'), ('Churrito', 'Castaño'), ('Dante', 'Castaño'), ('Cassandra', 'Castaño'), ('Duquesa', 'Castaño'),
  ('Monty', 'Castaño'), ('Rio', 'Castaño'), ('Ginto', 'Castaño oscuro'), ('Fabian', 'Castaño oscuro'), ('Nylah', 'Castaño oscuro'),
  ('Alaska', 'Tordo'), ('Ibalak', 'Tordo'), ('H', 'Tordo rodado'), ('Holy Moly', 'Ruano'),
  ('Libertador', 'Negro'), ('Rosa Negra', 'Negra'),
  ('Ziva', 'Pinto alazán'), ('Luminous', 'Pinto alazán'), ('Vainilla', 'Pinto'), ('Tucán', 'Pinto tobiano'), ('Tucan', 'Pinto tobiano')
) as v(name, coat)
where h.name = v.name and coalesce(h.coat, '') = '';

update instructors set
  title_es = 'Instructor de salto', title_en = 'Show jumping instructor',
  tagline_es = 'Si quieres saltar más alto, es con él.', tagline_en = 'If you want to jump higher, he''s your coach.'
where name = 'Ro' and title_es = 'Instructor principal';
