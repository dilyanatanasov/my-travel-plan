import { beforeAll, describe, expect, it } from 'vitest';
import { geoArea, geoContains } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection } from 'geojson';
import atlasText from '../../assets/geo/countries-50m.json?raw';
import { buildGeometry, type GlobeGeometry } from './globeSurface';

/** The real 50m world, so the odd shapes (poles, antimeridian) are in it. */
let features: Feature[];
let world: GlobeGeometry;

beforeAll(async () => {
  const atlas = JSON.parse(atlasText);
  features = (
    feature(atlas, atlas.objects.countries) as unknown as FeatureCollection
  ).features;
  world = await buildGeometry(features, () => Promise.resolve());
}, 20000);

const indexOf = (name: string) =>
  world.countries.findIndex((country) => country.name === name);

describe('the triangulated world', () => {
  it('fills each country with its own area, no holes and no spills', () => {
    const areas = new Array<number>(world.countries.length).fill(0);
    const t = world.triangles;
    for (let i = 0; i < t.length; i += 12) {
      const u = [t[i + 4] - t[i], t[i + 5] - t[i + 1], t[i + 6] - t[i + 2]];
      const v = [t[i + 8] - t[i], t[i + 9] - t[i + 1], t[i + 10] - t[i + 2]];
      areas[t[i + 3]] +=
        Math.hypot(
          u[1] * v[2] - u[2] * v[1],
          u[2] * v[0] - u[0] * v[2],
          u[0] * v[1] - u[1] * v[0],
        ) / 2;
    }
    for (const name of ['Bulgaria', 'Russia', 'Antarctica', 'South Africa', 'Fiji', 'Scotland']) {
      const i = indexOf(name);
      expect(i, name).toBeGreaterThanOrEqual(0);
      const real = geoArea(features[i] as never);
      expect(areas[i] / real, name).toBeGreaterThan(0.98);
      expect(areas[i] / real, name).toBeLessThan(1.02);
    }
  });

  it('keeps every point on the sphere', () => {
    for (let i = 0; i < world.triangles.length; i += 4000) {
      const [x, y, z] = world.triangles.slice(i - (i % 4), i - (i % 4) + 3);
      expect(Math.hypot(x, y, z)).toBeCloseTo(1, 5);
    }
  });
});

describe('countryAt', () => {
  it('finds the country under a tap', () => {
    expect(world.countryAt(23.3, 42.7)?.iso).toBe('BGR');
    expect(world.countryAt(-3.2, 55.9)?.iso).toBe('SCT');
    expect(world.countryAt(28.2, -29.5)?.iso).toBe('LSO');
    expect(world.countryAt(178, 66.5)?.iso).toBe('RUS');
    expect(world.countryAt(-175, 66.5)?.iso).toBe('RUS');
    expect(world.countryAt(-30, 40)).toBeNull();
  });

  it('agrees with d3 across the globe', () => {
    let differences = 0;
    let checked = 0;
    for (let lon = -177; lon < 180; lon += 13)
      for (let lat = -77; lat < 80; lat += 9) {
        const ours = world.countryAt(lon, lat)?.name ?? null;
        const d3 = features.find((item) => geoContains(item as never, [lon, lat]));
        checked += 1;
        if (ours !== ((d3?.properties?.name as string) ?? null)) differences += 1;
      }
    // Only a long straight border may differ: d3 bows it, the atlas does not.
    expect(differences / checked).toBeLessThan(0.005);
  }, 20000);
});
