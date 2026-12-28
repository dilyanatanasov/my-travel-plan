import earcut from 'earcut';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';
import type { GeometryCollection, Topology } from 'topojson-specification';
import { loadWorldAtlas } from '../../lib/worldAtlas';
import { geoToAlpha3 } from './isoCodes';

/**
 * The globe's surface on the graphics card: ocean, countries and borders.
 *
 * The world is cut into triangles once and handed over; after that a new
 * camera is one small matrix, so the full 50m atlas spins at the screen's own
 * rate and nothing has to be simplified while it moves. Routes, markers and
 * labels stay SVG on top, on the same orthographic projection.
 *
 * Loaded on demand. GlobeView keeps the SVG globe wherever this cannot run.
 */

type Rgba = [number, number, number, number];
type Ring = [number, number][];

interface PickPolygon {
  box: [number, number, number, number];
  rings: Ring[];
}

export interface SurfaceCountry {
  name: string | null;
  iso: string | null;
  polygons: PickPolygon[];
}

export interface GlobeGeometry {
  countries: SurfaceCountry[];
  /** x, y, z, country index. */
  triangles: Float32Array;
  /** Segment start xyz, end xyz, country index. */
  borders: Float32Array;
  graticule: Float32Array;
  /** The country at a point, or null over water. */
  countryAt: (lon: number, lat: number) => SurfaceCountry | null;
}

export interface GlobeSkin {
  ocean: string;
  graticule: string;
  graticuleOpacity: number;
  limb: string;
  glow: string;
  glowOpacity: number;
  /** How dark the far edge gets, 0-1. Kept low: fills carry meaning. */
  shade: number;
}

export interface SurfaceView {
  width: number;
  height: number;
  radius: number;
  /** Where the camera looks, [lon, lat]. */
  center: [number, number];
}

const RAD = Math.PI / 180;
/** Longest edge, in degrees, before a chord visibly cuts under the sphere. */
const MAX_EDGE = 5;
/** Yield to the page after this much building, so opening never freezes it. */
const SLICE_MS = 10;

const onSphere = (lon: number, lat: number): [number, number, number] => {
  const c = Math.cos(lat * RAD);
  return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)];
};

const middle = (a: number[], b: number[]): number[] => [
  (a[0] + b[0]) / 2,
  (a[1] + b[1]) / 2,
];

const span = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Split on the longest edge until the triangle hugs the sphere. */
function pushTriangle(
  out: number[],
  a: number[],
  b: number[],
  c: number[],
  index: number,
  depth = 0,
) {
  const ab = span(a, b);
  const bc = span(b, c);
  const ca = span(c, a);
  const longest = Math.max(ab, bc, ca);
  if (longest > MAX_EDGE && depth < 14) {
    if (longest === ab) {
      const m = middle(a, b);
      pushTriangle(out, a, m, c, index, depth + 1);
      pushTriangle(out, m, b, c, index, depth + 1);
    } else if (longest === bc) {
      const m = middle(b, c);
      pushTriangle(out, a, b, m, index, depth + 1);
      pushTriangle(out, a, m, c, index, depth + 1);
    } else {
      const m = middle(c, a);
      pushTriangle(out, a, b, m, index, depth + 1);
      pushTriangle(out, m, b, c, index, depth + 1);
    }
    return;
  }
  for (const p of [a, b, c]) out.push(...onSphere(p[0], p[1]), index);
}

function pushLine(out: number[], a: number[], b: number[], index: number) {
  const steps = Math.max(1, Math.ceil(span(a, b) / MAX_EDGE));
  let from = onSphere(a[0], a[1]);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const to = onSphere(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
    out.push(...from, ...to, index);
    from = to;
  }
}

/** The atlas is cut at the antimeridian and the pole; those are not borders. */
const isSeam = (a: number[], b: number[]) =>
  (Math.abs(a[0]) > 179.99 && Math.abs(b[0]) > 179.99) ||
  (Math.abs(a[1]) > 89.9 && Math.abs(b[1]) > 89.9);

/**
 * Antarctica's coast runs once round the world, stepping from 180 to -180.
 * On a flat sheet that ring has no bottom edge, so take it down to the pole
 * and back up the other side.
 */
function closeOverPole(ring: Ring): Ring {
  return ring.flatMap((point, i): Ring => {
    const before = ring[i - 1];
    if (!before || Math.abs(point[0] - before[0]) <= 180) return [point];
    const side = Math.sign(before[0]) * 180;
    const pole = before[1] < 0 ? -90 : 90;
    return [
      [side, before[1]],
      [side, pole],
      [-side, pole],
      [-side, point[1]],
      point,
    ];
  });
}

