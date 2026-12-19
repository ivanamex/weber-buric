-- STEP-110: board names misread (Eek, Diggy, Eduard) and real photos for 13 horses. Safe to run twice.
update horses set name = 'Equinox' where name = 'Eek' and not exists (select 1 from horses where name = 'Equinox');
update horses set name = 'Biggy' where name = 'Diggy' and not exists (select 1 from horses where name = 'Biggy');
update horses set name = 'Edward' where name = 'Eduard' and not exists (select 1 from horses where name = 'Edward');

update horses h set photos = v.photos
from (values
  ('Equinox',    array['/img/horses/club/equinox-1.webp','/img/horses/club/equinox-2.webp','/img/horses/club/equinox-3.webp']),
  ('Edward',     array['/img/horses/club/edward-1.webp','/img/horses/club/edward-2.webp','/img/horses/club/edward-3.webp']),
  ('Caetano',    array['/img/horses/club/caetano-1.webp','/img/horses/club/caetano-2.webp']),
  ('Elias',      array['/img/horses/club/elias-1.webp','/img/horses/club/elias-2.webp']),
  ('Biggy',      array['/img/horses/club/biggy-1.webp']),
  ('Cometa',     array['/img/horses/club/cometa-1.webp']),
  ('Cubana',     array['/img/horses/club/cubana-1.webp']),
  ('Dolly',      array['/img/horses/club/dolly-1.webp']),
  ('Darry''s',   array['/img/horses/club/darrys-1.webp']),
  ('Cacao',      array['/img/horses/club/cacao-1.webp']),
  ('Mad Hatter', array['/img/horses/club/mad-hatter-1.webp']),
  ('Chula',      array['/img/horses/club/chula-1.webp'])
) as v(name, photos)
where h.name = v.name and coalesce(cardinality(h.photos), 0) = 0;
