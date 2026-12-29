export type Ctx = CanvasRenderingContext2D;
export type Point = readonly [number, number];

/**
 * Travel-poster scenes, one per place. Every scene is drawn on a stage 1000
 * wide whose ground ends at y = 1000; the sky goes up as far as the poster
 * needs, so the same drawing serves a feed post and a story.
 */
export interface PlaceScene {
  /** Top to bottom. */
  sky: readonly string[];
  /** The plane and its trail. */
  trail: string;
  /** The band with the name, and what is written on it. */
  band: string;
  ink: string;
  paint: (g: Ctx) => void;
}

export const shape = (g: Ctx, color: string, points: readonly Point[]) => {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y));
  g.closePath();
  g.fill();
};
export const box = (g: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};
export const disc = (g: Ctx, color: string, x: number, y: number, r: number, squash = 1) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
  g.fill();
};
export const dome = (g: Ctx, color: string, x: number, y: number, r: number, squash = 1) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, r, r * squash, 0, Math.PI, 0);
  g.fill();
};
export const line = (g: Ctx, color: string, width: number, points: readonly Point[]) => {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y));
  g.stroke();
};
/** Rolling ground: a smooth line through the points, filled to the bottom. */
export const ground = (g: Ctx, color: string, points: readonly Point[]) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 1002);
  g.lineTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    const end = i === points.length - 2;
    g.quadraticCurveTo(x, y, end ? nx : (x + nx) / 2, end ? ny : (y + ny) / 2);
  }
  g.lineTo(1000, 1002);
  g.fill();
};
/** A sun in rings, each a little fainter. */
export const sun = (g: Ctx, color: string, x: number, y: number, r: number) => {
  g.save();
  for (const [scale, alpha] of [[1.7, 0.14], [1.34, 0.22], [1, 1]]) {
    g.globalAlpha = alpha;
    disc(g, color, x, y, r * scale);
  }
  g.restore();
};
export const cloud = (g: Ctx, color: string, x: number, y: number, s: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x - 90 * s, y, 180 * s, 26 * s, 13 * s);
  g.roundRect(x - 50 * s, y - 20 * s, 120 * s, 30 * s, 15 * s);
  g.fill();
};
/** Light lying on the water. */
export const glints = (g: Ctx, color: string, x: number, y: number, rows: number, width: number) => {
  for (let i = 0; i < rows; i++) {
    const w = width * (0.35 + 0.65 * Math.abs(Math.sin(i * 2.4 + 1)));
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x - w / 2 + Math.sin(i * 1.7) * 18, y + i * 24, w, 7, 4);
    g.fill();
  }
};
export const cypress = (g: Ctx, color: string, x: number, y: number, h: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - h);
  g.quadraticCurveTo(x + h * 0.17, y - h * 0.3, x + h * 0.06, y);
  g.lineTo(x - h * 0.06, y);
  g.quadraticCurveTo(x - h * 0.17, y - h * 0.3, x, y - h);
  g.fill();
};
export const pine = (g: Ctx, color: string, x: number, y: number, h: number) => {
  box(g, color, x - h * 0.03, y - h * 0.15, h * 0.06, h * 0.16);
  for (const [top, w] of [[1, 0.17], [0.8, 0.25], [0.56, 0.33]]) {
    shape(g, color, [[x, y - h * top], [x + h * w, y - h * (top - 0.42)], [x - h * w, y - h * (top - 0.42)]]);
  }
};
export const palm = (g: Ctx, color: string, x: number, y: number, h: number, lean = 0.2) => {
  const tx = x + h * lean;
  const ty = y - h;
  g.strokeStyle = color;
  g.lineCap = 'round';
  g.lineWidth = h * 0.045;
  g.beginPath();
  g.moveTo(x, y);
  g.quadraticCurveTo(x + h * lean * 0.15, y - h * 0.6, tx, ty);
  g.stroke();
  g.fillStyle = color;
  for (const [dx, dy] of [[0.42, 0.2], [0.44, -0.04], [0.24, -0.22], [-0.24, -0.22], [-0.44, -0.04], [-0.42, 0.2]]) {
    const [ex, ey] = [tx + dx * h, ty + dy * h];
    const [cx, cy] = [tx + dx * h * 0.55, ty + dy * h * 0.4 - h * 0.17];
    g.beginPath();
    g.moveTo(tx, ty);
    g.quadraticCurveTo(cx, cy, ex, ey);
    g.quadraticCurveTo(cx, cy + h * 0.13, tx, ty + h * 0.02);
    g.fill();
  }
};
/** A peak with its lit side, its dark side and a cap of snow. */
export const peak = (g: Ctx, x: number, y: number, w: number, h: number, light: string, dark: string, snow?: string) => {
  shape(g, light, [[x - w / 2, y], [x, y - h], [x + w * 0.08, y]]);
  shape(g, dark, [[x, y - h], [x + w / 2, y], [x + w * 0.06, y], [x - w * 0.03, y - h * 0.5]]);
  if (!snow) return;
  const s = 0.32;
  shape(g, snow, [
    [x, y - h],
    [x + (w / 2) * s, y - h * (1 - s)],
    [x + w * 0.07, y - h * 0.75],
    [x + w * 0.01, y - h * 0.62],
    [x - w * 0.05, y - h * 0.74],
    [x - (w / 2) * s, y - h * (1 - s)],
  ]);
};
export const arch = (g: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - w / 2, y);
  g.lineTo(x - w / 2, y - h + w / 2);
  g.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
  g.lineTo(x + w / 2, y);
  g.fill();
};
export const sail = (g: Ctx, hull: string, canvas: string, x: number, y: number, s: number) => {
  shape(g, canvas, [[x - 4 * s, y - 96 * s], [x - 4 * s, y - 8 * s], [x - 52 * s, y - 8 * s]]);
  shape(g, canvas, [[x + 4 * s, y - 80 * s], [x + 4 * s, y - 8 * s], [x + 38 * s, y - 8 * s]]);
  shape(g, hull, [[x - 56 * s, y], [x + 52 * s, y], [x + 34 * s, y + 20 * s], [x - 40 * s, y + 20 * s]]);
};
export const balloon = (g: Ctx, colors: readonly [string, string], x: number, y: number, r: number) => {
  const envelope = (w: number) => {
    g.beginPath();
    g.moveTo(x - w * 0.24, y + r * 1.22);
    g.bezierCurveTo(x - w * 0.7, y + r * 0.7, x - w, y + r * 0.5, x - w, y);
    g.ellipse(x, y, w, r, 0, Math.PI, 0);
    g.bezierCurveTo(x + w, y + r * 0.5, x + w * 0.7, y + r * 0.7, x + w * 0.24, y + r * 1.22);
    g.fill();
  };
  g.fillStyle = colors[0];
  envelope(r);
  g.fillStyle = colors[1];
  envelope(r * 0.62);
  g.fillStyle = colors[0];
  envelope(r * 0.22);
  line(g, '#4a2a22', r * 0.03, [[x - r * 0.2, y + r * 1.2], [x - r * 0.14, y + r * 1.45]]);
  line(g, '#4a2a22', r * 0.03, [[x + r * 0.2, y + r * 1.2], [x + r * 0.14, y + r * 1.45]]);
  box(g, '#4a2a22', x - r * 0.17, y + r * 1.45, r * 0.34, r * 0.22);
};
/** A grid of windows. */
export const windows = (
  g: Ctx, color: string, x: number, y: number, cols: number, rows: number,
  dx: number, dy: number, w: number, h: number,
) => {
  for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) box(g, color, x + c * dx, y + r * dy, w, h);
};
/** A house front with a pitched roof, standing on y. */
export const gable = (
  g: Ctx, wall: string, roof: string, glass: string, x: number, y: number, w: number, h: number,
) => {
  box(g, wall, x, y - h, w, h);
  shape(g, roof, [[x - 5, y - h + 2], [x + w / 2, y - h - w * 0.55], [x + w + 5, y - h + 2]]);
  const cols = Math.max(2, Math.round(w / 38));
  windows(g, glass, x + w / cols / 2 - 7, y - h + 20, cols, Math.max(1, Math.floor((h - 20) / 50)), w / cols, 50, 14, 24);
};
/** An onion dome sitting on y. */
export const onion = (g: Ctx, color: string, x: number, y: number, r: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - r * 0.62, y);
  g.bezierCurveTo(x - r * 1.5, y - r * 0.8, x - r * 0.35, y - r * 1.35, x, y - r * 2.2);
  g.bezierCurveTo(x + r * 0.35, y - r * 1.35, x + r * 1.5, y - r * 0.8, x + r * 0.62, y);
  g.fill();
};
/** Any outline that needs curves. */
export const path = (g: Ctx, color: string, draw: (g: Ctx) => void) => {
  g.fillStyle = color;
  g.beginPath();
  draw(g);
  g.fill();
};
/** The same drawing, mirrored around x. */
export const mirrored = (g: Ctx, x: number, draw: () => void) => {
  draw();
  g.save();
  g.translate(2 * x, 0);
  g.scale(-1, 1);
  draw();
  g.restore();
};
