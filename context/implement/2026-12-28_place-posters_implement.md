# Place posters and share fixes - implementation log

Date: 2026-12-28. Plan: `context/plan/2026-12-28_place-posters_plan.md`.

- **Year stories.** Marking a country used to save the day it was tapped as the visit date. `features/visits/visitDate.ts` reads such a stamp as "no date"; stored rows are untouched, and a date set on the country card replaces it. Used by the year stories, the Countries list and the country card.
- **Share screens.** `ShareFrame` sizes the picture to the screen; the page around it says how much it needs in `--share-chrome`.
- **Statistics.** One trail with a planet for each time around the Earth, and the distance left to the next.
- **Routes inside the picture.** `faceAll` turns the globe to show the most stops, `keepInside` pulls back until every visible route is in the frame. Used by the globe and trip posters; the Overview picture uses `keepInside`.
- **Places.** `placeScenes.ts` draws 15 countries (Portugal, Germany, Bulgaria, Japan, Italy, France, Spain, Greece, England, Turkey, United States, Thailand, Switzerland, Netherlands, Egypt) and 6 regions. `places.ts` offers those the story has been to. In Share they are the "Places" design; in a trip they sit next to "Route". To add a country, add a scene keyed by its alpha-3 code.
- **City names.** Posters and the film use `placeName`, so Athens is Athens and not Spata-Artemida.
- **Flat map.** Each leg draws its own trail (`buildTrail`), which spreads behind planes in mixed trips too and stays lit after landing. The running white dashes are gone.
