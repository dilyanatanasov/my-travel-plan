import type { Continent } from '../../../components/FlightMap/continentUtils';

type Ctx = CanvasRenderingContext2D;
type Point = readonly [number, number];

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

/* ---------- Brushes ---------- */

const shape = (g: Ctx, color: string, points: readonly Point[]) => {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y));
  g.closePath();
  g.fill();
};
const box = (g: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};
const disc = (g: Ctx, color: string, x: number, y: number, r: number, squash = 1) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, r, r * squash, 0, 0, Math.PI * 2);
  g.fill();
};
const dome = (g: Ctx, color: string, x: number, y: number, r: number, squash = 1) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, r, r * squash, 0, Math.PI, 0);
  g.fill();
};
const line = (g: Ctx, color: string, width: number, points: readonly Point[]) => {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  points.forEach(([x, y]) => g.lineTo(x, y));
  g.stroke();
};
/** Rolling ground: a smooth line through the points, filled to the bottom. */
const ground = (g: Ctx, color: string, points: readonly Point[]) => {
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
const sun = (g: Ctx, color: string, x: number, y: number, r: number) => {
  g.save();
  for (const [scale, alpha] of [[1.7, 0.14], [1.34, 0.22], [1, 1]]) {
    g.globalAlpha = alpha;
    disc(g, color, x, y, r * scale);
  }
  g.restore();
};
const cloud = (g: Ctx, color: string, x: number, y: number, s: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.roundRect(x - 90 * s, y, 180 * s, 26 * s, 13 * s);
  g.roundRect(x - 50 * s, y - 20 * s, 120 * s, 30 * s, 15 * s);
  g.fill();
};
/** Light lying on the water. */
const glints = (g: Ctx, color: string, x: number, y: number, rows: number, width: number) => {
  for (let i = 0; i < rows; i++) {
    const w = width * (0.35 + 0.65 * Math.abs(Math.sin(i * 2.4 + 1)));
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x - w / 2 + Math.sin(i * 1.7) * 18, y + i * 24, w, 7, 4);
    g.fill();
  }
};
const cypress = (g: Ctx, color: string, x: number, y: number, h: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x, y - h);
  g.quadraticCurveTo(x + h * 0.17, y - h * 0.3, x + h * 0.06, y);
  g.lineTo(x - h * 0.06, y);
  g.quadraticCurveTo(x - h * 0.17, y - h * 0.3, x, y - h);
  g.fill();
};
const pine = (g: Ctx, color: string, x: number, y: number, h: number) => {
  box(g, color, x - h * 0.03, y - h * 0.15, h * 0.06, h * 0.16);
  for (const [top, w] of [[1, 0.17], [0.8, 0.25], [0.56, 0.33]]) {
    shape(g, color, [[x, y - h * top], [x + h * w, y - h * (top - 0.42)], [x - h * w, y - h * (top - 0.42)]]);
  }
};
const palm = (g: Ctx, color: string, x: number, y: number, h: number, lean = 0.2) => {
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
const peak = (g: Ctx, x: number, y: number, w: number, h: number, light: string, dark: string, snow?: string) => {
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
const arch = (g: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(x - w / 2, y);
  g.lineTo(x - w / 2, y - h + w / 2);
  g.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
  g.lineTo(x + w / 2, y);
  g.fill();
};
const sail = (g: Ctx, hull: string, canvas: string, x: number, y: number, s: number) => {
  shape(g, canvas, [[x - 4 * s, y - 96 * s], [x - 4 * s, y - 8 * s], [x - 52 * s, y - 8 * s]]);
  shape(g, canvas, [[x + 4 * s, y - 80 * s], [x + 4 * s, y - 8 * s], [x + 38 * s, y - 8 * s]]);
  shape(g, hull, [[x - 56 * s, y], [x + 52 * s, y], [x + 34 * s, y + 20 * s], [x - 40 * s, y + 20 * s]]);
};
const balloon = (g: Ctx, colors: readonly [string, string], x: number, y: number, r: number) => {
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

/* ---------- Countries ---------- */

const japan: PlaceScene = {
  sky: ['#f6b9a6', '#fbdcc0', '#fdeedb'],
  trail: '#fffaf0',
  band: '#fdf3e3',
  ink: '#b3261e',
  paint: (g) => {
    disc(g, '#d8372a', 640, 420, 190);
    g.fillStyle = '#3d5a80';
    g.beginPath();
    g.moveTo(-20, 800);
    g.quadraticCurveTo(300, 690, 420, 400);
    g.lineTo(560, 400);
    g.quadraticCurveTo(690, 690, 1020, 800);
    g.fill();
    g.fillStyle = '#fffaf0';
    g.beginPath();
    g.moveTo(420, 400);
    g.lineTo(560, 400);
    g.quadraticCurveTo(592, 482, 634, 552);
    [[590, 522], [556, 590], [520, 530], [478, 604], [438, 532], [398, 584], [350, 550]].forEach(([x, y]) => g.lineTo(x, y));
    g.quadraticCurveTo(392, 474, 420, 400);
    g.fill();
    cloud(g, '#fdeedb', 190, 640, 1.3);
    cloud(g, '#fdeedb', 850, 600, 1.1);
    ground(g, '#29436a', [[0, 790], [200, 750], [480, 800], [760, 755], [1000, 790]]);
    box(g, '#5f8fa8', 0, 830, 1000, 172);
    glints(g, '#fbdcc0', 610, 850, 6, 250);
    // Torii, standing in the water.
    const red = '#d8372a';
    box(g, red, 232, 640, 30, 290);
    box(g, red, 438, 640, 30, 290);
    box(g, red, 206, 700, 288, 24);
    box(g, red, 338, 650, 24, 56);
    g.fillStyle = '#8f1f18';
    g.beginPath();
    g.moveTo(158, 596);
    g.quadraticCurveTo(350, 640, 542, 596);
    g.lineTo(528, 640);
    g.quadraticCurveTo(350, 664, 172, 640);
    g.fill();
    glints(g, '#8f1f18', 247, 932, 2, 50);
    glints(g, '#8f1f18', 453, 932, 2, 50);
    // Cherry blossom in the corner.
    line(g, '#5b3a35', 16, [[1010, 210], [900, 260], [800, 250], [730, 290]]);
    line(g, '#5b3a35', 9, [[880, 262], [840, 330], [790, 350]]);
    [[900, 240, 40], [830, 232, 34], [760, 270, 32], [724, 296, 24], [960, 214, 44], [850, 318, 30], [796, 350, 26], [930, 292, 28]].forEach(([x, y, r], i) => {
      disc(g, i % 2 ? '#f28c9f' : '#f7b1bd', x, y, r);
      disc(g, '#fde1e4', x - r * 0.2, y - r * 0.2, r * 0.42);
    });
  },
};

const italy: PlaceScene = {
  sky: ['#f08a4b', '#f8b867', '#fde2a8'],
  trail: '#fff6e6',
  band: '#fdf0d8',
  ink: '#4c5a23',
  paint: (g) => {
    sun(g, '#fff1cf', 300, 470, 105);
    ground(g, '#c98a5a', [[0, 640], [180, 560], [420, 630], [700, 540], [1000, 620]]);
    ground(g, '#b8a04a', [[0, 720], [260, 640], [560, 730], [820, 640], [1000, 690]]);
    ground(g, '#8b8f3c', [[0, 800], [300, 770], [560, 670], [800, 720], [1000, 800]]);
    // The house on the hill.
    box(g, '#f4d9ae', 560, 610, 150, 110);
    box(g, '#e2b984', 660, 610, 50, 110);
    shape(g, '#c4512d', [[546, 614], [582, 576], [690, 576], [724, 614]]);
    box(g, '#f4d9ae', 500, 560, 62, 160);
    shape(g, '#c4512d', [[490, 562], [531, 526], [572, 562]]);
    arch(g, '#7a4327', 612, 720, 34, 58);
    [[522, 596], [580, 640], [640, 640], [678, 640]].forEach(([x, y]) => box(g, '#7a4327', x, y, 16, 24));
    [[440, 736, 190], [474, 726, 230], [750, 722, 240], [790, 730, 200], [832, 744, 170]].forEach(([x, y, h]) => cypress(g, '#37451c', x, y, h));
    ground(g, '#6c7a2c', [[0, 830], [240, 790], [520, 860], [800, 800], [1000, 850]]);
    // The white road winding up.
    g.fillStyle = '#fbe6bd';
    g.beginPath();
    g.moveTo(330, 1002);
    g.bezierCurveTo(420, 900, 720, 900, 600, 830);
    g.bezierCurveTo(560, 800, 590, 760, 612, 722);
    g.lineTo(626, 722);
    g.bezierCurveTo(610, 762, 590, 800, 640, 828);
    g.bezierCurveTo(800, 906, 540, 910, 480, 1002);
    g.fill();
    [[60, 1000, 330], [130, 1004, 270], [900, 1004, 340], [960, 1000, 260]].forEach(([x, y, h]) => cypress(g, '#2a3615', x, y, h));
    for (let i = 0; i < 6; i++) disc(g, '#4f5d20', 730 + (i % 3) * 58, 900 + Math.floor(i / 3) * 50, 24, 0.8);
  },
};

const france: PlaceScene = {
  sky: ['#27406f', '#8a6a9c', '#f2a58c', '#fbd3a4'],
  trail: '#ffe9cf',
  band: '#1f3158',
  ink: '#fbd3a4',
  paint: (g) => {
    sun(g, '#ffe2b0', 500, 590, 130);
    const roofs = '#5c4a7c';
    [[0, 730, 150], [140, 760, 120], [250, 715, 110], [640, 725, 130], [760, 755, 110], [860, 705, 150]].forEach(([x, y, w]) => {
      box(g, roofs, x, y, w, 300);
      shape(g, '#4b3b69', [[x, y], [x + 14, y - 44], [x + w - 14, y - 44], [x + w, y]]);
      for (let i = 0; i < 3; i++) box(g, '#fbd3a4', x + 20 + (i * (w - 40)) / 3, y + 26, 12, 26);
    });
    // The tower: four sweeping legs, two decks.
    const iron = '#241c3d';
    g.fillStyle = iron;
    g.beginPath();
    g.moveTo(494, 196);
    g.quadraticCurveTo(480, 640, 316, 900);
    g.lineTo(684, 900);
    g.quadraticCurveTo(520, 640, 506, 196);
    g.fill();
    line(g, iron, 6, [[500, 140], [500, 220]]);
    const glow = '#f2a58c';
    g.fillStyle = glow;
    g.beginPath();
    g.moveTo(410, 900);
    g.arc(500, 880, 90, Math.PI, 0);
    g.lineTo(590, 900);
    g.fill();
    shape(g, glow, [[500, 560], [530, 690], [470, 690]]);
    shape(g, glow, [[500, 360], [510, 520], [490, 520]]);
    box(g, iron, 392, 740, 216, 22);
    box(g, iron, 440, 536, 120, 18);
    line(g, '#5c4a7c', 5, [[402, 800], [430, 770], [388, 830]]);
    ground(g, '#2f4a3c', [[0, 880], [240, 850], [500, 890], [760, 850], [1000, 880]]);
    for (const x of [40, 130, 220, 780, 870, 960]) {
      box(g, '#1c2f27', x - 5, 860, 10, 70);
      disc(g, '#3d6450', x, 846, 48);
      disc(g, '#4d7a61', x - 12, 832, 26);
    }
    shape(g, '#e9c79c', [[450, 900], [550, 900], [660, 1002], [340, 1002]]);
  },
};

const spain: PlaceScene = {
  sky: ['#1e7fa3', '#7cc0c4', '#fbe0a0'],
  trail: '#fffaf0',
  band: '#c43d2a',
  ink: '#ffe7b0',
  paint: (g) => {
    sun(g, '#ffd23f', 770, 420, 100);
    ground(g, '#d98a4e', [[0, 740], [240, 660], [520, 740], [780, 670], [1000, 720]]);
    ground(g, '#c86b35', [[0, 800], [300, 700], [560, 780], [820, 740], [1000, 800]]);
    const mill = (x: number, y: number, s: number, turn: number) => {
      shape(g, '#fff6e6', [[x - 62 * s, y], [x - 48 * s, y - 190 * s], [x + 48 * s, y - 190 * s], [x + 62 * s, y]]);
      shape(g, '#e8d5b7', [[x + 14 * s, y], [x + 14 * s, y - 190 * s], [x + 48 * s, y - 190 * s], [x + 62 * s, y]]);
      shape(g, '#3b2a24', [[x - 58 * s, y - 186 * s], [x, y - 262 * s], [x + 58 * s, y - 186 * s]]);
      arch(g, '#3b6f8c', x - 12 * s, y, 32 * s, 62 * s);
      box(g, '#3b6f8c', x - 22 * s, y - 140 * s, 18 * s, 20 * s);
      g.save();
      g.translate(x, y - 206 * s);
      for (let i = 0; i < 4; i++) {
        g.save();
        g.rotate(turn + (i * Math.PI) / 2);
        box(g, '#3b2a24', -3 * s, -170 * s, 6 * s, 170 * s);
        box(g, '#fff6e6', 3 * s, -166 * s, 32 * s, 128 * s);
        for (let k = 0; k < 4; k++) box(g, '#c43d2a', 3 * s, (-160 + k * 36) * s, 32 * s, 5 * s);
        g.restore();
      }
      disc(g, '#3b2a24', 0, 0, 11 * s);
      g.restore();
    };
    mill(720, 760, 0.7, 0.3);
    mill(300, 800, 1.25, 0.62);
    ground(g, '#a9482a', [[0, 870], [260, 800], [560, 880], [800, 830], [1000, 880]]);
    ground(g, '#e0a63c', [[0, 940], [300, 880], [640, 950], [1000, 900]]);
    for (let i = 0; i < 9; i++) {
      const [x, y] = [560 + i * 52, 940 + ((i * 37) % 44)];
      disc(g, '#ffd23f', x, y, 21);
      disc(g, '#6b3216', x, y, 10);
    }
  },
};

const greece: PlaceScene = {
  sky: ['#2f86c6', '#7fc0e4', '#d8eff5'],
  trail: '#fff',
  band: '#fffdf8',
  ink: '#1c5fa8',
  paint: (g) => {
    sun(g, '#fff4cf', 210, 330, 80);
    ground(g, '#5a8bb8', [[0, 624], [160, 560], [330, 620], [420, 624]]);
    box(g, '#1c6fb0', 0, 622, 1000, 380);
    glints(g, '#7fc0e4', 200, 650, 8, 230);
    sail(g, '#c4512d', '#fff', 330, 720, 0.9);
    const white = '#fffdf8';
    const shade = '#d5e4ee';
    const blue = '#1c5fa8';
    shape(g, '#c9b28f', [[420, 1002], [470, 850], [600, 700], [1000, 560], [1000, 1002]]);
    const house = (x: number, y: number, w: number, h: number) => {
      box(g, white, x, y, w, h);
      box(g, shade, x + w * 0.7, y, w * 0.3, h);
    };
    house(790, 520, 230, 190);
    house(620, 600, 210, 190);
    dome(g, blue, 725, 602, 84);
    dome(g, '#4b8bd0', 706, 590, 42, 0.8);
    line(g, white, 8, [[725, 474], [725, 520]]);
    line(g, white, 8, [[710, 490], [740, 490]]);
    dome(g, blue, 900, 522, 60);
    // Bell wall.
    box(g, white, 520, 560, 96, 250);
    dome(g, white, 568, 562, 48);
    arch(g, '#7fc0e4', 568, 640, 44, 74);
    disc(g, '#c99a3c', 568, 610, 13);
    line(g, white, 7, [[568, 480], [568, 520]]);
    line(g, white, 7, [[555, 494], [581, 494]]);
    house(480, 760, 240, 250);
    house(700, 720, 310, 290);
    arch(g, blue, 580, 1002, 70, 150);
    for (const x of [760, 850]) box(g, blue, x, 790, 34, 54);
    box(g, blue, 510, 810, 30, 46);
    [[690, 870, 44], [735, 900, 52], [670, 930, 46], [780, 945, 50], [715, 975, 60], [640, 985, 38]].forEach(([x, y, r], i) => disc(g, i % 2 ? '#e0408a' : '#c42c74', x, y, r));
  },
};

const england: PlaceScene = {
  sky: ['#6f8fa6', '#b7c4c2', '#f3dfbd'],
  trail: '#fffaf0',
  band: '#1d3049',
  ink: '#f3dfbd',
  paint: (g) => {
    sun(g, '#fff0c9', 270, 480, 90);
    cloud(g, '#e8e4d6', 170, 330, 1.3);
    cloud(g, '#dfe0d5', 860, 300, 1.2);
    const far = '#8fa3aa';
    [[0, 690, 120], [110, 730, 100], [200, 670, 60], [250, 740, 180], [850, 700, 150]].forEach(([x, y, w]) => box(g, far, x, y, w, 300));
    const stone = '#c79a58';
    const dark = '#8c6433';
    // Palace, then the clock tower.
    box(g, stone, 0, 730, 600, 150);
    for (let x = 14; x < 580; x += 44) {
      arch(g, dark, x + 14, 850, 20, 80);
      shape(g, stone, [[x + 4, 732], [x + 14, 690], [x + 24, 732]]);
    }
    box(g, stone, 590, 370, 150, 510);
    box(g, dark, 700, 370, 40, 510);
    for (const x of [612, 644, 676]) box(g, dark, x, 560, 10, 300);
    box(g, stone, 574, 350, 182, 170);
    box(g, dark, 730, 350, 26, 170);
    disc(g, '#1d3049', 660, 434, 66);
    disc(g, '#fffaf0', 660, 434, 56);
    line(g, '#1d3049', 8, [[660, 434], [660, 394]]);
    line(g, '#1d3049', 8, [[660, 434], [690, 448]]);
    shape(g, '#38506b', [[574, 352], [606, 270], [724, 270], [756, 352]]);
    box(g, stone, 614, 232, 102, 42);
    shape(g, '#38506b', [[610, 234], [665, 96], [720, 234]]);
    line(g, '#38506b', 6, [[665, 60], [665, 110]]);
    // Bridge, river and the red bus.
    box(g, '#4d6b7c', 0, 900, 1000, 102);
    box(g, '#ded0b0', 0, 862, 1000, 44);
    for (let x = 90; x < 1000; x += 200) dome(g, '#38506b', x, 1002, 82, 0.95);
    box(g, '#b9a884', 0, 900, 1000, 8);
    g.fillStyle = '#d02c23';
    g.beginPath();
    g.roundRect(170, 736, 250, 126, 14);
    g.fill();
    box(g, '#fff1dc', 170, 792, 250, 8);
    for (let i = 0; i < 5; i++) {
      box(g, '#cfe3e6', 186 + i * 46, 752, 34, 30);
      box(g, '#cfe3e6', 186 + i * 46, 806, 34, 28);
    }
    disc(g, '#1d1d22', 220, 864, 21);
    disc(g, '#1d1d22', 370, 864, 21);
  },
};

const turkey: PlaceScene = {
  sky: ['#5b4b8a', '#e58a7b', '#fbcf9b'],
  trail: '#fff1dc',
  band: '#7a2f3f',
  ink: '#fbcf9b',
  paint: (g) => {
    sun(g, '#fff0c4', 720, 610, 100);
    ground(g, '#c98474', [[0, 720], [200, 660], [460, 710], [760, 670], [1000, 700]]);
    ground(g, '#b86e58', [[0, 790], [320, 740], [600, 790], [1000, 750]]);
    // Fairy chimneys with their dark caps.
    const chimney = (x: number, y: number, h: number) => {
      const w = h * 0.36;
      g.fillStyle = '#f0c79c';
      g.beginPath();
      g.moveTo(x - w / 2, y);
      g.quadraticCurveTo(x - w * 0.28, y - h * 0.5, x - w * 0.16, y - h * 0.8);
      g.lineTo(x + w * 0.16, y - h * 0.8);
      g.quadraticCurveTo(x + w * 0.3, y - h * 0.5, x + w / 2, y);
      g.fill();
      shape(g, '#d79a72', [[x + w * 0.02, y - h * 0.8], [x + w * 0.16, y - h * 0.8], [x + w * 0.3, y - h * 0.45], [x + w / 2, y], [x + w * 0.12, y]]);
      shape(g, '#6d3a35', [[x - w * 0.3, y - h * 0.78], [x, y - h], [x + w * 0.3, y - h * 0.78]]);
      arch(g, '#6d3a35', x - w * 0.08, y - h * 0.28, w * 0.16, h * 0.13);
    };
    chimney(860, 830, 250);
    chimney(120, 840, 230);
    chimney(960, 880, 300);
    chimney(230, 900, 330);
    chimney(760, 900, 280);
    ground(g, '#96483f', [[0, 900], [300, 860], [620, 920], [1000, 860]]);
    balloon(g, ['#e8552d', '#ffd23f'], 430, 390, 130);
    balloon(g, ['#1f6f6b', '#fdf3e3'], 800, 300, 78);
    balloon(g, ['#5a1c38', '#f28c9f'], 170, 480, 62);
    balloon(g, ['#ffd23f', '#e8552d'], 620, 620, 40);
  },
};

const usa: PlaceScene = {
  sky: ['#1f5f86', '#f08a5d', '#fdd28b'],
  trail: '#fff1dc',
  band: '#17374d',
  ink: '#fdd28b',
  paint: (g) => {
    sun(g, '#fff0c4', 500, 610, 120);
    const butte = (x: number, w: number, top: number, light: string, dark: string) => {
      shape(g, light, [[x - w / 2, top], [x + w / 2, top + 8], [x + w * 0.56, 640], [x + w * 0.95, 780], [x - w * 0.95, 780], [x - w * 0.56, 640]]);
      shape(g, dark, [[x + w * 0.16, top + 4], [x + w / 2, top + 8], [x + w * 0.56, 640], [x + w * 0.95, 780], [x + w * 0.3, 780]]);
      for (const f of [-0.3, -0.08]) box(g, dark, x + w * f, top + 30, w * 0.04, 640 - top - 40);
    };
    butte(180, 190, 440, '#c4512d', '#8f3220');
    butte(830, 230, 400, '#c4512d', '#8f3220');
    butte(640, 90, 560, '#d9744a', '#a8482f');
    ground(g, '#d9864f', [[0, 760], [300, 740], [700, 770], [1000, 740]]);
    ground(g, '#b8583a', [[0, 840], [400, 800], [800, 840], [1000, 820]]);
    shape(g, '#3a3540', [[492, 790], [508, 790], [700, 1002], [300, 1002]]);
    [[797, 812, 4], [826, 848, 7], [866, 902, 12], [928, 990, 19]].forEach(([y0, y1, w]) => shape(g, '#ffd23f', [[500 - w / 4, y0], [500 + w / 4, y0], [500 + w / 2, y1], [500 - w / 2, y1]]));
    const cactus = (x: number, y: number, h: number) => {
      const c = '#24513f';
      line(g, c, h * 0.17, [[x, y], [x, y - h]]);
      line(g, c, h * 0.12, [[x, y - h * 0.42], [x - h * 0.28, y - h * 0.42], [x - h * 0.28, y - h * 0.72]]);
      line(g, c, h * 0.12, [[x, y - h * 0.3], [x + h * 0.27, y - h * 0.3], [x + h * 0.27, y - h * 0.58]]);
    };
    cactus(140, 980, 250);
    cactus(880, 960, 190);
    cactus(300, 860, 80);
  },
};

const thailand: PlaceScene = {
  sky: ['#f7a072', '#fcc98b', '#fdeac0'],
  trail: '#fffaf0',
  band: '#0f5c5e',
  ink: '#fdeac0',
  paint: (g) => {
    sun(g, '#fff6da', 520, 480, 120);
    const karst = (x: number, w: number, top: number, color: string, moss: string) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(x - w / 2, 760);
      g.bezierCurveTo(x - w * 0.62, 660, x - w * 0.4, top, x - w * 0.05, top);
      g.bezierCurveTo(x + w * 0.44, top, x + w * 0.5, 650, x + w / 2, 760);
      g.fill();
      g.fillStyle = moss;
      g.beginPath();
      g.moveTo(x - w * 0.38, top + 110);
      g.bezierCurveTo(x - w * 0.36, top, x - w * 0.2, top - 6, x - w * 0.05, top - 6);
      g.bezierCurveTo(x + w * 0.3, top, x + w * 0.36, top + 70, x + w * 0.4, top + 130);
      g.quadraticCurveTo(x + w * 0.22, top + 60, x + w * 0.1, top + 120);
      g.quadraticCurveTo(x - w * 0.05, top + 50, x - w * 0.16, top + 130);
      g.quadraticCurveTo(x - w * 0.26, top + 70, x - w * 0.38, top + 110);
      g.fill();
    };
    karst(420, 110, 560, '#b7a58b', '#7c9c7a');
    karst(660, 130, 520, '#b7a58b', '#7c9c7a');
    karst(210, 260, 380, '#8d7f70', '#2f7a5c');
    karst(860, 300, 330, '#8d7f70', '#2f7a5c');
    box(g, '#1f8a8a', 0, 750, 1000, 260);
    glints(g, '#fdeac0', 520, 772, 6, 240);
    ground(g, '#17706f', [[0, 900], [300, 880], [700, 910], [1000, 880]]);
    // Longtail boat with its ribbons.
    g.fillStyle = '#6b3216';
    g.beginPath();
    g.moveTo(250, 800);
    g.quadraticCurveTo(300, 900, 480, 906);
    g.lineTo(700, 900);
    g.quadraticCurveTo(740, 890, 760, 860);
    g.quadraticCurveTo(500, 884, 340, 850);
    g.quadraticCurveTo(290, 832, 250, 800);
    g.fill();
    line(g, '#f2b134', 8, [[300, 846], [420, 878], [560, 888], [740, 872]]);
    line(g, '#e0408a', 12, [[272, 816], [286, 858]]);
    line(g, '#ffd23f', 12, [[284, 824], [302, 866]]);
    g.fillStyle = '#c4512d';
    g.beginPath();
    g.moveTo(450, 808);
    g.quadraticCurveTo(560, 760, 680, 808);
    g.fill();
    for (const x of [468, 560, 662]) box(g, '#6b3216', x, 806, 6, 72);
    palm(g, '#123f3a', 60, 1010, 330, 0.22);
    palm(g, '#123f3a', 960, 1010, 260, -0.2);
  },
};

const switzerland: PlaceScene = {
  sky: ['#2b6cb0', '#7fb6de', '#dcedf5'],
  trail: '#fff',
  band: '#c8281e',
  ink: '#fff',
  paint: (g) => {
    peak(g, 210, 720, 520, 340, '#7d93ab', '#566d88', '#fff');
    peak(g, 850, 720, 480, 300, '#7d93ab', '#566d88', '#fff');
    // The Matterhorn's crooked tip.
    shape(g, '#8ea3b8', [[250, 760], [430, 450], [500, 230], [548, 262], [560, 340], [570, 760]]);
    shape(g, '#4f6680', [[548, 262], [620, 420], [800, 760], [560, 760], [520, 520], [560, 340]]);
    shape(g, '#fff', [[500, 230], [548, 262], [590, 356], [560, 400], [540, 470], [505, 420], [470, 500], [440, 440]]);
    cloud(g, '#fff', 250, 420, 1);
    cloud(g, '#fff', 790, 370, 0.9);
    ground(g, '#3f7f5b', [[0, 760], [260, 690], [540, 760], [800, 700], [1000, 740]]);
    for (let i = 0; i < 12; i++) pine(g, '#1f4d3b', 20 + i * 88, 800 + ((i * 53) % 40), 110 + ((i * 31) % 40));
    ground(g, '#6fae5c', [[0, 830], [300, 790], [640, 850], [1000, 800]]);
    // Chalet.
    box(g, '#fff6e6', 610, 850, 210, 60);
    box(g, '#8a4b28', 600, 770, 230, 84);
    shape(g, '#4a2a1b', [[566, 784], [715, 690], [864, 784], [850, 800], [715, 716], [580, 800]]);
    shape(g, '#a55f35', [[600, 786], [715, 714], [830, 786]]);
    for (const x of [630, 700, 770]) {
      box(g, '#fff6e6', x, 790, 30, 34);
      box(g, '#c8281e', x - 4, 828, 38, 10);
    }
    box(g, '#4a2a1b', 700, 862, 32, 48);
    ground(g, '#8cc26a', [[0, 920], [320, 880], [680, 930], [1000, 890]]);
    for (let i = 0; i < 18; i++) disc(g, ['#fff', '#ffd23f', '#f28c9f'][i % 3], 30 + i * 56, 950 + ((i * 29) % 40), 7);
  },
};

const netherlands: PlaceScene = {
  sky: ['#4f9cc4', '#a8d3df', '#fdeecb'],
  trail: '#fff',
  band: '#e8622d',
  ink: '#fff6e6',
  paint: (g) => {
    cloud(g, '#fff', 200, 330, 1.5);
    cloud(g, '#fff', 820, 270, 1.2);
    box(g, '#7fa95e', 0, 730, 1000, 280);
    for (let i = 0; i < 14; i++) disc(g, '#5b8549', 20 + i * 76, 730, 26, 0.7);
    const [x, y] = [640, 790];
    shape(g, '#7a4327', [[x - 108, y], [x - 62, y - 270], [x + 62, y - 270], [x + 108, y]]);
    shape(g, '#5b2f1a', [[x + 26, y], [x + 16, y - 270], [x + 62, y - 270], [x + 108, y]]);
    box(g, '#fff6e6', x - 128, y - 110, 256, 14);
    for (let i = 0; i < 7; i++) line(g, '#fff6e6', 5, [[x - 116 + i * 38, y - 100], [x - 100 + i * 34, y - 70]]);
    dome(g, '#2c2a33', x, y - 268, 70, 1.05);
    arch(g, '#fff6e6', x - 20, y, 44, 78);
    for (const wy of [190, 236]) box(g, '#fff6e6', x - 34, y - wy, 24, 28);
    g.save();
    g.translate(x - 10, y - 296);
    for (let i = 0; i < 4; i++) {
      g.save();
      g.rotate(0.5 + (i * Math.PI) / 2);
      box(g, '#2c2a33', -5, -250, 10, 250);
      box(g, '#fff6e6', 5, -246, 44, 190);
      g.strokeStyle = '#2c2a33';
      g.lineWidth = 3;
      for (let k = 0; k <= 5; k++) line(g, '#2c2a33', 3, [[5, -246 + k * 38], [49, -246 + k * 38]]);
      line(g, '#2c2a33', 3, [[49, -246], [49, -56]]);
      g.restore();
    }
    disc(g, '#e8622d', 0, 0, 15);
    g.restore();
    // Tulip fields running to the horizon.
    const rows = ['#d8372a', '#ffd23f', '#e0408a', '#fff6e6', '#e8622d', '#7b3fa0', '#d8372a', '#ffd23f'];
    rows.forEach((color, i) => {
      const at = (f: number) => [380 + (i - 4 + f) * 34, 800] as const;
      const near = (f: number) => [380 + (i - 4 + f) * 230, 1002] as const;
      shape(g, color, [at(0), at(0.72), near(0.72), near(0)]);
      shape(g, '#4d7a3c', [at(0.72), at(1), near(1), near(0.72)]);
    });
    shape(g, '#5aa0c0', [[0, 800], [150, 800], [0, 880]]);
  },
};

const egypt: PlaceScene = {
  sky: ['#e8743b', '#f6a94f', '#fde0a0'],
  trail: '#fff6e6',
  band: '#5a2d1a',
  ink: '#fde0a0',
  paint: (g) => {
    sun(g, '#fff4d0', 280, 440, 120);
    const pyramid = (x: number, y: number, w: number, h: number) => {
      shape(g, '#f0c070', [[x - w / 2, y], [x, y - h], [x + w * 0.14, y]]);
      shape(g, '#a8662f', [[x, y - h], [x + w / 2, y], [x + w * 0.14, y]]);
      g.save();
      g.globalAlpha = 0.18;
      for (let k = 1; k < 9; k++) {
        const f = k / 9;
        line(g, '#5a2d1a', 3, [[x - (w / 2) * f, y - h * (1 - f)], [x + w * 0.14 * f, y - h * (1 - f)]]);
      }
      g.restore();
    };
    ground(g, '#dc9a52', [[0, 740], [400, 710], [1000, 740]]);
    pyramid(880, 750, 300, 210);
    pyramid(600, 780, 540, 390);
    pyramid(260, 800, 330, 230);
    ground(g, '#e0a050', [[0, 800], [260, 770], [600, 810], [1000, 770]]);
    ground(g, '#c47a36', [[0, 880], [360, 820], [700, 900], [1000, 850]]);
    // Camels on the ridge.
    const camel = (x: number, y: number, s: number) => {
      const c = '#4a2414';
      disc(g, c, x, y - 62 * s, 44 * s, 0.5);
      disc(g, c, x - 4 * s, y - 84 * s, 20 * s, 0.9);
      for (const dx of [-32, -20, 22, 34]) line(g, c, 7 * s, [[x + dx * s, y - 56 * s], [x + dx * 1.05 * s, y]]);
      line(g, c, 12 * s, [[x + 38 * s, y - 66 * s], [x + 58 * s, y - 72 * s], [x + 66 * s, y - 106 * s]]);
      line(g, c, 12 * s, [[x + 66 * s, y - 108 * s], [x + 84 * s, y - 104 * s]]);
      shape(g, '#c8281e', [[x - 24 * s, y - 92 * s], [x + 16 * s, y - 92 * s], [x + 22 * s, y - 58 * s], [x - 30 * s, y - 58 * s]]);
    };
    camel(330, 862, 0.95);
    camel(480, 872, 0.95);
    camel(630, 886, 0.95);
    ground(g, '#8f4f24', [[0, 960], [300, 900], [700, 970], [1000, 920]]);
    palm(g, '#3a1c10', 900, 1000, 330, -0.15);
    palm(g, '#3a1c10', 960, 1004, 230, 0.1);
  },
};

const portugal: PlaceScene = {
  sky: ['#2a8fbd', '#8fd0dc', '#fdebc0'],
  trail: '#fff',
  band: '#1d4e89',
  ink: '#ffe08a',
  paint: (g) => {
    sun(g, '#fff4cc', 730, 380, 90);
    // The river and the red bridge.
    ground(g, '#7fa9a0', [[0, 600], [300, 560], [620, 600], [1000, 550]]);
    box(g, '#3f93b5', 0, 600, 1000, 200);
    glints(g, '#fdebc0', 730, 618, 4, 190);
    const red = '#c8402c';
    line(g, red, 9, [[0, 566], [1000, 566]]);
    for (const x of [560, 860]) box(g, red, x - 8, 430, 16, 190);
    for (const [x0, x1] of [[560, 860], [260, 560], [860, 1160]]) {
      const cable = Array.from({ length: 21 }, (_, i): Point => {
        const t = i / 20;
        return [x0 + (x1 - x0) * t, 436 + 480 * t * (1 - t)];
      });
      line(g, red, 5, cable);
      cable.forEach(([x, y], i) => i % 2 === 0 && line(g, red, 2, [[x, y], [x, 566]]));
    }
    // Pastel houses down the hill.
    const walls = ['#fff6e6', '#f6c65b', '#f2a0a0', '#9ed0d8', '#fbe3b4', '#e98a5b'];
    const houses: [number, number, number][] = [
      [-20, 500, 150], [130, 550, 130], [260, 610, 130], [860, 590, 160], [740, 640, 124],
    ];
    houses.forEach(([x, y, w], i) => {
      box(g, walls[i], x, y, w, 420);
      shape(g, '#c4512d', [[x - 10, y + 2], [x + w * 0.2, y - 42], [x + w * 0.8, y - 42], [x + w + 10, y + 2]]);
      for (let r = 0; r < 3; r++) {
        for (const f of [0.2, 0.6]) {
          box(g, '#fff', x + w * f - 4, y + 32 + r * 82, 34, 52);
          box(g, '#2d5d7c', x + w * f, y + 36 + r * 82, 26, 44);
          line(g, '#3a2a2a', 4, [[x + w * f - 8, y + 86 + r * 82], [x + w * f + 34, y + 86 + r * 82]]);
        }
      }
    });
    // Blue tiles along the wall, then the street.
    box(g, '#fdfaf2', 0, 830, 1000, 74);
    for (let x = 0; x < 1000; x += 74) {
      shape(g, '#2f6fb0', [[x + 37, 834], [x + 70, 867], [x + 37, 900], [x + 4, 867]]);
      shape(g, '#fdfaf2', [[x + 37, 850], [x + 54, 867], [x + 37, 884], [x + 20, 867]]);
      disc(g, '#ffd23f', x + 37, 867, 7);
    }
    box(g, '#6f6a72', 0, 904, 1000, 100);
    for (const y of [952, 978]) line(g, '#b9b3b8', 5, [[0, y], [1000, y]]);
    // Tram 28.
    line(g, '#3a2a2a', 4, [[0, 610], [1000, 610]]);
    line(g, '#3a2a2a', 6, [[520, 690], [570, 612]]);
    g.fillStyle = '#f7b71d';
    g.beginPath();
    g.roundRect(330, 706, 350, 238, 22);
    g.fill();
    g.fillStyle = '#fff6e6';
    g.beginPath();
    g.roundRect(322, 690, 366, 34, 16);
    g.fill();
    box(g, '#fff6e6', 330, 838, 350, 12);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#33566b';
      g.beginPath();
      g.roundRect(352 + i * 79, 744, 64, 78, 8);
      g.fill();
    }
    box(g, '#c8402c', 330, 912, 350, 14);
    g.fillStyle = '#1f2a33';
    g.beginPath();
    g.roundRect(462, 696, 86, 24, 6);
    g.fill();
    g.fillStyle = '#ffd23f';
    g.font = '700 21px Figtree, sans-serif';
    g.textAlign = 'center';
    g.fillText('28', 505, 716);
    g.textAlign = 'left';
    for (const x of [410, 600]) {
      disc(g, '#2a2226', x, 946, 24);
      disc(g, '#8f888d', x, 946, 9);
    }
    disc(g, '#fff4cc', 668, 880, 11);
  },
};

const germany: PlaceScene = {
  sky: ['#3f6f9f', '#a9c6cf', '#f8dfae'],
  trail: '#fff',
  band: '#20392f',
  ink: '#f4d28b',
  paint: (g) => {
    sun(g, '#fff3cc', 230, 420, 88);
    peak(g, 130, 760, 520, 280, '#93a8b5', '#6b8494', '#fff');
    peak(g, 900, 760, 560, 330, '#93a8b5', '#6b8494', '#fff');
    ground(g, '#6d9a86', [[0, 740], [260, 660], [600, 730], [1000, 660]]);
    // The crag, and the castle on it.
    shape(g, '#7d7a72', [[300, 900], [360, 730], [430, 690], [700, 690], [760, 750], [830, 900]]);
    shape(g, '#5f5d58', [[600, 690], [700, 690], [760, 750], [830, 900], [640, 900], [660, 780]]);
    const wall = '#fbf4e4';
    const shade = '#d9cdb6';
    const roof = '#3d5570';
    const tower = (x: number, top: number, w: number, cap: number, bottom = 710) => {
      box(g, wall, x, top, w, bottom - top);
      box(g, shade, x + w * 0.64, top, w * 0.36, bottom - top);
      box(g, shade, x - 5, top, w + 10, 12);
      shape(g, roof, [[x - 9, top + 2], [x + w / 2, top - cap], [x + w + 9, top + 2]]);
      line(g, '#c99a3c', 4, [[x + w / 2, top - cap - 16], [x + w / 2, top - cap + 4]]);
      box(g, '#4a4038', x + w * 0.32, top + 34, w * 0.2, 26);
    };
    tower(600, 340, 54, 128);
    tower(420, 440, 42, 96);
    box(g, wall, 446, 500, 190, 212);
    box(g, shade, 574, 500, 62, 212);
    shape(g, roof, [[436, 504], [476, 418], [606, 418], [646, 504]]);
    shape(g, wall, [[486, 504], [520, 440], [554, 504]]);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) arch(g, '#4a4038', 470 + i * 34, 562 + r * 54, 15, 32);
    box(g, wall, 640, 590, 90, 122);
    shape(g, roof, [[632, 594], [650, 548], [720, 548], [738, 594]]);
    tower(716, 520, 44, 92, 736);
    tower(374, 570, 48, 84, 740);
    // The gatehouse in brick.
    box(g, '#b5583c', 330, 680, 72, 76);
    shape(g, roof, [[324, 684], [366, 642], [408, 684]]);
    arch(g, '#3a2a24', 366, 756, 28, 44);
    for (let i = 0; i < 15; i++) pine(g, '#2e6650', 10 + i * 72, 868 + ((i * 37) % 30), 130 + ((i * 29) % 50));
    ground(g, '#3f7a56', [[0, 880], [300, 850], [640, 900], [1000, 850]]);
    for (let i = 0; i < 13; i++) pine(g, '#1b4436', -10 + i * 86, 965 + ((i * 41) % 30), 150 + ((i * 47) % 70));
    ground(g, '#163529', [[0, 960], [360, 930], [700, 975], [1000, 935]]);
  },
};

