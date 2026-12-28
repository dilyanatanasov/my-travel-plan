# Poster look for the globe, Overview and Statistics

Approved by the owner on 2026-12-28 from the clickable preview "myContrail new look".

## Decisions
- Bold where people look or celebrate (globe, Overview, Statistics); calm where they work
  (flat map, forms, lists, search, settings).
- Teal is the planet and the selected state. Orange is visited countries and Add flight.
  Yellow, red and plum appear in statistics, trips and posters only.
- Map status colours keep their meaning on both maps.
- Every control and number of today's screens stays: top bar, zoom, replay, map switch,
  Back to map, transit, territories, airports, home link, next trip, overland and sea totals.

## Work
1. Globe: own palette (theme/mapColors), teal sky, raised routes, planes on idle routes,
   phone footer with the big count, orange Add flight on both maps.
2. Overview: count over the globe, next and last trip as posters, continents.
3. Statistics: one colour block per story, two columns on a computer.
4. The globe turns to face a chosen or typed route that is not fully in view.
5. Journeys return their legs in flown order from the API.

## Reuse
Pictures come from features/share/studio/painter, so app and posters cannot drift apart.

## Permissions
No new endpoints or data. Journeys stay scoped to the signed-in user, as today.
