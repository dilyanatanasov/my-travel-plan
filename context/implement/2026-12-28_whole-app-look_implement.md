# Whole-app look and land/sea motion - implementation log

Date: 2026-12-28. Branch `feat/poster-screens`, local only. Plan: `context/plan/2026-12-28_whole-app-look_plan.md`.

## Motion
- Each vehicle has its own pace (`travelEase`), a readable size and, for ferries, a wake. Shared by the flat map, globe and film.
- Short trips are framed closer on the globe, the flat map and in the film. "Watch it on the map" also moves the flat map.
- A trip that does not come back is named after its last stop, not its farthest one.

## Colour
- Teal is the accent in both themes; orange means visited and Add flight.
- One planet palette for the flat map, globe, shared map and duel (`theme/mapColors.ts`).
- Header, tab bar and rail share the `.app-nav` token scope: deep teal in both themes, cream active tab.
- Dark theme neutrals are teal-tinted instead of brown. The Book keeps its paper and leather.

## Screens
Sign-in family, Countries, Journeys, Settings, Where to next, Find dates, Daily, Play, Duel, shared map, legal pages, toasts and empty states all use the shared type, buttons and colours.

## Deviation from the first idea
The flat map was going to keep its old colours. Next to teal navigation they clashed, so it now matches the globe.

## Checked
- Phone size in light and dark for every screen; desktop for the map with Journeys open and sign-in.
- Shared map and duel with sample data, land trip with sample data.
- Film export from a production build under the live security policy.
- Replay frame times at 4x CPU slowdown: flat 8.3 ms median, globe 8.6 ms median.

## Not checked
- A real phone, Safari, and the phone keyboard.
- Milestone messages on screen; the globe fallback for browsers without WebGL.
- App icon and favicon are still the older brown.