const bulgaria: PlaceScene = {
  sky: ['#4f7fb0', '#f3b7a8', '#fde3bd'],
  trail: '#fffaf0',
  band: '#fdf3e3',
  ink: '#a3264a',
  paint: (g) => {
    sun(g, '#fff4d2', 190, 430, 92);
    // The Balkan range.
    peak(g, 60, 750, 520, 260, '#8d9cbb', '#6c7da0', '#fff');
    peak(g, 420, 750, 560, 320, '#8d9cbb', '#6c7da0', '#fff');
    peak(g, 920, 750, 600, 290, '#8d9cbb', '#6c7da0', '#fff');
    ground(g, '#6f9f78', [[0, 730], [280, 680], [600, 740], [1000, 680]]);
    // A cathedral with golden domes.
    const stone = '#fbf1de';
    const shade = '#dccbae';
    const gold = '#e8b02f';
    const light = '#ffdf7a';
    const green = '#4f9a86';
    const cupola = (x: number, y: number, r: number, color: string, bright: string) => {
      dome(g, color, x, y, r, 1.05);
      g.fillStyle = bright;
      g.beginPath();
      g.ellipse(x - r * 0.35, y, r * 0.24, r * 0.86, 0, Math.PI, 0);
      g.fill();
      box(g, shade, x - r - 5, y - 3, r * 2 + 10, 10);
      line(g, gold, 6, [[x, y - r * 1.05 - 40], [x, y - r]]);
      line(g, gold, 5, [[x - 11, y - r * 1.05 - 27], [x + 11, y - r * 1.05 - 27]]);
    };
    const windows = (x: number, y: number, n: number, gap: number, w: number, h: number) => {
      for (let i = 0; i < n; i++) arch(g, '#6a4a3c', x + i * gap, y, w, h);
    };
    // Bell tower on the left, the great dome behind, the nave in front.
    box(g, stone, 590, 470, 190, 200);
    box(g, shade, 726, 470, 54, 200);
    windows(618, 560, 5, 34, 17, 56);
    cupola(685, 470, 100, gold, light);
    box(g, stone, 440, 430, 116, 400);
    box(g, shade, 522, 430, 34, 400);
    windows(474, 520, 2, 46, 26, 62);
    windows(474, 640, 2, 46, 22, 48);
    cupola(498, 430, 60, gold, light);
    box(g, stone, 400, 640, 510, 190);
    box(g, shade, 850, 600, 80, 230);
    box(g, stone, 800, 600, 66, 230);
    cupola(864, 600, 66, green, '#7cc0ab');
    dome(g, green, 640, 644, 74, 0.9);
    dome(g, stone, 640, 652, 56, 0.86);
    cupola(425, 640, 34, green, '#7cc0ab');
    for (const x of [470, 560, 640, 720, 800]) {
      arch(g, shade, x, 830, 58, 126);
      arch(g, '#6a4a3c', x, 830, 40, 108);
    }
    box(g, shade, 390, 826, 550, 14);
    // Rows of roses in the valley.
    ground(g, '#4f8a55', [[0, 830], [300, 800], [640, 850], [1000, 810]]);
    const pinks = ['#e0527f', '#f28cab', '#c42c5e'];
    for (let row = 0; row < 5; row++) {
      const y = 856 + row * 34;
      const r = 11 + row * 5;
      ground(g, row % 2 ? '#3f7647' : '#356a40', [[0, y], [340, y - 10], [680, y + 8], [1000, y - 6]]);
      for (let i = 0; i * r * 2.5 < 1040; i++) {
        const x = i * r * 2.5 + (row % 2) * r;
        const lift = Math.sin(i * 1.9 + row) * r * 0.3;
        disc(g, pinks[(i + row) % 3], x, y + lift, r);
        disc(g, '#ffd3de', x - r * 0.15, y + lift - r * 0.15, r * 0.42);
        disc(g, pinks[(i + row + 1) % 3], x, y + lift, r * 0.2);
      }
    }
  },
};

