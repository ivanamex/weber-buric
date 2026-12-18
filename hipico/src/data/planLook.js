// How each monthly plan looks on its card (website and app): its own accent color, a pictogram and one short fact.
// No "Mejor precio por clase" (Ivana, 17 Dec): the 12-class plan is Mara's "Más popular" and comes preselected.
const LOOK = {
  4: { color: 'slate', icon: 'horseshoe', fact: 'start' },
  8: { color: 'sage', icon: 'rosette', fact: 'steady' },
  12: { color: 'mustard', icon: 'trophy', fact: 'popular' },
}
export const planLook = (classes) => LOOK[classes] || { color: 'sage', icon: 'horseshoe', fact: null }

/** The plan the club pushes (preselected, "Más popular"): 12 classes when the club offers it, else the largest. */
export function bestValue(plans) {
  if (!plans?.length) return null
  return plans.some((p) => p.classes === 12) ? 12 : Math.max(...plans.map((p) => p.classes))
}

/** The fact line's key (under `planCard.`) for a plan. */
export const planFact = (classes) => planLook(classes).fact
