# STEP-91: Blog contents: show where you are

Ivana: in "En este artículo", the reader must see which section they're in.

## Do
- Scroll-spy on the post's h2/h3. The current section's link in the contents rail is marked:
  - **ink colour**;
  - a 3 px **mustard bar** on its left;
  - `aria-current="location"`.
- Pick the section whose heading has passed 30% of the screen height.
- Clicking a link scrolls smoothly (instantly with reduced motion), lands under the menu, and marks that link at once.
- Phones: the folded contents box shows the current section's name next to "En este artículo".

## Check
Scroll a post top to bottom at 1440 px: the mark follows every section; at 390 px the folded label updates.