/* ---------- Regions ---------- */

const europe: PlaceScene = {
  sky: ['#1f6f8c', '#8cc4c8', '#fbe3b4'],
  trail: '#fffaf0',
  band: '#fbeed4',
  ink: '#a53a22',
  paint: (g) => {
    sun(g, '#fff2c6', 240, 420, 90);
    ground(g, '#6d9c94', [[0, 660], [240, 580], [520, 650], [780, 570], [1000, 640]]);
    ground(g, '#4c7f74', [[0, 730], [300, 680], [640, 740], [1000, 680]]);
    // Cathedral over an old town.
    box(g, '#e8cfa2', 420, 560, 200, 240);
    for (const x of [420, 570]) {
      box(g, '#f3dfb8', x, 460, 66, 340);
      box(g, '#d3b27e', x + 44, 460, 22, 340);
      shape(g, '#2f6d6a', [[x - 6, 462], [x + 33, 300], [x + 72, 462]]);
      arch(g, '#5b3a2a', x + 30, 560, 22, 58);
      line(g, '#c99a3c', 5, [[x + 33, 270], [x + 33, 310]]);
    }
    disc(g, '#5b3a2a', 528, 620, 28);
    disc(g, '#ffd23f', 528, 620, 17);
    const facades = ['#f0a35e', '#fbe3b4', '#d9705a', '#9cc3b5', '#f6c65b', '#e9d9c0', '#c9573d'];
    const row = (y: number, h: number, w: number, shift: number) => {
      for (let i = -1; i * w < 1000; i++) {
        const x = i * w + shift;
        const tall = h + ((i * 47 + 90) % 50);
        box(g, facades[(i + 8) % 7], x, y - tall, w - 4, tall + 200);
        shape(g, i % 2 ? '#a53a22' : '#8c2f1d', [[x - 8, y - tall], [x + w / 2, y - tall - w * 0.5], [x + w + 4, y - tall]]);
        for (let k = 0; k < 2; k++) {
          box(g, '#4a3a3a', x + w * 0.2, y - tall + 24 + k * 52, w * 0.17, 30);
          box(g, '#4a3a3a', x + w * 0.6, y - tall + 24 + k * 52, w * 0.17, 30);
        }
      }
    };
    row(850, 90, 104, 30);
    row(930, 80, 128, 0);
    box(g, '#2f7f93', 0, 920, 1000, 90);
    glints(g, '#fbe3b4', 260, 936, 3, 200);
    glints(g, '#8cc4c8', 700, 940, 3, 260);
  },
};

