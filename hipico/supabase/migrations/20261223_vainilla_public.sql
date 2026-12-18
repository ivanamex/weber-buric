-- Ivana, 17 Dec: the Vainilla photo (with Zara, her daughter) may be public. Luminous stays app only.
create or replace function horse_public_defaults() returns trigger
language plpgsql set search_path = public as $$
begin
  new.public := coalesce(new.public, true);
  if tg_op = 'UPDATE' and new.photos_public is not distinct from old.photos_public then
    new.photos_public := array(select coalesce(old.photos_public[array_position(old.photos, p)], true)
      from unnest(new.photos) p);
  else
    new.photos_public := array(select coalesce(new.photos_public[i], true)
      from generate_subscripts(new.photos, 1) i);
  end if;
  for i in 1..coalesce(cardinality(new.photos),0) loop
    if new.photos[i] in ('/img/horses/club/luminous-1.webp','/img/horses/club/luminous-2.webp') then
      new.photos_public[i] := false;
    end if;
  end loop;
  return new;
end $$;

update horses set photos_public = array(select true from unnest(photos))
where name = 'Vainilla' and photos = array['/img/horses/club/vainilla-1.webp'];
