# Globe and plane motion - implementation

Plan section 3 of the share, entry and motion redesign.

## Smoother globe
- `globeSurface.ts` (lazy chunk) triangulates the 50m world with earcut and draws ocean, countries, borders and graticule in WebGL2. `GlobeSurfaceCanvas.tsx` feeds it the theme palette and visit colours.
- Routes, markers, labels and planes stay SVG on top. One transparent disc takes country presses; `countryAt` says which country was hit.
- The SVG globe draws until WebGL is ready, and comes back if WebGL is missing, fails or loses its context.
- Tap, hold and right-click logic moved to `useCountryPress.ts`, shared by both globes and the flat map.
- Markers now stay visible while spinning. Wheel zoom is one redraw per frame.
- Ocean and country colours are the theme's own; only the atmosphere is teal.

## Plane motion
- `flightMotion.ts` holds the shared motion: ease, climb, contrail layers, arrival ring.
- Flights ease out and in, climb off a ground shadow and leave a trail that widens with age. Each landing opens a teal ring and the stop stays lit.
- Land and sea legs keep constant speed, on the ground.
- Leg and replay durations are unchanged, so order, pauses and audio are too. Only the looping selected journey gains a short rest at its destination.
- Reduced motion on the globe: replay cuts from landing to landing on the same clock; a selected journey shows its route without a plane.

## Deviations
- The flat arc now always bows up the screen instead of by direction. A repeated airport pair is drawn higher so out-and-back stays readable.
- Antarctica's ring is closed over the pole before triangulating.
- The switch to WebGL waits for the SVG layer to report country centroids.