const asia: PlaceScene = {
  sky: ['#7a2f4f', '#e0735c', '#fbc98a'],
  trail: '#fff1dc',
  band: '#4a1730',
  ink: '#fbc98a',
  paint: (g) => {
    sun(g, '#fff0c0', 300, 500, 140);
    const mist = (color: string, y: number, seed: number) =>
      ground(g, color, Array.from({ length: 9 }, (_, i) => [i * 125, y - (i % 2 ? 150 + ((i * seed) % 60) : 0)] as const));
    mist('#c9675f', 740, 31);
    mist('#a34a5a', 800, 47);
    // Five-storey pagoda.
    const cx = 690;
    line(g, '#2b0f20', 8, [[cx, 190], [cx, 280]]);
    for (let i = 0; i < 5; i++) {
      const y = 280 + i * 112;
      const w = 104 + i * 26;
      box(g, '#c4412f', cx - w * 0.6, y + 34, w * 1.2, 82);
      for (let k = -1; k <= 1; k++) box(g, '#fbc98a', cx + k * w * 0.36 - 12, y + 52, 24, 40);
      g.fillStyle = '#2b0f20';
      g.beginPath();
      g.moveTo(cx - w * 0.42, y - 14);
      g.quadraticCurveTo(cx - w * 0.7, y + 26, cx - w * 1.18, y + 18);
      g.quadraticCurveTo(cx - w * 0.9, y + 46, cx - w * 0.7, y + 46);
      g.lineTo(cx + w * 0.7, y + 46);
      g.quadraticCurveTo(cx + w * 0.9, y + 46, cx + w * 1.18, y + 18);
      g.quadraticCurveTo(cx + w * 0.7, y + 26, cx + w * 0.42, y - 14);
      g.fill();
    }
    mist('#7a2f4f', 900, 53);
    ground(g, '#4a1730', [[0, 930], [260, 880], [560, 940], [820, 880], [1000, 920]]);
    // Paper lanterns.
    [[110, 190, 1], [220, 270, 0.72], [900, 180, 0.8]].forEach(([x, y, s]) => {
      line(g, '#fbc98a', 3, [[x, y - 400], [x, y]]);
      disc(g, '#e8372a', x, y + 46 * s, 54 * s, 0.84);
      disc(g, '#ff7a4d', x, y + 46 * s, 26 * s, 1.72);
      box(g, '#fbc98a', x - 22 * s, y - 6 * s, 44 * s, 12 * s);
      box(g, '#fbc98a', x - 22 * s, y + 86 * s, 44 * s, 12 * s);
      line(g, '#fbc98a', 4 * s, [[x, y + 98 * s], [x, y + 136 * s]]);
    });
  },
};

