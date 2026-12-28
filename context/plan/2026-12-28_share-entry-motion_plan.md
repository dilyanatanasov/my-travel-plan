# New look for sharing, adding flights on the map, plane motion: plan

Research: `context/research/2026-12-28_entry-motion-share_research.md`. Confirmed by the owner on 2026-12-28 from the prototype page ("go with this, I agree"), teal planet and background included.

Built in parallel, one branch each, merged into `feat/share-redesign` for the owner's local test. No deploy without an explicit go.

## 1. Posters and film (`feat/share-redesign`)
- `features/share/studio/types.ts` is the contract. `buildStory` counts (on top of the travel book's `buildBook`), `painter` draws the globe, `posters` and `film` draw pictures, `encodeFilm` makes the file.
- Posters: Orbit (default), Contrails, Collection, Departures, One trip; 4:5 and 9:16; by year or all time.
- Film: 9:16, whole planet, one flight at a time, then every route with totals. Long years feature a selection; totals always cover everything.
- Export frame by frame (WebCodecs through mediabunny, loaded on demand); live recording stays as the fallback.
- Trips keep the boarding pass as a second style, and stop photos appear in the film. The two old trip films and the unused ShareMenu go.
- Future trips are plans: never counted, never drawn.

## 2. Adding on the map (`feat/map-entry`)
- An Add button on the map; tap stops, or type "Sofia to Rome, Aug 2025, return"; "Again" repeats a past trip. The current form stays for everything else.

## 3. Plane motion and globe (`feat/globe-motion`)
- Take-off, climb, shadow, landing, on the flat map and the globe. WebGL globe surface at full detail, with today's globe as the fallback.

## Permissions
No new endpoints. Everything uses the signed-in user's existing, server-checked ones. Nothing new becomes public; posters and films are made in the browser.
