# STEP-93: Blog illustrations

Ivana generates each image with Gemini from `docs/blog-illustrations.md`, one at a time, and uploads it to the chat. Claude crops it, saves it as WebP (2400 px wide plus 1200 px), and places it.

## Do
- **Covers**: one per post, replacing the soft club photos at full width (`posts.js` → `cover`). The club photo stays as the card image if it looks better there.
- **Tack diagram** (Equipo del caballo): the full-tack side view, with **numbered points drawn in code** (not in the image), each linked to a short label. Hover or tap a number to highlight it.
- **Inline images** in the posts, each placed where its section is, with an alt text and a caption.
- An image that is generated, not a photo, is labelled in its caption: "Ilustración".

## Check
- Sharp at 1440 and 2× screens; page weight stays reasonable (lazy loading below the fold).
- `check:seo` (alt texts, sizes).