const northAmerica: PlaceScene = {
  sky: ['#174a63', '#3f8f9a', '#f7cf8f'],
  trail: '#fffaf0',
  band: '#12343f',
  ink: '#f7cf8f',
  paint: (g) => {
    sun(g, '#fff0c4', 690, 480, 95);
    peak(g, 160, 740, 560, 380, '#8296a0', '#566c78', '#fff');
    peak(g, 860, 740, 520, 330, '#8296a0', '#566c78', '#fff');
    peak(g, 480, 740, 600, 470, '#98a9ac', '#62797f', '#fff');
    ground(g, '#2f6b5a', [[0, 730], [280, 690], [600, 740], [1000, 690]]);
    for (let i = 0; i < 16; i++) pine(g, '#1e4c42', 10 + i * 66, 768 + ((i * 29) % 16), 88 + ((i * 41) % 40));
    box(g, '#3f8f9a', 0, 770, 1000, 240);
    g.save();
    g.globalAlpha = 0.3;
    shape(g, '#fff', [[340, 780], [620, 780], [480, 900]]);
    g.restore();
    glints(g, '#f7cf8f', 700, 790, 6, 210);
    // Red canoe.
    g.fillStyle = '#d0412b';
    g.beginPath();
    g.moveTo(360, 868);
    g.quadraticCurveTo(480, 906, 620, 868);
    g.quadraticCurveTo(604, 924, 490, 924);
    g.quadraticCurveTo(376, 924, 360, 868);
    g.fill();
    line(g, '#5b2f1a', 7, [[520, 820], [566, 916]]);
    disc(g, '#ffd23f', 486, 838, 17);
    g.fillStyle = '#12343f';
    g.beginPath();
    g.roundRect(464, 852, 46, 44, 14);
    g.fill();
    [[50, 1010, 400], [150, 1012, 290], [860, 1012, 320], [955, 1010, 430]].forEach(([x, y, h]) => pine(g, '#0f2f2c', x, y, h));
  },
};

