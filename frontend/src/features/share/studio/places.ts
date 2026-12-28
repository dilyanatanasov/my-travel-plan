import { body, clamp, display, drawPlane, drawText, skyGradient } from './painter';
import { COUNTRY_SCENES, REGION_SCENES, type PlaceScene } from './placeScenes';
import type { Sheet } from './posters';
import type { ShareStory } from './types';

/** A place in this story that has a poster of its own. */
export interface StoryPlaceScene {
  /** Alpha-3 for a country, the name for a region. */
  id: string;
  name: string;
  scene: PlaceScene;
  /** The story's countries it stands for. */
  isos: ReadonlySet<string>;
  countries: string[];
}

/** Countries with a drawing, most landings first, then the regions. */
export function placesOf(story: ShareStory): StoryPlaceScene[] {
  const landings = new Map<string, number>();
  for (const { to } of story.trips.flatMap((trip) => trip.legs)) {
    if (to.iso3) landings.set(to.iso3, (landings.get(to.iso3) ?? 0) + 1);
  }
  const countries = story.countries
    .flatMap(({ iso3, name }) => {
      const scene = COUNTRY_SCENES[iso3];
      return scene ? [{ id: iso3 as string, name, scene, isos: new Set([iso3 as string]), countries: [name] }] : [];
    })
    .sort((a, b) => (landings.get(b.id) ?? 0) - (landings.get(a.id) ?? 0));
  const regions = Object.entries(REGION_SCENES)
    .flatMap(([name, scene]) => {
      const inside = story.countries.filter((c) => c.continent === name);
      return inside.length > 0
        ? [{ id: name, name, scene, isos: new Set(inside.map((c) => c.iso3 as string)), countries: inside.map((c) => c.name) }]
        : [];
    })
    .sort((a, b) => b.countries.length - a.countries.length);
  return [...countries, ...regions];
}

/** As many names as fit on one line, then how many are left out. */
function listed(g: CanvasRenderingContext2D, names: string[], size: number, max: number): string {
  g.font = body(size);
  for (let n = names.length; n > 1; n--) {
    const left = names.length - n;
    const text = names.slice(0, n).join(', ') + (left > 0 ? ` and ${left} more` : '');
    if (g.measureText(text).width <= max) return text;
  }
  return names.length > 1 ? `${names[0]} and ${names.length - 1} more` : (names[0] ?? '');
}

const EDGE = 40;

/** A framed travel poster: the place, its name, and where in it you were. */
export function drawPlace({ g, W, H, top, foot }: Sheet, story: ShareStory, place: StoryPlaceScene) {
  const { scene } = place;
  const inner = W - EDGE * 2;
  const bandTop = foot - 250;
  g.fillStyle = scene.band;
  g.fillRect(0, 0, W, H);

  g.save();
  g.beginPath();
  g.rect(EDGE, EDGE, inner, bandTop - EDGE);
  g.clip();
  g.translate(EDGE, EDGE);
  skyGradient(g, inner, bandTop - EDGE, scene.sky);
  // The stage is 1000 wide and stands on the band.
  g.scale(inner / 1000, inner / 1000);
  g.translate(0, (bandTop - EDGE) / (inner / 1000) - 1000);
  scene.paint(g);
  g.restore();

  // One plane, its whole trail inside the frame.
  const y = EDGE + 120 + top;
  const [x0, x1] = [EDGE + 60, EDGE + inner * 0.44];
  const at = (t: number) => [x0 + (x1 - x0) * t, y + 34 - 60 * t * t] as const;
  const trail = g.createLinearGradient(x0, 0, x1, 0);
  trail.addColorStop(0, 'rgba(255,255,255,0)');
  trail.addColorStop(1, scene.trail);
  g.strokeStyle = trail;
  g.lineWidth = 9;
  g.beginPath();
  for (let i = 0; i <= 30; i++) g.lineTo(...at(i / 30));
  g.stroke();
  const [ax, ay] = at(0.95);
  const [bx, by] = at(1);
  drawPlane(g, bx + 18, by - 5, Math.atan2(by - ay, bx - ax), 76, scene.trail);

  const middle = { align: 'center' as const, max: inner - 60 };
  drawText(g, place.name, W / 2, bandTop + 124, clamp(1500 / place.name.length, 96, 150), scene.ink, {
    ...middle,
    face: display,
  });
  const cities = [
    ...new Set(
      story.trips
        .flatMap((trip) => trip.legs.flatMap((leg) => [leg.to, leg.from]))
        .filter((stop) => stop.iso3 && place.isos.has(stop.iso3))
        .map((stop) => stop.name),
    ),
  ];
  // A region lists its countries, a country the cities in it.
  const names = place.id === place.name || cities.length === 0 ? place.countries : cities;
  const same = names.length === 1 && names[0] === place.name;
  if (!same) drawText(g, listed(g, names, 36, inner - 80), W / 2, bandTop + 196, 36, scene.ink, middle);
  g.save();
  g.globalAlpha = 0.85;
  const when = story.kind === 'year' ? story.title.replace(/\D/g, '') : story.kind === 'trip' ? story.period : '';
  drawText(g, [when, 'mycontrail.com'].filter(Boolean).join('  ·  '), W / 2, bandTop + (same ? 200 : 242), 30, scene.ink, middle);
  g.restore();
}
