-- Ivana, 17 Dec: Suri and Lucy's line on their horse sheet (only where none was written yet).
update horses set
  bio_es = 'Las mejores maestras del club: con ellas todos aprendimos a montar. Pacientes, tranquilas y siempre estables.',
  bio_en = 'The best teachers in the club: every one of us learned to ride with them. Patient, calm and always steady.'
where name in ('Suri', 'Lucy') and coalesce(bio_es, '') = '';