const southAmerica: PlaceScene = {
  sky: ['#f2704a', '#fbab5b', '#fee3a1'],
  trail: '#fffaf0',
  band: '#14594a',
  ink: '#fee3a1',
  paint: (g) => {
    sun(g, '#fff4cc', 560, 450, 120);
    peak(g, 170, 740, 520, 330, '#8a6a8c', '#664a6c', '#fff1dc');
    peak(g, 880, 740, 560, 400, '#8a6a8c', '#664a6c', '#fff1dc');
    // Green peaks and terraces, as at Machu Picchu.
    g.fillStyle = '#2f7a55';
    g.beginPath();
    g.moveTo(230, 820);
    g.quadraticCurveTo(330, 740, 372, 620);
    g.lineTo(410, 640);
    g.quadraticCurveTo(450, 470, 506, 392);
    g.lineTo(540, 420);
    g.quadraticCurveTo(580, 590, 640, 670);
    g.lineTo(668, 660);
    g.quadraticCurveTo(720, 770, 790, 820);
    g.fill();
    g.fillStyle = '#1f5e43';
    g.beginPath();
    g.moveTo(506, 392);
    g.lineTo(540, 420);
    g.quadraticCurveTo(580, 590, 640, 670);
    g.lineTo(668, 660);
    g.quadraticCurveTo(720, 770, 790, 820);
    g.lineTo(540, 820);
    g.lineTo(560, 640);
    g.lineTo(516, 560);
    g.fill();
    ground(g, '#3f9160', [[0, 800], [260, 730], [520, 800], [800, 740], [1000, 780]]);
    for (let i = 0; i < 6; i++) {
      const y = 800 + i * 30;
      ground(g, i % 2 ? '#5aa866' : '#7cc070', [[0, y + 26], [300, y - 8], [640, y + 14], [1000, y - 6]]);
      line(g, '#d8c8a0', 5, [[90 + i * 20, y + 16], [280, y + 3]]);
    }
    const hut = (x: number, y: number, s: number) => {
      box(g, '#d8c8a0', x, y - 46 * s, 90 * s, 46 * s);
      shape(g, '#a87b3c', [[x - 10 * s, y - 44 * s], [x + 45 * s, y - 92 * s], [x + 100 * s, y - 44 * s]]);
      box(g, '#5b3a2a', x + 36 * s, y - 30 * s, 18 * s, 30 * s);
    };
    hut(600, 842, 0.9);
    hut(716, 850, 1);
    hut(650, 896, 1.1);
    // Llama with a woven blanket.
    const [x, y] = [250, 992];
    const wool = '#fff6e6';
    for (const dx of [-62, -40, 34, 56]) box(g, '#e8d5b7', x + dx, y - 84, 17, 84);
    g.fillStyle = wool;
    g.beginPath();
    g.roundRect(x - 86, y - 176, 176, 108, 48);
    g.roundRect(x + 48, y - 304, 50, 200, 25);
    g.roundRect(x + 52, y - 316, 88, 50, 24);
    g.fill();
    shape(g, wool, [[x + 58, y - 306], [x + 62, y - 350], [x + 78, y - 308]]);
    shape(g, wool, [[x + 78, y - 306], [x + 88, y - 348], [x + 98, y - 306]]);
    disc(g, '#2a1a14', x + 104, y - 296, 6);
    box(g, '#d8372a', x - 50, y - 178, 92, 72);
    box(g, '#ffd23f', x - 50, y - 158, 92, 10);
    box(g, '#1f8a8a', x - 50, y - 134, 92, 10);
    box(g, '#d8372a', x + 46, y - 226, 54, 14);
    // Leaves close to the eye.
    for (const [lx, ly, a] of [[960, 1000, -2.2], [1000, 940, -2.7], [900, 1010, -1.8]]) {
      g.save();
      g.translate(lx, ly);
      g.rotate(a);
      disc(g, '#0f4a39', 110, 0, 120, 0.3);
      line(g, '#2f7a55', 5, [[0, 0], [210, 0]]);
      g.restore();
    }
  },
};

