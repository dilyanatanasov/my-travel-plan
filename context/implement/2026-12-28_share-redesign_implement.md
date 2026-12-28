# Posters and film: implementation log

Plan: `context/plan/2026-12-28_share-entry-motion_plan.md`, part 1. Branch `feat/share-redesign`.

## Done
- `features/share/studio/`: story counting, globe painter, five posters, the film, the exporter, and the shared views. SharePanel and TripShareDialog are thin screens on top.
- Share tab: Poster or Film, by year or all time, Post (4:5) or Story (9:16). Trip dialog: Poster, Pass, Film.
- The film plays at once and is built meanwhile. A 9-second film: ready about 3 s after opening on a laptop, 8.5 s with the CPU slowed 4 times. Without WebCodecs it records live on request.
- Link previews use the 4:5 poster, made smaller when it passes the server's 1 MB limit.
- Removed: the Warm, Ink, Editorial and old Story cards, both old trip films, ShareMenu, whole-map PNG and video export.

## Decisions
- A year leaves home out of the country count; All time matches the map's own count.
- Countries wholly on the visible side are projected by hand; d3 only handles those the horizon cuts. That took the slowed-CPU case from 24 s to 8.5 s.

## Not tested
A real phone, Safari, a real share sheet, stop photos in a film inside the app.
