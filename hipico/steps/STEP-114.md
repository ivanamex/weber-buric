# STEP-114 · Home Visítanos: panel and map side by side

Asked by Ivana (19 Dec): the map loaded under the panel, so Google's place card and the pin sat in odd places.

## What
- The details panel (unchanged content) and the map form one card: panel on the left (380–460 px, rounded left corners), the map filling the rest (rounded right corners, at least 600 px tall, same height as the panel). The map is no longer a full-width background under the panel.
- Phones: the panel on top, the map under it (340 px), one rounded card.
- Markup: the map moved inside `.svisit2__inner` after the panel (OnePage.jsx `Visit`). CSS: the old absolute layout (map as a background under the panel) replaced.
