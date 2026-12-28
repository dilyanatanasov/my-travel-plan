# Poster look for the globe, Overview and Statistics

Plan: `context/plan/2026-12-28_poster-screens_plan.md`. Branch `feat/poster-screens`, on top of
`feat/share-redesign` (which already holds map entry and globe motion).

## Done
- **Globe:** one palette in both themes (`GLOBE_COLORS`, given to every layer through
  `MapColorsOverride`), teal sky, resting routes that rise over their shadow, up to four planes on
  the longest routes (`GlobeIdlePlanes`), phone footer with the count and Add flight.
- **Opening view:** the side of the planet with most of your places (`bestView`).
- **Facing a route:** `journeyFraming` turns and zooms only when a route is out of sight or too
  short to see. On a phone the planet moves above the Add flight sheet.
- **Overview:** `features/poster/` (`PosterCanvas`, `TripPoster`, `scenes`), sharing the painter
  with the share posters.
- **Statistics:** one block per story; `YearBlock` replaces the bar chart, `CountryShapes` the chips.
- **Leg order:** `flights.service` sorts legs by `legOrder` in `findAll` and `findOne`.
- Selected section is teal in the tab bar and rail; Add flight is orange on both maps.

## Different from the preview
- The globe does not turn on its own: countries are tap targets. Only the planes move.
- On a computer the map key stays where the preview had the big count; Overview has the count.
- Controls the preview left out are all still there.

## Removed
`StatsCard`, `YearBarChart`, `JourneyHighlightCard`.

## Not tested
A real phone, Safari, and a phone keyboard open over the globe.
