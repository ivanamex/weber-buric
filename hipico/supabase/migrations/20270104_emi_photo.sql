-- STEP-116: Emi's profile photo (riding, with a pinto pony) replaces the face-paint portrait.
-- Only when the old photo is still set, so a photo Mara changes in the panel is never overwritten.
update instructors set photo = '/img/team/club/emi-2.webp'
 where name = 'Emi' and photo = '/img/team/club/emi.webp';
