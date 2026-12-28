import PosterCanvas, { type Scene } from '../poster/PosterCanvas';
import {
  drawDot,
  drawGlobe,
  drawRoute,
  drawTraveller,
  INK_TEAL,
  lift,
  routeOf,
  TEAL_GLOBE,
  type Camera,
} from '../share/studio/painter';
import type { StoryLeg, StoryPlace } from '../share/studio/types';

const place = (name: string, lon: number, lat: number): StoryPlace => ({
  name,
  code: null,
  lon,
  lat,
  iso3: null,
});

/** An example trail, the same for everyone: nobody is signed in yet. */
const LISBON = place('Lisbon', -9.1, 38.7);
const SOFIA = place('Sofia', 23.3, 42.7);
const TBILISI = place('Tbilisi', 44.8, 41.7);
const LEGS: StoryLeg[] = [
  { id: -1, mode: 'flight', km: 2700, from: LISBON, to: SOFIA },
  { id: -2, mode: 'flight', km: 1750, from: SOFIA, to: TBILISI },
];
const LIT = new Map(['PRT', 'BGR', 'GEO', 'ITA', 'GRC'].map((iso) => [iso, 1]));

const draw: Scene = (g, w, h, world) => {
  const R = Math.max(w * 0.62, 300);
  const cam: Camera = { x: w / 2, y: Math.max(h * 0.28, 236) + R, R, lon: 18, lat: 20 };
  g.clearRect(0, 0, w, h);
  drawGlobe(g, cam, { ...TEAL_GLOBE, lineWidth: 0.6 }, world.fine, LIT, world.centreOf);
  const routes = LEGS.map((leg) => routeOf(leg));
  routes.forEach((route) => drawRoute(g, cam, route, { color: '#fff6e6', width: 2.4, shadow: '#1d1208' }));
  for (const spot of [LISBON, SOFIA, TBILISI]) {
    const at = lift(cam, spot.lon, spot.lat);
    if (at.seen) drawDot(g, at.x, at.y, 4, INK_TEAL, '#fff6e6');
  }
  drawTraveller(g, cam, routes[0], 0.55, 34, INK_TEAL);
};

/** The planet behind the sign-in screens. */
function AuthPlanet() {
  return <PosterCanvas draw={draw} className="absolute inset-0 w-full h-full" />;
}

export default AuthPlanet;
