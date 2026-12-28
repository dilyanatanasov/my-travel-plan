import { geoDistance } from 'd3-geo';
import { bestView, spreadOf } from '../../components/TravelMap/globeUtils';
import {
  body,
  clamp,
  drawDot,
  drawGlobe,
  drawPlane,
  drawRoute,
  drawTraveller,
  INK_TEAL,
  keepInside,
  lift,
  lonLat,
  PLUM_GLOBE,
  TEAL_GLOBE,
  uniquePlaces,
  uniqueRoutes,
  type Camera,
} from '../share/studio/painter';
import type { ShareStory, StoryLeg } from '../share/studio/types';
import type { Scene } from './PosterCanvas';

const DEG = 180 / Math.PI;
/** Past this a small picture is a ball of string. */
const MAX_ROUTES = 60;

const litBy = (isos: readonly string[]) => new Map(isos.map((iso) => [iso, 1]));

/** The planet rising behind the headline count, facing where you have been. */
export const heroScene =
  (story: ShareStory): Scene =>
  (g, w, h, world) => {
    const legs = story.trips.flatMap((trip) => trip.legs);
    const places = uniquePlaces(legs);
    const seen = places.length
      ? places.map(lonLat)
      : story.lit.flatMap((iso) => {
          const centre = world.centreOf(iso);
          return centre ? [centre] : [];
        });
    const view = seen.length ? bestView(seen) : { lon: 14, lat: 40 };
    const routes = uniqueRoutes(legs)
      .sort((a, b) => b.span - a.span)
      .slice(0, MAX_ROUTES);
    const rising: Camera = {
      x: w * 0.6,
      y: h * 1.02,
      R: Math.min(w * 0.6, h * 0.61),
      lon: view.lon,
      // Only the top half shows, so look below the places to raise them.
      lat: clamp(view.lat - 22, -60, 40),
    };
    // The planet may run off the picture, its routes may not.
    const cam = keepInside(rising, routes, { left: 14, top: h * 0.3, right: w - 14, bottom: h * 3 });
    g.clearRect(0, 0, w, h);
    drawGlobe(g, cam, { ...TEAL_GLOBE, lineWidth: 0.6 }, world.fine, litBy(story.lit), world.centreOf);
    const width = routes.length > 20 ? 1.2 : 1.8;
    routes.forEach((route) =>
      drawRoute(g, cam, route, { color: '#fff6e6', width, shadow: '#1d1208' }),
    );
    const near = routes.length > 20 ? 2 : 3;
    places.forEach((place) => {
      const at = lift(cam, place.lon, place.lat);
      if (at.seen) drawDot(g, at.x, at.y, near, INK_TEAL, '#fff6e6');
    });
    const flown = routes.find(({ leg, at }) => {
      const q = at(0.45);
      const p = lift(cam, q.lon, q.lat, q.alt);
      return leg.mode === 'flight' && p.seen && p.x > 20 && p.x < w - 20 && p.y < h - 20;
    });
    if (flown) drawTraveller(g, cam, flown, 0.45, 28, INK_TEAL);
  };

/** One trip, or one leg, over the curve of a plum planet. */
export const tripScene =
  (legs: StoryLeg[], lit: readonly string[], o: { crown: number; sun?: boolean }): Scene =>
  (g, w, h, world) => {
    g.clearRect(0, 0, w, h);
    if (legs.length === 0) return;
    const places = uniquePlaces(legs);
    const { center, reachDeg } = spreadOf(places.map(lonLat));
    const reach = Math.max(reachDeg, 1) / DEG;
    const crown = o.crown;
    /** Where the middle of the trip should sit. */
    const focus = crown + (h - crown) * 0.42;
    const R = clamp((w * 0.35) / Math.sin(Math.min(reach, 1.5)), w * 0.56, 1000);
    const tilt = Math.asin(clamp((R - (focus - crown)) / R, 0, 0.9));
    const cam: Camera = {
      x: w / 2,
      y: crown + R,
      R,
      lon: center[0],
      lat: center[1] - tilt * DEG,
    };
    if (o.sun) drawDot(g, w - 62, crown + 4, 38, '#e8552d');
    drawGlobe(
      g,
      cam,
      { ...PLUM_GLOBE, lineWidth: 0.6 },
      world.fine,
      litBy(lit),
      world.centreOf,
    );
    const longest = Math.max(...legs.map((leg) => geoDistance(lonLat(leg.from), lonLat(leg.to))));
    const routes = uniqueRoutes(legs, clamp(longest * 0.24, 0.015, 0.26));
    const width = clamp((longest * R) / 40, 2, 3.2);
    routes.forEach((route) => drawRoute(g, cam, route, { color: '#fff', width, shadow: '#2c0a1d' }));
    places.forEach((place) => {
      const at = lift(cam, place.lon, place.lat);
      if (at.seen) drawDot(g, at.x, at.y, width * 1.6, PLUM_GLOBE.sea, '#fff');
    });
    const main = routes.reduce((a, b) => (b.span > a.span ? b : a));
    drawTraveller(g, cam, main, 0.54, clamp(longest * R * 0.36, 16, 40), PLUM_GLOBE.sea);
  };

/** Distance flown as one trail round and round the Earth, a mark for every time around. */
export const lapsScene =
  (laps: number): Scene =>
  (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const goal = Math.floor(laps) + 1;
    const [left, right, y] = [4, w - 26, 34];
    const at = (n: number) => left + ((right - left) * n) / goal;
    const here = Math.max(at(laps), left + 18);

    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 3;
    g.setLineDash([0.1, 9]);
    g.beginPath();
    g.moveTo(here + 24, y);
    g.lineTo(right, y);
    g.stroke();
    g.setLineDash([]);
    const trail = g.createLinearGradient(left, 0, here, 0);
    trail.addColorStop(0, 'rgba(255,255,255,.25)');
    trail.addColorStop(1, '#fff');
    g.fillStyle = trail;
    g.beginPath();
    g.moveTo(left, y - 6);
    g.lineTo(here, y - 2);
    g.lineTo(here, y + 2);
    g.lineTo(left, y + 6);
    g.fill();

    // A small planet for every time around; far travellers get every 2nd, 5th...
    const step = [1, 2, 5, 10, 20, 50, 100].find((n) => goal / n <= 6) ?? Math.ceil(goal / 6);
    g.textAlign = 'center';
    g.font = body(14, 700);
    const marks = Array.from({ length: goal }, (_, i) => i + 1).filter(
      (n) => n === goal || (n % step === 0 && goal - n >= step * 0.8),
    );
    for (const n of marks) {
      const x = at(n);
      const done = n <= laps;
      if (Math.abs(x - here) > 26 || !done) {
        drawDot(g, x, y, 11, done ? '#fff' : '#2b6da5', '#fff');
        if (done) {
          g.strokeStyle = '#2b6da5';
          g.lineWidth = 1.5;
          g.beginPath();
          g.ellipse(x, y, 4.5, 11, 0, 0, Math.PI * 2);
          g.moveTo(x - 11, y);
          g.lineTo(x + 11, y);
          g.stroke();
        }
      }
      g.fillStyle = done ? '#fff' : 'rgba(255,255,255,.75)';
      g.fillText(n === 1 ? 'Once' : n === 2 ? 'Twice' : `${n} times`, clamp(x, 24, w - 26), y + 36);
    }
    g.textAlign = 'left';
    drawPlane(g, here + 8, y, 0, 34, '#fff', '#2b6da5');
  };
