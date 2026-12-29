# Place library and posters in the film - implementation

- Brushes moved to `studio/scenes/brushes.ts`; new scenes in `europe.ts`, `asia.ts`,
  `world.ts` and `cities.ts` next to it. `placeScenes.ts` keeps the first ones and the lists.
- A city is matched by distance from its centre (`cityOf`), because airports carry the
  name of the suburb they stand in. It falls back to the country's poster.
- The film shows a poster after landing. A place logged only as the way home is shown
  before take-off. The owner's own stop photo wins over the poster.
- The film stays within 45 s: posters take time from the flights, down to half pace.
- More than 8 chips become one row to swipe, so the share screen still fits.
- To add a place: draw it on the 1000-wide stage and add it to the list in its file.
