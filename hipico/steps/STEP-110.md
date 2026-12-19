# STEP-110: real photos for 13 horses (data only)

Ivana (19 Dec): Yannick's stable photos, matched by the name plate shot before each set; at most 3 per horse, the best (face or a clean full body), near-duplicates dropped; date stamp cropped. Ivana confirmed Elías, Mad Hatter, Chula and Edward by sending the photos herself.

- Renames (board names were misread): Eek → **Equinox**, Diggy → **Biggy**, Eduard → **Edward**. Inox stays (another horse).
- Photos (`public/img/horses/club/<slug>-N.webp`, 1200 px WebP, public): Equinox 3, Edward 3, Caetano 2, Elías 2, Biggy, Cometa, Cubana, Dolly, Darry's, Cacao, Mad Hatter, Chula 1 each.
- Migration `20270102_horse_photos.sql`: renames (where the old name still exists) and sets photos only on horses that still have none (never overwrites the club's uploads). Same in `src/data/realHorses.js` and `data/horses.md`.
- Not used: four photos with no name plate (unknown horses), Antares and Floki (plate only).
- Cacao: Ivana's photo (dark bay with a star, halter) replaces the saddled bay, which was another horse.
- Landscape photos recut to the card's 3:4 around the head (Chula, Darry's, Dolly, Caetano 2): the card crops the centre, which cut the face.