export async function buildGeometry(
  features: Feature[],
  pause: () => Promise<void> = () => new Promise((done) => setTimeout(done)),
): Promise<GlobeGeometry> {
  const triangles: number[] = [];
  const borders: number[] = [];
  const countries: SurfaceCountry[] = [];
  let sliceStart = performance.now();

  for (let index = 0; index < features.length; index++) {
    const item = features[index];
    const geometry = item.geometry as Polygon | MultiPolygon | null;
    const shapes = (
      !geometry
        ? []
        : geometry.type === 'Polygon'
          ? [geometry.coordinates]
          : geometry.coordinates
    ) as Ring[][];
    const polygons: PickPolygon[] = [];

    for (const shape of shapes) {
      const rings = shape.map(closeOverPole);
      const flat: number[] = [];
      const holes: number[] = [];
      const box: PickPolygon['box'] = [180, 90, -180, -90];
      rings.forEach((ring, ringIndex) => {
        if (ringIndex > 0) holes.push(flat.length / 2);
        ring.forEach((point, i) => {
          flat.push(point[0], point[1]);
          box[0] = Math.min(box[0], point[0]);
          box[1] = Math.min(box[1], point[1]);
          box[2] = Math.max(box[2], point[0]);
          box[3] = Math.max(box[3], point[1]);
          if (i > 0 && !isSeam(ring[i - 1], point)) {
            pushLine(borders, ring[i - 1], point, index);
          }
        });
      });
      const corner = (i: number) => [flat[i * 2], flat[i * 2 + 1]];
      const cut = earcut(flat, holes);
      for (let i = 0; i < cut.length; i += 3) {
        pushTriangle(
          triangles,
          corner(cut[i]),
          corner(cut[i + 1]),
          corner(cut[i + 2]),
          index,
        );
      }
      polygons.push({ box, rings });
    }

    countries.push({
      name: (item.properties as { name?: string } | null)?.name ?? null,
      iso: geoToAlpha3(item as { id?: string }) ?? null,
      polygons,
    });

    if (performance.now() - sliceStart > SLICE_MS) {
      await pause();
      sliceStart = performance.now();
    }
  }

  const graticule: number[] = [];
  for (let lon = -180; lon < 180; lon += 30)
    pushLine(graticule, [lon, -80], [lon, 80], features.length);
  for (let lat = -60; lat <= 60; lat += 30)
    pushLine(graticule, [-180, lat], [180, lat], features.length);

  return {
    countries,
    triangles: new Float32Array(triangles),
    borders: new Float32Array(borders),
    graticule: new Float32Array(graticule),
    countryAt: (lon, lat) => countryAt(countries, lon, lat),
  };
}

let pending: Promise<GlobeGeometry> | null = null;

/** The triangulated world, built once per page. */
export function loadGlobeGeometry(): Promise<GlobeGeometry> {
  pending ??= loadWorldAtlas()
    .then((atlas) => {
      const topology = atlas as Topology<{ countries: GeometryCollection }>;
      const world = feature(
        topology,
        topology.objects.countries,
      ) as FeatureCollection;
      return buildGeometry(world.features);
    })
    .catch((error) => {
      pending = null;
      throw error;
    });
  return pending;
}

function inRing(ring: Ring, lon: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[j];
    if (y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1)
      inside = !inside;
  }
  return inside;
}

/** Later shapes are drawn on top, so they are asked first. */
function countryAt(
  countries: SurfaceCountry[],
  lon: number,
  lat: number,
): SurfaceCountry | null {
  for (let i = countries.length - 1; i >= 0; i--) {
    for (const { box, rings } of countries[i].polygons) {
      if (lon < box[0] || lat < box[1] || lon > box[2] || lat > box[3]) continue;
      // Even-odd over every ring, so a hole counts as outside.
      if (rings.reduce((hit, ring) => hit !== inRing(ring, lon, lat), false))
        return countries[i];
    }
  }
  return null;
}

export const hexToRgb = (hex: string): [number, number, number] => {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
};