const africa: PlaceScene = {
  sky: ['#c8371f', '#ee7a2e', '#fdc55c'],
  trail: '#fff1dc',
  band: '#3a150c',
  ink: '#fdc55c',
  paint: (g) => {
    sun(g, '#ffe48a', 600, 560, 190);
    shape(g, '#a8452a', [[0, 740], [120, 700], [330, 560], [430, 552], [470, 560], [660, 700], [800, 740]]);
    shape(g, '#fdf0d8', [[330, 560], [430, 552], [470, 560], [520, 598], [476, 588], [440, 610], [400, 586], [352, 604], [290, 590]]);
    box(g, '#d98a35', 0, 730, 1000, 290);
    ground(g, '#b8602a', [[0, 800], [300, 770], [640, 810], [1000, 780]]);
    const night = '#2a0f0a';
    // Acacia.
    const acacia = (x: number, y: number, s: number) => {
      line(g, night, 20 * s, [[x, y], [x + 6 * s, y - 150 * s]]);
      line(g, night, 11 * s, [[x + 4 * s, y - 130 * s], [x - 90 * s, y - 226 * s]]);
      line(g, night, 11 * s, [[x + 6 * s, y - 140 * s], [x + 100 * s, y - 230 * s]]);
      line(g, night, 9 * s, [[x + 6 * s, y - 140 * s], [x + 10 * s, y - 250 * s]]);
      disc(g, night, x, y - 262 * s, 190 * s, 0.2);
      disc(g, night, x - 80 * s, y - 236 * s, 110 * s, 0.22);
      disc(g, night, x + 100 * s, y - 238 * s, 100 * s, 0.22);
    };
    acacia(220, 880, 1.15);
    acacia(900, 810, 0.4);
    const giraffe = (x: number, y: number, s: number) => {
      for (const dx of [-34, -20, 24, 38]) line(g, night, 9 * s, [[x + dx * s, y - 120 * s], [x + dx * 1.05 * s, y]]);
      g.fillStyle = night;
      g.beginPath();
      g.moveTo(x - 46 * s, y - 104 * s);
      g.lineTo(x - 44 * s, y - 150 * s);
      g.quadraticCurveTo(x + 10 * s, y - 180 * s, x + 30 * s, y - 196 * s);
      g.lineTo(x + 78 * s, y - 356 * s);
      g.lineTo(x + 102 * s, y - 352 * s);
      g.lineTo(x + 56 * s, y - 150 * s);
      g.lineTo(x + 46 * s, y - 106 * s);
      g.fill();
      shape(g, night, [[x + 74 * s, y - 372 * s], [x + 104 * s, y - 376 * s], [x + 142 * s, y - 346 * s], [x + 136 * s, y - 334 * s], [x + 86 * s, y - 342 * s]]);
      line(g, night, 5 * s, [[x + 86 * s, y - 368 * s], [x + 82 * s, y - 394 * s]]);
      line(g, night, 5 * s, [[x + 97 * s, y - 368 * s], [x + 96 * s, y - 394 * s]]);
      line(g, night, 5 * s, [[x - 44 * s, y - 144 * s], [x - 62 * s, y - 96 * s]]);
    };
    giraffe(560, 900, 1);
    giraffe(740, 880, 0.72);
    ground(g, night, [[0, 890], [300, 860], [640, 910], [1000, 870]]);
    for (let i = 0; i < 44; i++) line(g, night, 5, [[i * 24, 912], [i * 24 + ((i * 17) % 22) - 10, 850 + ((i * 23) % 34)]]);
  },
};

