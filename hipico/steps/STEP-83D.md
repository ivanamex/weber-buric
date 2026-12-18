# STEP-83D: Nico in Equipo

Nico runs the club's café. He goes in Equipo on the website and in the app, after the instructors and before the caballerangos.

- Photo: `public/img/team/club/nico.webp` (900×1200, from Ivana's photo of him riding).
- Migration `20261220_nico.sql`: an `instructors` row if missing, `role = 'staff'`, `public = true`, `sort = 5`, photo above.
  - Title: "Café del club" / "Club café".
  - Line: "Gracias a él nadie se queda con hambre ni con sed. Su café es donde el club se junta a platicar." / "Thanks to him, nobody goes hungry or thirsty. His café is where the club gathers to talk."
- Website (`site/ClubProfiles.jsx`): staff with a photo show in Equipo (order: owner, instructors, staff, grooms). "Conócelo" for Nico. No "Agenda una clase" button on his sheet.
- Don't use the word "feliz" (the footer slogan has it).