const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 screen;
uniform float radius;
`;
const PLACE = `uniform mat3 turn;
uniform sampler2D palette;
vec4 place(vec3 q) { return vec4(q.xy * radius * 2.0 / screen, 0.0, 1.0); }
`;

const FILL_VERTEX = `${HEAD}${PLACE}
in vec4 point;
flat out vec4 tint;
out float depth;
void main() {
  vec3 q = turn * point.xyz;
  depth = q.z;
  tint = texelFetch(palette, ivec2(int(point.w), 0), 0);
  gl_Position = place(q);
}`;

const LINE_VERTEX = `${HEAD}${PLACE}
in vec3 head;
in vec3 tail;
in float country;
uniform float thickness;
flat out vec4 tint;
out float depth;
void main() {
  vec3 p = turn * head;
  vec3 q = turn * tail;
  vec2 along = q.xy - p.xy;
  float size = length(along);
  vec2 side = size > 0.0 ? vec2(-along.y, along.x) / size : vec2(0.0);
  vec3 here = (gl_VertexID & 1) == 0 ? p : q;
  float edge = gl_VertexID < 2 ? -1.0 : 1.0;
  depth = here.z;
  tint = texelFetch(palette, ivec2(int(country), 1), 0);
  gl_Position = place(here);
  gl_Position.xy += side * edge * thickness / screen;
}`;

/** Land behind the planet has a negative depth and is dropped. */
const TINT_FRAGMENT = `#version 300 es
precision highp float;
flat in vec4 tint;
in float depth;
out vec4 color;
void main() {
  if (depth < 0.0) discard;
  color = vec4(tint.rgb * tint.a, tint.a);
}`;

const DISC_VERTEX = `${HEAD}
out vec2 at;
void main() {
  at = vec2(float((gl_VertexID & 1) * 2 - 1), float((gl_VertexID >> 1) * 2 - 1)) * 1.2;
  gl_Position = vec4(at * radius * 2.0 / screen, 0.0, 1.0);
}`;

const SEA_FRAGMENT = `#version 300 es
precision highp float;
uniform float radius;
uniform vec3 ocean;
uniform vec4 glow;
in vec2 at;
out vec4 color;
void main() {
  float r = length(at);
  float body = clamp((1.0 - r) * radius + 0.5, 0.0, 1.0);
  float halo = r < 1.0 ? 1.0 : pow(clamp(1.0 - (r - 1.0) / 0.13, 0.0, 1.0), 2.0);
  float haze = glow.a * halo * (1.0 - body);
  color = vec4(ocean * body + glow.rgb * haze, body + haze);
}`;

const LIGHT_FRAGMENT = `#version 300 es
precision highp float;
uniform float radius;
uniform float shade;
uniform vec3 limb;
in vec2 at;
out vec4 color;
void main() {
  float r = length(at);
  float body = clamp((1.0 - r) * radius + 0.5, 0.0, 1.0);
  float dark = shade * smoothstep(0.55, 1.45, length(at - vec2(-0.35, 0.4))) * body;
  float ring = clamp(1.5 - abs(1.0 - r) * radius, 0.0, 1.0) * 0.8;
  color = vec4(limb * ring, ring + dark * (1.0 - ring));
}`;

export interface GlobeSurface {
  setSkin: (skin: GlobeSkin) => void;
  /** Bytes, RGBA per country: every fill, then every border. */
  setCountryColors: (fills: Uint8Array, borders: Uint8Array) => void;
  draw: (view: SurfaceView) => void;
  dispose: () => void;
}

/** Null when this browser or machine cannot do it well. */
export function createGlobeSurface(
  canvas: HTMLCanvasElement,
  geometry: GlobeGeometry,
): GlobeSurface | null {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: true,
    depth: false,
    // Software rendering would be slower than the SVG it replaces.
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl) return null;

  const release: (() => void)[] = [];

  const program = (vertex: string, fragment: string, attributes: string[]) => {
    const made = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(type);
      if (!made || !shader) throw new Error('WebGL is not available');
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
      gl.deleteShader(shader);
    }
    attributes.forEach((name, i) => gl.bindAttribLocation(made!, i, name));
    gl.linkProgram(made!);
    if (!gl.getProgramParameter(made!, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(made!) ?? 'Globe shader failed');
    }
    release.push(() => gl.deleteProgram(made));
    const known = new Map<string, WebGLUniformLocation | null>();
    return {
      use: () => gl.useProgram(made),
      at: (name: string) => {
        if (!known.has(name)) known.set(name, gl.getUniformLocation(made!, name));
        return known.get(name) ?? null;
      },
    };
  };

  const layout = (data: Float32Array, sizes: number[], perInstance: boolean) => {
    const array = gl.createVertexArray();
    const buffer = gl.createBuffer();
    const stride = sizes.reduce((sum, size) => sum + size, 0);
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    let offset = 0;
    sizes.forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, stride * 4, offset * 4);
      if (perInstance) gl.vertexAttribDivisor(i, 1);
      offset += size;
    });
    gl.bindVertexArray(null);
    release.push(() => {
      gl.deleteVertexArray(array);
      gl.deleteBuffer(buffer);
    });
    return { array, count: data.length / stride };
  };

  const dispose = () => {
    release.splice(0).forEach((free) => free());
    // Browsers keep only a few live contexts; give this one back now.
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };

  try {
    const fill = program(FILL_VERTEX, TINT_FRAGMENT, ['point']);
    const line = program(LINE_VERTEX, TINT_FRAGMENT, ['head', 'tail', 'country']);
    const sea = program(DISC_VERTEX, SEA_FRAGMENT, []);
    const light = program(DISC_VERTEX, LIGHT_FRAGMENT, []);

    const land = layout(geometry.triangles, [4], false);
    const borders = layout(geometry.borders, [3, 3, 1], true);
    const graticule = layout(geometry.graticule, [3, 3, 1], true);
    const empty = gl.createVertexArray();
    release.push(() => gl.deleteVertexArray(empty));

    // One texel per country plus one for the graticule; fills over borders.
    const total = geometry.countries.length;
    const palette = gl.createTexture();
    release.push(() => gl.deleteTexture(palette));
    gl.bindTexture(gl.TEXTURE_2D, palette);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, total + 1, 2);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const write = (x: number, y: number, count: number, data: Uint8Array) =>
      gl.texSubImage2D(
        gl.TEXTURE_2D, 0, x, y, count, 1, gl.RGBA, gl.UNSIGNED_BYTE, data,
      );
    const unit = (hex: string) =>
      hexToRgb(hex).map((c) => c / 255) as [number, number, number];
    let skin: GlobeSkin | null = null;

    return {
      setSkin(next) {
        skin = next;
        const tint: Rgba = [
          ...hexToRgb(next.graticule),
          Math.round(next.graticuleOpacity * 255),
        ];
        write(total, 1, 1, new Uint8Array(tint));
      },
      setCountryColors(fills, edges) {
        write(0, 0, total, fills);
        write(0, 1, total, edges);
      },
      draw({ width, height, radius, center }) {
        if (!skin || gl.isContextLost()) return;
        const density = Math.min(window.devicePixelRatio || 1, 3);
        const w = Math.max(1, Math.round(width * density));
        const h = Math.max(1, Math.round(height * density));
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        gl.viewport(0, 0, w, h);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        const [lon, lat] = [center[0] * RAD, center[1] * RAD];
        const [sl, cl, sp, cp] = [
          Math.sin(lon), Math.cos(lon), Math.sin(lat), Math.cos(lat),
        ];
        const turn = new Float32Array([
          -sl, -sp * cl, cp * cl, cl, -sp * sl, cp * sl, 0, cp, sp,
        ]);
        const begin = (p: typeof fill, turned: boolean) => {
          p.use();
          gl.uniform2f(p.at('screen'), w, h);
          gl.uniform1f(p.at('radius'), radius * density);
          if (turned) gl.uniformMatrix3fv(p.at('turn'), false, turn);
        };

        begin(sea, false);
        gl.uniform3f(sea.at('ocean'), ...unit(skin.ocean));
        gl.uniform4f(sea.at('glow'), ...unit(skin.glow), skin.glowOpacity);
        gl.bindVertexArray(empty);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

        begin(line, true);
        gl.uniform1f(line.at('thickness'), Math.max(1, 0.5 * density));
        gl.bindVertexArray(graticule.array);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, graticule.count);

        begin(fill, true);
        gl.bindVertexArray(land.array);
        gl.drawArrays(gl.TRIANGLES, 0, land.count);

        begin(line, true);
        gl.uniform1f(line.at('thickness'), Math.max(1, 0.6 * density));
        gl.bindVertexArray(borders.array);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, borders.count);

        begin(light, false);
        gl.uniform1f(light.at('shade'), skin.shade);
        gl.uniform3f(light.at('limb'), ...unit(skin.limb));
        gl.bindVertexArray(empty);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      dispose,
    };
  } catch (error) {
    dispose();
    throw error;
  }
}