const oceania: PlaceScene = {
  sky: ['#1187a8', '#5cc3cc', '#fde9b8'],
  trail: '#fff',
  band: '#ff7a59',
  ink: '#fffaf0',
  paint: (g) => {
    sun(g, '#fff6d0', 760, 420, 100);
    g.fillStyle = '#3a8f86';
    g.beginPath();
    g.moveTo(80, 660);
    g.bezierCurveTo(220, 600, 260, 420, 340, 400);
    g.bezierCurveTo(400, 390, 420, 480, 500, 520);
    g.bezierCurveTo(580, 560, 640, 630, 740, 660);
    g.fill();
    g.fillStyle = '#276e6c';
    g.beginPath();
    g.moveTo(350, 400);
    g.bezierCurveTo(400, 390, 420, 480, 500, 520);
    g.bezierCurveTo(580, 560, 640, 630, 740, 660);
    g.lineTo(420, 660);
    g.bezierCurveTo(360, 560, 400, 480, 350, 400);
    g.fill();
    box(g, '#0f86a0', 0, 654, 1000, 360);
    ground(g, '#27b0b4', [[0, 730], [300, 710], [700, 736], [1000, 710]]);
    ground(g, '#6fd6cb', [[0, 830], [320, 800], [660, 850], [1000, 800]]);
    glints(g, '#fff6d0', 780, 676, 5, 200);
    sail(g, '#d8372a', '#fff', 610, 716, 0.95);
    for (const [x, y] of [[180, 760], [440, 780], [860, 770]]) disc(g, '#1d9aa3', x, y, 70, 0.18);
    // Whale tail.
    g.fillStyle = '#17475c';
    g.beginPath();
    g.moveTo(296, 790);
    g.quadraticCurveTo(300, 720, 262, 692);
    g.quadraticCurveTo(214, 684, 190, 650);
    g.quadraticCurveTo(262, 640, 308, 684);
    g.quadraticCurveTo(352, 640, 426, 650);
    g.quadraticCurveTo(402, 684, 354, 692);
    g.quadraticCurveTo(318, 720, 326, 790);
    g.fill();
    disc(g, '#e8fbf6', 311, 792, 62, 0.16);
    ground(g, '#fff1d0', [[0, 930], [260, 880], [600, 950], [1000, 880]]);
    ground(g, '#f6d9a0', [[0, 975], [300, 930], [640, 990], [1000, 940]]);
    palm(g, '#174a3f', 890, 990, 470, -0.18);
    palm(g, '#1f6553', 960, 1000, 330, -0.1);
  },
};

/** Keyed by alpha-3, as the map is. */
export const COUNTRY_SCENES: Readonly<Record<string, PlaceScene>> = {
  JPN: japan,
  ITA: italy,
  FRA: france,
  ESP: spain,
  GRC: greece,
  ENG: england,
  TUR: turkey,
  USA: usa,
  THA: thailand,
  CHE: switzerland,
  NLD: netherlands,
  EGY: egypt,
  PRT: portugal,
  DEU: germany,
  BGR: bulgaria,
};

export const REGION_SCENES: Readonly<Partial<Record<Continent, PlaceScene>>> = {
  Europe: europe,
  Asia: asia,
  'North America': northAmerica,
  'South America': southAmerica,
  Africa: africa,
  Oceania: oceania,
};
