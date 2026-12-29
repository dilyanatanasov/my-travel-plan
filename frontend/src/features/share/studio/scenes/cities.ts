import { sweepRoof } from './asia';
import {
  arch, box, cloud, cypress, disc, dome, gable, glints, ground, line, palm, path, peak,
  sail, shape, sun, windows, type Ctx, type PlaceScene,
} from './brushes';

/**
 * Cities that look nothing like their country's poster. They are found by
 * where they are, because airports and towns spell the same city differently.
 */
export interface CityScene {
  name: string;
  /** Alpha-3 of the country it is in. */
  iso3: string;
  lon: number;
  lat: number;
  /** How far out its airports are, in kilometres. */
  km: number;
  scene: PlaceScene;
}

/** Blocks of far-off city: [x, top, width]. */
const blocks = (g: Ctx, tone: string, glass: string, base: number, list: readonly (readonly [number, number, number])[]) => {
  for (const [x, y, w] of list) {
    box(g, tone, x, y, w, base - y);
    const cols = Math.max(2, Math.floor(w / 22));
    windows(g, glass, x + 8, y + 14, cols, Math.floor((base - y - 16) / 28), (w - 8) / cols, 28, 8, 13);
  }
};

const rome: PlaceScene = {
  sky: ['#d9604a', '#f5a066', '#fde0a8'],
  trail: '#fffaf0',
  band: '#7a2430',
  ink: '#ffdca0',
  paint: (g) => {
    sun(g, '#fff3cf', 250, 440, 96);
    ground(g, '#d99a7a', [[0, 700], [260, 660], [700, 690], [1000, 650]]);
    // St Peter's in the distance.
    dome(g, '#b87a7a', 170, 640, 70, 1.15);
    box(g, '#b87a7a', 100, 636, 140, 60);
    box(g, '#b87a7a', 160, 530, 20, 32);
    // The Colosseum, its outer ring broken on the right.
    const stone = '#ecc48f';
    const shade = '#c9965f';
    const dark = '#6b3a30';
    path(g, shade, (p) => {
      p.moveTo(230, 860);
      p.lineTo(230, 520);
      p.quadraticCurveTo(560, 450, 930, 640);
      p.lineTo(930, 860);
    });
    path(g, dark, (p) => {
      p.moveTo(262, 540);
      p.quadraticCurveTo(560, 480, 900, 650);
      p.quadraticCurveTo(560, 560, 262, 560);
    });
    path(g, stone, (p) => {
      p.moveTo(210, 880);
      p.lineTo(210, 470);
      p.quadraticCurveTo(400, 420, 600, 430);
      p.lineTo(630, 470);
      p.lineTo(650, 540);
      p.lineTo(690, 556);
      p.lineTo(716, 640);
      p.lineTo(940, 660);
      p.lineTo(940, 880);
      p.quadraticCurveTo(560, 930, 210, 880);
    });
    const rows: [number, number, number][] = [[560, 9, 0.52], [680, 14, 1], [800, 14, 1]];
    for (const [y, n, reach] of rows) {
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const x = 226 + t * 700 * reach;
        arch(g, dark, x, y + 40 + Math.sin(Math.PI * t * reach) * 22, 30, 78);
      }
    }
    for (const [y, end] of [[486, 620], [606, 700], [728, 938]]) {
      g.strokeStyle = '#fbdcae';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(212, y);
      g.quadraticCurveTo((212 + end) / 2, y + 16, end, y + 6);
      g.stroke();
    }
    windows(g, dark, 250, 450, 7, 1, 50, 1, 13, 17);
    ground(g, '#e8b983', [[0, 880], [300, 890], [700, 910], [1000, 880]]);
    ground(g, '#a3703f', [[0, 960], [400, 950], [1000, 960]]);
    // Umbrella pines.
    for (const [x, y, h] of [[80, 960, 420], [160, 980, 300], [940, 970, 460]]) {
      line(g, '#5c3426', h * 0.045, [[x, y], [x + 6, y - h * 0.8]]);
      line(g, '#5c3426', h * 0.03, [[x + 4, y - h * 0.6], [x + h * 0.14, y - h * 0.8]]);
      path(g, '#3f5a2f', (p) => p.ellipse(x + 6, y - h * 0.86, h * 0.34, h * 0.13, 0, 0, Math.PI * 2));
      path(g, '#5c7a3f', (p) => p.ellipse(x - h * 0.06, y - h * 0.91, h * 0.2, h * 0.06, 0, 0, Math.PI * 2));
    }
    // A scooter.
    for (const x of [420, 516]) {
      disc(g, '#2a2228', x, 966, 21);
      disc(g, '#fbe6bd', x, 966, 10);
    }
    path(g, '#d8372a', (p) => {
      p.moveTo(396, 950);
      p.quadraticCurveTo(396, 908, 436, 908);
      p.lineTo(466, 914);
      p.lineTo(476, 946);
      p.lineTo(500, 946);
      p.lineTo(494, 890);
      p.lineTo(510, 886);
      p.lineTo(534, 952);
      p.lineTo(500, 962);
      p.lineTo(440, 962);
    });
    box(g, '#2a2228', 402, 896, 62, 13);
    line(g, '#2a2228', 6, [[500, 888], [486, 870]]);
  },
};

const venice: PlaceScene = {
  sky: ['#f2807a', '#fbb690', '#fde8c4'],
  trail: '#fff',
  band: '#1f5a6b',
  ink: '#ffe0b8',
  paint: (g) => {
    sun(g, '#fff6dc', 500, 470, 100);
    dome(g, '#d99a90', 500, 660, 82, 1.1);
    box(g, '#d99a90', 420, 656, 160, 80);
    box(g, '#d99a90', 494, 540, 12, 34);
    dome(g, '#d99a90', 596, 680, 38);
    // The canal's two sides.
    const side = (x: number, y: number, w: number, tone: string, trim: string) => {
      box(g, tone, x, y, w, 900 - y);
      box(g, trim, x, y - 9, w, 12);
      for (let r = 0; r < Math.floor((880 - y) / 110); r++) {
        for (const d of [0.22, 0.5, 0.78]) {
          arch(g, trim, x + w * d, y + 96 + r * 110, 36, 74);
          arch(g, '#3f4a5c', x + w * d, y + 94 + r * 110, 25, 64);
        }
        box(g, trim, x + 8, y + 98 + r * 110, w - 16, 7);
      }
    };
    side(-10, 440, 170, '#d9583f', '#fff1dc');
    side(160, 520, 130, '#f0b060', '#fff1dc');
    side(290, 620, 90, '#e58f7a', '#fff1dc');
    side(840, 420, 180, '#f0a04f', '#fff1dc');
    side(710, 540, 130, '#c94f3f', '#fff1dc');
    side(630, 630, 80, '#f7d9a0', '#c9845a');
    box(g, '#2f8a96', 0, 780, 1000, 222);
    shape(g, '#2f8a96', [[380, 740], [630, 740], [700, 790], [300, 790]]);
    for (const [x, w, c] of [[60, 120, '#d9583f'], [210, 90, '#f0b060'], [900, 130, '#f0a04f'], [770, 90, '#c94f3f']] as const) {
      g.globalAlpha = 0.35;
      box(g, c, x - w / 2, 782, w, 130);
      g.globalAlpha = 1;
    }
    glints(g, '#fde8c4', 505, 770, 7, 200);
    for (const [x, h] of [[330, 190], [366, 150], [700, 180]]) {
      box(g, '#fff6e6', x - 6, 910 - h, 12, h);
      for (let k = 0; k < h / 30 - 1; k++) shape(g, '#c4283a', [[x - 6, 916 - h + k * 30], [x + 6, 906 - h + k * 30], [x + 6, 921 - h + k * 30], [x - 6, 931 - h + k * 30]]);
      disc(g, '#f3c13a', x, 906 - h, 9);
    }
    // The gondola.
    path(g, '#1d1a26', (p) => {
      p.moveTo(250, 830);
      p.quadraticCurveTo(262, 900, 340, 920);
      p.lineTo(690, 920);
      p.quadraticCurveTo(770, 900, 790, 810);
      p.quadraticCurveTo(800, 950, 680, 962);
      p.lineTo(360, 962);
      p.quadraticCurveTo(236, 950, 250, 830);
    });
    for (let k = 0; k < 4; k++) box(g, '#d5dce3', 234, 836 + k * 14, 19, 7);
    path(g, '#c4283a', (p) => p.roundRect(440, 884, 130, 40, 12));
    path(g, '#1d1a26', (p) => {
      p.moveTo(664, 920);
      p.lineTo(672, 846);
      p.lineTo(704, 846);
      p.lineTo(712, 920);
    });
    box(g, '#fff6e6', 668, 786, 38, 64);
    for (let k = 0; k < 4; k++) box(g, '#c4283a', 668, 792 + k * 15, 38, 7);
    disc(g, '#f0c09a', 688, 768, 15);
    path(g, '#f3d28a', (p) => p.ellipse(688, 756, 30, 7, 0, 0, Math.PI * 2));
    box(g, '#f3d28a', 673, 742, 30, 14);
    line(g, '#8c5a36', 7, [[640, 760], [800, 990]]);
    line(g, '#fff6e6', 11, [[676, 798], [656, 786]]);
  },
};

const milan: PlaceScene = {
  sky: ['#3f5f9f', '#c99ab0', '#fbd9bd'],
  trail: '#fff',
  band: '#c9552a',
  ink: '#fff1dc',
  paint: (g) => {
    sun(g, '#fff3da', 230, 430, 84);
    blocks(g, '#a88fae', '#fbd9bd', 860, [[0, 640, 70], [80, 580, 60], [860, 600, 60], [930, 540, 80]]);
    const marble = '#fff6ee';
    const shade = '#e3c9c4';
    const dark = '#8f6f86';
    // The facade, rising to the middle.
    shape(g, marble, [[130, 880], [130, 640], [270, 580], [270, 540], [390, 490], [390, 460], [500, 410], [610, 460], [610, 490], [730, 540], [730, 580], [870, 640], [870, 880]]);
    const spire = (x: number, y: number, h: number, w = 11) => {
      box(g, shade, x - w, y, w * 2, 880 - y);
      box(g, marble, x - w, y, w, 880 - y);
      shape(g, marble, [[x - w - 3, y + 2], [x, y - h], [x + w + 3, y + 2]]);
      disc(g, '#f3c13a', x, y - h, 4);
    };
    for (const [x, y, h] of [[130, 630, 90], [200, 604, 80], [270, 560, 110], [330, 512, 90], [390, 476, 120], [445, 436, 90], [555, 436, 90], [610, 476, 120], [670, 512, 90], [730, 560, 110], [800, 604, 80], [870, 630, 90]]) spire(x, y, h);
    shape(g, marble, [[474, 420], [500, 190], [526, 420]]);
    shape(g, shade, [[500, 190], [526, 420], [504, 420]]);
    line(g, '#f3c13a', 7, [[500, 160], [500, 200]]);
    disc(g, '#f3c13a', 500, 156, 9);
    const pointed = (x: number, y: number, w: number, h: number, tone: string) => path(g, tone, (p) => {
      p.moveTo(x - w / 2, y);
      p.lineTo(x - w / 2, y - h * 0.6);
      p.quadraticCurveTo(x - w * 0.4, y - h * 0.86, x, y - h);
      p.quadraticCurveTo(x + w * 0.4, y - h * 0.86, x + w / 2, y - h * 0.6);
      p.lineTo(x + w / 2, y);
    });
    for (const [x, w, h] of [[165, 34, 90], [300, 46, 120], [500, 80, 170], [700, 46, 120], [835, 34, 90]]) pointed(x, 880, w, h, dark);
    for (const [x, y, w, h] of [[165, 760, 26, 80], [235, 760, 30, 110], [300, 730, 34, 120], [360, 720, 30, 140], [500, 690, 76, 190], [640, 720, 30, 140], [700, 730, 34, 120], [765, 760, 30, 110], [835, 760, 26, 80]]) pointed(x, y, w, h, dark);
    ground(g, '#d9c2bd', [[0, 878], [500, 878], [1000, 878]]);
    for (let r = 0; r < 4; r++) line(g, '#c4a8a6', 4, [[0, 900 + r * 28], [1000, 900 + r * 28]]);
    for (let k = -6; k <= 6; k++) line(g, '#c4a8a6', 4, [[500 + k * 50, 880], [500 + k * 120, 1002]]);
    // The old orange tram.
    path(g, '#f2802f', (p) => p.roundRect(560, 846, 330, 110, 16));
    box(g, '#fff1dc', 560, 906, 330, 9);
    windows(g, '#3f4a5c', 580, 862, 6, 1, 50, 1, 38, 36);
    box(g, '#7a3a24', 590, 836, 270, 13);
    line(g, '#3a2a33', 4, [[720, 838], [680, 790], [760, 770]]);
    line(g, '#3a2a33', 3, [[0, 766], [1000, 766]]);
    for (const x of [630, 820]) disc(g, '#2a2228', x, 960, 18);
    for (const [x, y] of [[180, 950], [240, 966], [320, 944], [400, 970]]) {
      path(g, '#6b6f8a', (p) => p.ellipse(x, y, 16, 9, -0.2, 0, Math.PI * 2));
      disc(g, '#6b6f8a', x + 14, y - 9, 6);
    }
  },
};

const pisa: PlaceScene = {
  sky: ['#3f9fc4', '#b0dfd6', '#fdf0c4'],
  trail: '#fff',
  band: '#3f6b2f',
  ink: '#fff3cf',
  paint: (g) => {
    sun(g, '#fff8d9', 240, 380, 84);
    cloud(g, '#fff', 420, 340, 1.1);
    ground(g, '#9abf8a', [[0, 720], [300, 660], [660, 710], [1000, 660]]);
    for (const [x, h] of [[60, 160], [110, 120], [900, 170], [950, 130]]) cypress(g, '#4f7a45', x, 760, h);
    const marble = '#fffaf0';
    const shade = '#ddd0ba';
    const dark = '#8a7a6a';
    // The cathedral.
    box(g, marble, 80, 640, 380, 220);
    box(g, shade, 400, 640, 60, 220);
    shape(g, '#a8b0ae', [[70, 644], [110, 590], [430, 590], [472, 644]]);
    dome(g, '#a8b0ae', 300, 592, 62, 1.1);
    line(g, '#f3c13a', 5, [[300, 500], [300, 528]]);
    for (let r = 0; r < 2; r++) for (let x = 100; x < 390; x += 37) arch(g, dark, x + 8, 734 + r * 116, 22, r ? 84 : 58);
    for (let y = 660; y < 860; y += 26) line(g, 'rgba(90,120,110,.25)', 4, [[82, y], [458, y]]);
    ground(g, '#6fae4f', [[0, 850], [300, 846], [700, 860], [1000, 846]]);
    // The tower.
    g.save();
    g.translate(690, 880);
    g.rotate(0.085);
    box(g, marble, -86, -130, 172, 130);
    for (let x = -64; x <= 64; x += 32) arch(g, dark, x, -10, 20, 94);
    for (let r = 0; r < 6; r++) {
      const y = -130 - (r + 1) * 72;
      box(g, shade, -76, y, 152, 72);
      box(g, marble, -88, y + 62, 176, 12);
      for (let x = -76; x <= 78; x += 19) box(g, marble, x - 4, y + 8, 8, 56);
      for (let x = -67; x <= 70; x += 19) arch(g, dark, x, y + 62, 11, 48);
      box(g, marble, -82, y, 164, 11);
    }
    box(g, marble, -60, -130 - 432 - 78, 120, 80);
    for (let x = -40; x <= 40; x += 27) arch(g, dark, x, -130 - 438, 17, 54);
    box(g, marble, -66, -130 - 432 - 88, 132, 13);
    line(g, dark, 4, [[0, -646], [0, -710]]);
    shape(g, '#d8372a', [[0, -710], [40, -698], [0, -684]]);
    g.restore();
    ground(g, '#549a3f', [[0, 930], [300, 900], [700, 940], [1000, 900]]);
    // Somebody holding it up, as everybody does.
    const skin = '#f0c09a';
    path(g, '#d8372a', (p) => p.roundRect(424, 870, 40, 54, 12));
    disc(g, skin, 446, 850, 15);
    line(g, '#2f4f7a', 13, [[434, 920], [428, 976]]);
    line(g, '#2f4f7a', 13, [[454, 920], [462, 976]]);
    line(g, skin, 9, [[458, 882], [506, 862]]);
    line(g, skin, 9, [[458, 892], [508, 880]]);
    for (let i = 0; i < 16; i++) disc(g, i % 2 ? '#fff' : '#ffd23f', (i * 211) % 1000, 960 + ((i * 17) % 34), 6);
  },
};

const barcelona: PlaceScene = {
  sky: ['#2f8fb8', '#f7c08a', '#fde2b0'],
  trail: '#fffaf0',
  band: '#1f6f86',
  ink: '#ffe08a',
  paint: (g) => {
    sun(g, '#fff6cf', 220, 430, 88);
    ground(g, '#c9a58a', [[0, 720], [300, 670], [700, 700], [1000, 660]]);
    for (let i = 0; i < 9; i++) {
      const [x, h] = [i * 118 - 20, 110 + ((i * 43) % 60)];
      box(g, ['#f0c79a', '#e8b080', '#f7dcb0'][i % 3], x, 860 - h, 116, h);
      windows(g, '#8a5f4a', x + 14, 876 - h, 3, 3, 34, 38, 14, 22);
    }
    const stone = '#d9a066';
    const dark = '#a86f42';
    // Four bell towers, like dripped sand.
    const bell = (x: number, top: number, w: number, base: number, tone: string) => {
      path(g, tone, (p) => {
        p.moveTo(x - w / 2, base);
        p.bezierCurveTo(x - w * 0.52, base - (base - top) * 0.55, x - w * 0.3, top + 60, x - 6, top);
        p.lineTo(x + 6, top);
        p.bezierCurveTo(x + w * 0.3, top + 60, x + w * 0.52, base - (base - top) * 0.55, x + w / 2, base);
      });
      for (let y = top + 90; y < base - 90; y += 34) {
        const half = w * 0.3 * Math.min(1, (y - top) / 200);
        for (const d of [-0.5, 0.1]) box(g, '#5c3426', x + half * d * 2, y, half * 0.55, 21);
      }
      line(g, '#d8372a', 9, [[x, top - 26], [x, top + 4]]);
      for (const [dx, dy, c] of [[-10, -34, '#ffd23f'], [10, -34, '#ffd23f'], [0, -46, '#3f9a8a']] as const) disc(g, c, x + dx, top + dy, 9);
    };
    bell(560, 170, 130, 860, '#c48a55');
    bell(420, 260, 92, 860, dark);
    bell(700, 260, 92, 860, dark);
    bell(480, 320, 96, 880, stone);
    bell(640, 320, 96, 880, stone);
    bell(350, 380, 92, 880, stone);
    bell(770, 380, 92, 880, stone);
    path(g, stone, (p) => {
      p.moveTo(320, 880);
      p.lineTo(320, 740);
      p.quadraticCurveTo(440, 700, 560, 560);
      p.quadraticCurveTo(680, 700, 800, 740);
      p.lineTo(800, 880);
    });
    for (const [x, w, h] of [[400, 74, 130], [560, 110, 220], [720, 74, 130]]) {
      path(g, '#5c3426', (p) => {
        p.moveTo(x - w / 2, 880);
        p.quadraticCurveTo(x - w * 0.4, 880 - h * 0.8, x, 880 - h);
        p.quadraticCurveTo(x + w * 0.4, 880 - h * 0.8, x + w / 2, 880);
      });
    }
    disc(g, '#7dc4c4', 560, 640, 21);
    disc(g, '#ffd23f', 560, 640, 9);
    // The mosaic bench and its lizard.
    ground(g, '#4f8f5f', [[0, 880], [500, 872], [1000, 880]]);
    path(g, '#fff6e6', (p) => {
      p.moveTo(-10, 930);
      p.bezierCurveTo(160, 880, 240, 980, 420, 930);
      p.bezierCurveTo(600, 880, 700, 980, 1010, 920);
      p.lineTo(1010, 1010);
      p.lineTo(-10, 1010);
    });
    const tiles = ['#2f8fb8', '#ffd23f', '#d8372a', '#3f9a6b', '#f28a3a', '#7a5fb0'];
    for (let i = 0; i < 70; i++) {
      const x = (i * 97) % 1000;
      const y = 952 + ((i * 29) % 46);
      g.save();
      g.translate(x, y);
      g.rotate(i);
      box(g, tiles[i % 6], -11, -7, 22, 14);
      g.restore();
    }
    palm(g, '#2f6b45', 70, 940, 380, 0.1);
    palm(g, '#2f6b45', 930, 940, 340, -0.1);
  },
};

const madrid: PlaceScene = {
  sky: ['#c43f3a', '#f28f55', '#fdd98f'],
  trail: '#fff3da',
  band: '#5c1f33',
  ink: '#ffcf7a',
  paint: (g) => {
    sun(g, '#fff0bd', 260, 470, 100);
    blocks(g, '#c4705c', '#fdd98f', 860, [[0, 660, 90], [100, 600, 80], [190, 680, 90], [900, 640, 100]]);
    // The Metropolis corner.
    const stone = '#fbe8cf';
    const shade = '#dcb79a';
    box(g, stone, 420, 530, 260, 360);
    box(g, shade, 680, 560, 330, 330);
    box(g, stone, 290, 580, 130, 310);
    for (const [x, y, n] of [[446, 570, 3], [310, 620, 2], [706, 600, 5]]) {
      for (let c = 0; c < n; c++) for (let r = 0; r < 3; r++) {
        arch(g, '#6b4a52', x + 34 + c * (n === 3 ? 72 : 60), y + 80 + r * 100, 32, 70);
        box(g, '#c9a27a', x + 12 + c * (n === 3 ? 72 : 60), y + 80 + r * 100, 44, 6);
      }
    }
    for (const x of [430, 500, 584, 656]) box(g, '#fffaf0', x, 550, 15, 210);
    box(g, '#fffaf0', 410, 526, 280, 18);
    box(g, stone, 460, 430, 180, 100);
    for (let x = 480; x < 640; x += 35) arch(g, '#6b4a52', x + 6, 524, 20, 70);
    box(g, '#fffaf0', 450, 420, 200, 14);
    dome(g, '#3a3f52', 550, 424, 94, 1.2);
    for (const r of [62, 24]) {
      g.strokeStyle = '#f3c13a';
      g.lineWidth = 6;
      g.beginPath();
      g.ellipse(550, 424, r, 112, 0, Math.PI, 0);
      g.stroke();
    }
    box(g, '#3a3f52', 534, 282, 32, 36);
    // The winged figure on top.
    path(g, '#f3c13a', (p) => {
      p.moveTo(538, 284);
      p.lineTo(546, 224);
      p.lineTo(556, 224);
      p.lineTo(564, 284);
    });
    disc(g, '#f3c13a', 551, 214, 9);
    path(g, '#f3c13a', (p) => {
      p.moveTo(550, 240);
      p.quadraticCurveTo(500, 220, 486, 176);
      p.quadraticCurveTo(530, 190, 550, 226);
      p.quadraticCurveTo(572, 190, 614, 176);
      p.quadraticCurveTo(600, 220, 550, 240);
    });
    ground(g, '#7a5566', [[0, 884], [500, 884], [1000, 884]]);
    for (let x = 20; x < 1000; x += 140) box(g, '#fbe0b0', x, 960, 74, 8);
    // The bear and the strawberry tree.
    line(g, '#4a2f26', 21, [[190, 930], [184, 760]]);
    for (const [x, y, r] of [[150, 720, 54], [220, 700, 58], [186, 660, 54]]) disc(g, '#3f6f45', x, y, r);
    for (const [x, y] of [[130, 730], [170, 690], [220, 730], [240, 680], [190, 650]]) disc(g, '#e8402f', x, y, 9);
    path(g, '#3a2620', (p) => {
      p.moveTo(70, 930);
      p.bezierCurveTo(50, 840, 70, 790, 100, 776);
      p.quadraticCurveTo(100, 744, 130, 744);
      p.lineTo(156, 756);
      p.lineTo(140, 780);
      p.lineTo(170, 800);
      p.lineTo(166, 816);
      p.lineTo(134, 812);
      p.quadraticCurveTo(140, 880, 130, 930);
    });
    disc(g, '#3a2620', 112, 748, 9);
    box(g, '#c9a27a', 40, 926, 200, 26);
    // A taxi with its red stripe.
    path(g, '#fffaf0', (p) => {
      p.moveTo(620, 944);
      p.quadraticCurveTo(620, 910, 660, 906);
      p.quadraticCurveTo(690, 868, 730, 868);
      p.lineTo(790, 868);
      p.quadraticCurveTo(826, 872, 850, 906);
      p.quadraticCurveTo(890, 910, 890, 944);
    });
    shape(g, '#5f7a8a', [[690, 904], [716, 880], [752, 880], [752, 904]]);
    shape(g, '#5f7a8a', [[764, 904], [764, 880], [792, 880], [826, 904]]);
    shape(g, '#d8372a', [[740, 908], [764, 908], [750, 942], [726, 942]]);
    for (const x of [674, 836]) {
      disc(g, '#22202b', x, 944, 23);
      disc(g, '#d5dce3', x, 944, 11);
    }
  },
};

const istanbul: PlaceScene = {
  sky: ['#1f4f7a', '#8a7ab0', '#f7a57a', '#fdd9a0'],
  trail: '#fff3e0',
  band: '#17405f',
  ink: '#ffd9a0',
  paint: (g) => {
    sun(g, '#fff0c4', 270, 540, 96);
    ground(g, '#8a7aa8', [[0, 700], [260, 640], [700, 690], [1000, 630]]);
    const stone = '#e8d5d0';
    const shade = '#c0a4b0';
    const lead = '#5a7090';
    const minaret = (x: number, top: number, base: number) => {
      box(g, stone, x - 9, top, 18, base - top);
      box(g, shade, x + 2, top, 7, base - top);
      for (const d of [0.22, 0.44, 0.66]) box(g, stone, x - 17, top + (base - top) * d, 34, 11);
      shape(g, lead, [[x - 12, top + 2], [x, top - 86], [x + 12, top + 2]]);
      line(g, '#f3c13a', 4, [[x, top - 104], [x, top - 82]]);
    };
    minaret(300, 380, 780);
    minaret(910, 380, 780);
    minaret(390, 330, 780);
    minaret(820, 330, 780);
    // The cascade of domes.
    box(g, stone, 350, 660, 510, 140);
    for (const x of [400, 470, 740, 810]) dome(g, lead, x, 662, 38);
    box(g, stone, 440, 570, 330, 110);
    dome(g, lead, 480, 574, 58);
    dome(g, lead, 730, 574, 58);
    box(g, stone, 510, 500, 190, 90);
    dome(g, lead, 605, 504, 116, 1.0);
    path(g, '#7f96b5', (p) => p.ellipse(570, 450, 26, 46, 0.4, 0, Math.PI * 2));
    line(g, '#f3c13a', 5, [[605, 340], [605, 392]]);
    for (let x = 524; x < 700; x += 27) arch(g, '#6b5070', x, 550, 14, 32);
    for (let x = 460; x < 770; x += 36) arch(g, '#6b5070', x, 646, 17, 42);
    for (let x = 374; x < 860; x += 40) arch(g, '#6b5070', x, 780, 22, 62);
    ground(g, '#3f6a62', [[0, 780], [300, 760], [700, 780], [1000, 750]]);
    for (const [x, h] of [[210, 130], [240, 100], [960, 140]]) cypress(g, '#2a4f4a', x, 790, h);
    box(g, '#2a6a92', 0, 800, 1000, 202);
    glints(g, '#fdd9a0', 270, 816, 6, 240);
    // A Bosphorus ferry with gulls.
    path(g, '#fffaf0', (p) => {
      p.moveTo(430, 900);
      p.lineTo(900, 900);
      p.quadraticCurveTo(890, 956, 850, 962);
      p.lineTo(490, 962);
      p.quadraticCurveTo(444, 950, 430, 900);
    });
    box(g, '#c4342f', 442, 934, 440, 9);
    box(g, '#fffaf0', 490, 852, 350, 50);
    windows(g, '#2a4f6b', 504, 864, 11, 1, 30, 1, 20, 24);
    box(g, '#f3c13a', 640, 790, 46, 64);
    box(g, '#1d1d28', 640, 790, 46, 14);
    for (const [x, y, s] of [[330, 800, 1], [390, 760, 0.7], [930, 830, 0.9], [240, 770, 0.6]]) {
      line(g, '#fff', 6 * s, [[x - 32 * s, y - 13 * s], [x - 14 * s, y - 17 * s], [x, y], [x + 14 * s, y - 17 * s], [x + 32 * s, y - 13 * s]]);
    }
    // Tulips.
    for (let i = 0; i < 12; i++) {
      const [x, y] = [20 + i * 34, 976 + ((i * 13) % 18)];
      line(g, '#3f7a55', 5, [[x, 1002], [x, y - 20]]);
      path(g, i % 2 ? '#e8402f' : '#ffd23f', (p) => {
        p.moveTo(x - 11, y - 46);
        p.lineTo(x - 4, y - 36);
        p.lineTo(x, y - 50);
        p.lineTo(x + 4, y - 36);
        p.lineTo(x + 11, y - 46);
        p.quadraticCurveTo(x + 14, y - 18, x, y - 16);
        p.quadraticCurveTo(x - 14, y - 18, x - 11, y - 46);
      });
    }
  },
};

const berlin: PlaceScene = {
  sky: ['#2f3f6b', '#7d86a8', '#f2c49a'],
  trail: '#fff3e0',
  band: '#22262f',
  ink: '#ffcf3f',
  paint: (g) => {
    sun(g, '#ffeec4', 240, 470, 88);
    blocks(g, '#8a89a5', '#f2c49a', 860, [[0, 640, 80], [90, 690, 90], [600, 650, 70], [890, 620, 110]]);
    // The television tower.
    shape(g, '#d5d3de', [[744, 860], [756, 420], [784, 420], [796, 860]]);
    shape(g, '#a9a6ba', [[772, 420], [784, 420], [796, 860], [776, 860]]);
    disc(g, '#c4c9d6', 770, 380, 56);
    path(g, '#98a0b5', (p) => {
      p.ellipse(770, 380, 56, 56, 0, -0.6, 1.9);
      p.ellipse(752, 366, 62, 62, 0, 1.6, -0.35, true);
    });
    box(g, '#5a5f78', 713, 374, 114, 13);
    box(g, '#d5d3de', 760, 280, 20, 50);
    for (let k = 0; k < 4; k++) box(g, k % 2 ? '#fff' : '#d8372a', 765, 240 - k * 42, 10, 42);
    // The gate.
    const stone = '#ecd2a0';
    const shade = '#bf9a68';
    box(g, shade, 190, 640, 500, 240);
    for (let i = 0; i < 6; i++) {
      const x = 196 + i * 92;
      box(g, stone, x, 640, 34, 240);
      box(g, '#fbe8c4', x, 640, 11, 240);
      box(g, stone, x - 6, 866, 46, 15);
      if (i < 5) box(g, '#6b5a6a', x + 40, 650, 46, 232);
    }
    box(g, stone, 172, 590, 536, 54);
    for (let x = 186; x < 700; x += 34) box(g, shade, x, 612, 17, 18);
    box(g, '#fbe8c4', 164, 580, 552, 13);
    box(g, stone, 290, 520, 300, 62);
    box(g, '#fbe8c4', 280, 510, 320, 13);
    // Four horses and a chariot.
    const bronze = '#3f7a6b';
    for (let i = 0; i < 4; i++) {
      const x = 366 + i * 40;
      path(g, bronze, (p) => {
        p.moveTo(x, 510);
        p.lineTo(x + 5, 464);
        p.lineTo(x + 2, 436);
        p.lineTo(x + 16, 424);
        p.lineTo(x + 28, 440);
        p.lineTo(x + 20, 462);
        p.lineTo(x + 28, 510);
        p.lineTo(x + 19, 510);
        p.lineTo(x + 14, 484);
        p.lineTo(x + 9, 510);
      });
    }
    line(g, bronze, 11, [[441, 440], [441, 392]]);
    disc(g, bronze, 441, 380, 10);
    path(g, bronze, (p) => {
      p.moveTo(441, 410);
      p.quadraticCurveTo(396, 396, 390, 356);
      p.quadraticCurveTo(430, 370, 441, 396);
      p.quadraticCurveTo(452, 370, 492, 356);
      p.quadraticCurveTo(486, 396, 441, 410);
    });
    line(g, bronze, 5, [[466, 440], [466, 340]]);
    ground(g, '#8f8a98', [[0, 878], [500, 878], [1000, 878]]);
    ground(g, '#7a7586', [[0, 950], [500, 940], [1000, 950]]);
    // The bear.
    path(g, '#d8372a', (p) => {
      p.moveTo(800, 980);
      p.lineTo(806, 880);
      p.quadraticCurveTo(800, 820, 836, 800);
      p.quadraticCurveTo(830, 762, 862, 756);
      p.quadraticCurveTo(904, 756, 900, 796);
      p.quadraticCurveTo(940, 820, 930, 880);
      p.lineTo(936, 980);
      p.lineTo(886, 980);
      p.lineTo(868, 920);
      p.lineTo(850, 980);
    });
    line(g, '#d8372a', 25, [[826, 830], [786, 770], [790, 730]]);
    line(g, '#d8372a', 25, [[914, 830], [952, 770], [946, 730]]);
    for (const x of [842, 888]) disc(g, '#d8372a', x, 760, 12);
    disc(g, '#fff1dc', 866, 798, 14, 0.8);
    disc(g, '#22262f', 866, 793, 6, 0.8);
    for (const x of [852, 880]) disc(g, '#22262f', x, 780, 4);
    for (const x of [90, 150]) {
      box(g, '#3a2f36', x - 5, 830, 10, 90);
      disc(g, '#6f8a5c', x, 800, 46);
      disc(g, '#8aa870', x - 12, 786, 22);
    }
  },
};

const munich: PlaceScene = {
  sky: ['#2f7fc0', '#a0d3ea', '#f3f3dc'],
  trail: '#fff',
  band: '#1f6fb5',
  ink: '#fff',
  paint: (g) => {
    sun(g, '#fff6cf', 240, 380, 80);
    peak(g, 200, 720, 500, 220, '#9fb9cc', '#7f9cb5', '#fff');
    peak(g, 520, 720, 560, 260, '#9fb9cc', '#7f9cb5', '#fff');
    peak(g, 860, 720, 520, 230, '#9fb9cc', '#7f9cb5', '#fff');
    // The Frauenkirche.
    const brick = '#c4633f';
    const dark = '#98452c';
    shape(g, '#a8452f', [[560, 640], [600, 530], [900, 530], [950, 640]]);
    box(g, brick, 560, 636, 390, 240);
    for (let x = 640; x < 940; x += 62) arch(g, '#5c3026', x, 820, 26, 150);
    for (const x of [430, 560]) {
      box(g, brick, x, 330, 96, 550);
      box(g, dark, x + 68, 330, 28, 550);
      for (const y of [410, 520, 630, 740]) arch(g, '#5c3026', x + 40, y + 20, 21, 66);
      box(g, '#fff1dc', x - 4, 326, 104, 9);
      dome(g, '#4f9a86', x + 48, 328, 54, 1.05);
      dome(g, '#4f9a86', x + 48, 276, 25, 1.5);
      line(g, '#f3c13a', 5, [[x + 48, 208], [x + 48, 242]]);
    }
    const row: [number, string, number][] = [[-10, '#f7d98a', 200], [98, '#e8a08a', 240], [206, '#fff1cf', 210], [314, '#a8cdb8', 190], [900, '#f7d98a', 200]];
    for (const [x, tone, h] of row) gable(g, tone, '#a8452f', '#5a6a78', x, 890, 104, h);
    ground(g, '#7aa85c', [[0, 886], [500, 880], [1000, 886]]);
    // The maypole.
    box(g, '#fff', 770, 420, 15, 500);
    for (let k = 0; k < 16; k++) shape(g, '#1f6fb5', [[770, 434 + k * 30], [785, 422 + k * 30], [785, 436 + k * 30], [770, 448 + k * 30]]);
    g.strokeStyle = '#3f7a45';
    g.lineWidth = 15;
    g.beginPath();
    g.ellipse(778, 470, 60, 15, 0, 0, Math.PI * 2);
    g.stroke();
    // A beer table.
    box(g, '#a86f3f', 60, 916, 420, 17);
    for (const x of [100, 430]) line(g, '#7a4a28', 11, [[x, 930], [x - 9, 1002]]);
    for (const x of [130, 240, 350]) {
      path(g, '#f3a81f', (p) => p.roundRect(x, 846, 56, 72, 6));
      for (const d of [12, 28, 44]) line(g, '#ffd36a', 6, [[x + d, 866], [x + d, 906]]);
      g.strokeStyle = '#ffe9b0';
      g.lineWidth = 9;
      g.beginPath();
      g.arc(x + 58, 882, 17, -Math.PI / 2, Math.PI / 2);
      g.stroke();
      for (const [dx, r] of [[8, 13], [28, 17], [48, 13]]) disc(g, '#fffaf0', x + dx, 844, r);
    }
    disc(g, '#b5653a', 210, 900, 17, 0.8);
    for (let k = 0; k < 9; k++) {
      const x = k * 60;
      for (let r = 0; r < 2; r++) shape(g, (k + r) % 2 ? '#fff' : '#1f6fb5', [[540 + x * 0.9, 950 + r * 26], [567 + x * 0.9, 937 + r * 26], [594 + x * 0.9, 950 + r * 26], [567 + x * 0.9, 963 + r * 26]]);
    }
  },
};

const amsterdam: PlaceScene = {
  sky: ['#4f7fa8', '#c0d5d3', '#fbe3bd'],
  trail: '#fff',
  band: '#3a2430',
  ink: '#ffb14a',
  paint: (g) => {
    sun(g, '#fff3cf', 720, 380, 80);
    cloud(g, '#fff6e8', 260, 350, 1.3);
    const tones = ['#7a3a30', '#c4623f', '#3f4a5c', '#d9a05a', '#8c4a3a', '#4f6b5c', '#b5503a', '#e8cfa0'];
    tones.forEach((tone, i) => {
      const x = i * 125;
      const y = 460 + ((i * 47) % 70);
      box(g, tone, x + 2, y, 121, 400);
      path(g, tone, (p) => {
        if (i % 3 === 0) {
          p.moveTo(x + 2, y + 2);
          for (const [dx, dy] of [[22, 0], [22, -34], [42, -34], [42, -66], [82, -66], [82, -34], [102, -34], [102, 0], [121, 0]]) p.lineTo(x + dx, y + dy);
        } else if (i % 3 === 1) {
          p.moveTo(x + 2, y + 2);
          p.quadraticCurveTo(x + 34, y - 10, x + 36, y - 60);
          p.quadraticCurveTo(x + 62, y - 96, x + 88, y - 60);
          p.quadraticCurveTo(x + 90, y - 10, x + 121, y + 2);
        } else {
          p.moveTo(x + 2, y + 2);
          p.lineTo(x + 62, y - 74);
          p.lineTo(x + 121, y + 2);
        }
      });
      box(g, '#fff6e6', x + 2, y - 2, 121, 9);
      windows(g, '#fff6e6', x + 14, y + 26, 3, 4, 34, 82, 28, 62);
      windows(g, i % 2 ? '#ffd88a' : '#4a5a6b', x + 18, y + 30, 3, 4, 34, 82, 20, 54);
      box(g, '#fff6e6', x + 58, y - 44, 8, 24);
    });
    box(g, '#8a7a72', 0, 842, 1000, 26);
    box(g, '#3f6b7a', 0, 866, 1000, 136);
    tones.forEach((tone, i) => {
      g.globalAlpha = 0.4;
      box(g, tone, i * 125 + 14, 868, 96, 54 + ((i * 31) % 40));
      g.globalAlpha = 1;
    });
    // The bridge with a bicycle on it.
    path(g, '#a8705a', (p) => {
      p.moveTo(300, 1002);
      p.lineTo(300, 890);
      p.quadraticCurveTo(650, 800, 1002, 890);
      p.lineTo(1002, 1002);
    });
    for (const x of [470, 650, 830]) dome(g, '#2a4a58', x, 1002, 66, x === 650 ? 1.15 : 0.95);
    g.strokeStyle = '#fff1dc';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(300, 890);
    g.quadraticCurveTo(650, 800, 1002, 890);
    g.stroke();
    const ink = '#1d1a22';
    for (const x of [570, 720]) {
      g.strokeStyle = ink;
      g.lineWidth = 7;
      g.beginPath();
      g.arc(x, 800, 46, 0, Math.PI * 2);
      g.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4;
        line(g, '#6b6a78', 2, [[x - 44 * Math.cos(a), 800 - 44 * Math.sin(a)], [x + 44 * Math.cos(a), 800 + 44 * Math.sin(a)]]);
      }
    }
    line(g, '#d8372a', 9, [[570, 800], [604, 730], [694, 730], [640, 800], [570, 800]]);
    line(g, '#d8372a', 9, [[604, 730], [640, 800]]);
    line(g, '#d8372a', 9, [[720, 800], [688, 706]]);
    line(g, ink, 8, [[688, 706], [664, 700]]);
    line(g, ink, 11, [[586, 714], [620, 714]]);
    path(g, '#c98a45', (p) => p.roundRect(700, 706, 60, 40, 8));
    for (const [x, y, c] of [[712, 696, '#e8408a'], [732, 686, '#ffd23f'], [752, 698, '#f2703a'], [722, 674, '#e8408a'], [744, 672, '#fff']] as const) disc(g, c, x, y, 12);
    path(g, '#2f5a45', (p) => {
      p.moveTo(40, 920);
      p.lineTo(260, 920);
      p.lineTo(246, 966);
      p.lineTo(56, 966);
    });
    box(g, '#f3dcae', 76, 886, 140, 36);
    windows(g, '#4a5a6b', 88, 894, 4, 1, 32, 1, 21, 17);
  },
};

const athens: PlaceScene = {
  sky: ['#2a5fa0', '#e8a58a', '#fddcae'],
  trail: '#fff',
  band: '#1f4a86',
  ink: '#ffe6bd',
  paint: (g) => {
    sun(g, '#fff3cf', 240, 450, 90);
    ground(g, '#c49a94', [[0, 740], [240, 660], [600, 720], [1000, 660]]);
    path(g, '#b8875c', (p) => {
      p.moveTo(130, 880);
      p.lineTo(210, 690);
      p.lineTo(330, 640);
      p.lineTo(870, 630);
      p.lineTo(950, 720);
      p.lineTo(1000, 860);
    });
    for (const [x, y, w] of [[240, 700, 90], [420, 690, 120], [640, 700, 100], [820, 690, 80]]) shape(g, '#9a6c47', [[x, y], [x + w, y - 10], [x + w * 0.8, y + 90], [x + w * 0.2, y + 110]]);
    // The Parthenon.
    const marble = '#fff3dc';
    const shade = '#d9b58c';
    box(g, shade, 330, 440, 480, 180);
    for (let i = 0; i < 8; i++) {
      const x = 326 + i * 66;
      if (i < 7) box(g, '#8a5f5a', x + 34, 446, 32, 172);
      box(g, marble, x, 440, 32, 180);
      box(g, shade, x + 21, 440, 11, 180);
      box(g, marble, x - 6, 430, 44, 13);
    }
    box(g, marble, 312, 390, 516, 42);
    for (let x = 326; x < 816; x += 33) box(g, shade, x, 400, 14, 24);
    shape(g, marble, [[300, 392], [570, 300], [840, 392]]);
    shape(g, shade, [[370, 384], [570, 316], [770, 384]]);
    for (let k = 0; k < 3; k++) box(g, k % 2 ? shade : marble, 306 - k * 11, 618 + k * 12, 528 + k * 22, 13);
    // The city at its foot.
    for (let r = 0; r < 2; r++) for (let i = 0; i < 10; i++) {
      const x = -30 + i * 108 + r * 40;
      const y = 800 + r * 70 + ((i * 31) % 26);
      box(g, ['#fff6e6', '#f7dfba', '#fbeed8'][(i + r) % 3], x, y, 104, 130);
      shape(g, i % 2 ? '#c4623f' : '#d97b4f', [[x - 6, y + 3], [x + 24, y - 26], [x + 80, y - 26], [x + 110, y + 3]]);
      for (const d of [18, 62]) box(g, '#2f6fa8', x + d, y + 20, 21, 31);
    }
    ground(g, '#6f8a4f', [[0, 960], [300, 940], [700, 970], [1000, 940]]);
    for (const [x, y, r] of [[60, 940, 50], [170, 962, 40], [880, 944, 52], [960, 930, 44]]) {
      disc(g, '#5c7a4a', x, y, r, 0.85);
      disc(g, '#7f9a66', x - 12, y - 14, r * 0.5, 0.8);
      for (const [dx, dy] of [[-16, 6], [14, -8], [8, 18]]) disc(g, '#3a3a2f', x + dx, y + dy, 5);
    }
    for (const [x, h] of [[480, 170], [530, 130], [720, 150]]) cypress(g, '#3f5a3a', x, 990, h);
  },
};

const nice: PlaceScene = {
  sky: ['#2f9fd0', '#a5e0e6', '#fff3d0'],
  trail: '#fff',
  band: '#e8604c',
  ink: '#fff6dc',
  paint: (g) => {
    sun(g, '#fff8d6', 250, 360, 88);
    ground(g, '#7fb09a', [[0, 620], [240, 590], [620, 480], [1000, 420]]);
    for (let i = 0; i < 9; i++) {
      const x = 440 + i * 66;
      const y = 600 - i * 13 - ((i * 37) % 30);
      box(g, ['#f7d08a', '#f2a07a', '#fbe8c0'][i % 3], x, y, 62, 160);
      shape(g, '#c4583a', [[x - 4, y + 2], [x + 12, y - 19], [x + 50, y - 19], [x + 66, y + 2]]);
      windows(g, '#4a8a96', x + 12, y + 18, 2, 3, 26, 36, 13, 22);
    }
    // The bay curving away.
    path(g, '#1f8fc4', (p) => {
      p.moveTo(0, 640);
      p.lineTo(420, 640);
      p.bezierCurveTo(560, 660, 520, 800, 380, 1002);
      p.lineTo(0, 1002);
    });
    path(g, '#4fc0dc', (p) => {
      p.moveTo(300, 640);
      p.lineTo(450, 640);
      p.bezierCurveTo(590, 660, 560, 800, 430, 1002);
      p.lineTo(330, 1002);
      p.bezierCurveTo(480, 800, 480, 680, 300, 640);
    });
    path(g, '#f7e6c0', (p) => {
      p.moveTo(440, 640);
      p.lineTo(500, 640);
      p.bezierCurveTo(660, 680, 640, 820, 560, 1002);
      p.lineTo(420, 1002);
      p.bezierCurveTo(560, 800, 580, 660, 440, 640);
    });
    path(g, '#f0a58a', (p) => {
      p.moveTo(500, 640);
      p.lineTo(1000, 700);
      p.lineTo(1000, 1002);
      p.lineTo(556, 1002);
      p.bezierCurveTo(650, 820, 660, 680, 500, 640);
    });
    glints(g, '#d5f2f6', 180, 670, 9, 240);
    sail(g, '#e8604c', '#fff', 130, 800, 0.9);
    sail(g, '#fff', '#fff', 290, 720, 0.5);
    // The grand hotel with its pink dome.
    box(g, '#fffaf0', 720, 600, 290, 330);
    box(g, '#e8d9c4', 960, 600, 50, 330);
    dome(g, '#f28a9a', 782, 602, 60, 1.05);
    box(g, '#fffaf0', 722, 596, 120, 17);
    line(g, '#f3c13a', 5, [[782, 506], [782, 542]]);
    shape(g, '#8aa8b0', [[850, 604], [866, 556], [1010, 556], [1010, 604]]);
    windows(g, '#4a8a96', 740, 634, 6, 4, 44, 66, 23, 42);
    for (let r = 0; r < 4; r++) box(g, '#e8d9c4', 730, 682 + r * 66, 270, 5);
    for (const [x, y, c] of [[500, 760, '#2f8fc4'], [520, 830, '#e8604c'], [496, 900, '#ffd23f'], [548, 780, '#fff']] as const) {
      const s = (y - 640) / 200;
      dome(g, c, x, y, 40 * s + 10, 0.55);
      line(g, '#fff', 4, [[x, y], [x, y + 34 * s]]);
    }
    palm(g, '#2f7a55', 640, 990, 420, 0.06);
    palm(g, '#2f7a55', 960, 1002, 300, 0.1);
  },
};

const porto: PlaceScene = {
  sky: ['#3f6fa8', '#f2a58a', '#fdd9a0'],
  trail: '#fff',
  band: '#5c2433',
  ink: '#ffd9a0',
  paint: (g) => {
    sun(g, '#fff3cf', 240, 450, 88);
    // The town climbing the hill.
    shape(g, '#a87a6a', [[0, 840], [0, 640], [420, 620], [700, 480], [1000, 420], [1000, 840]]);
    const tones = ['#f7c85c', '#e8705a', '#fff1d9', '#5fa0b8', '#f2a05a', '#f7dcb0', '#c4504a'];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
      const x = 560 - r * 80 + i * 74;
      const y = 470 + r * 82 - ((i * 29) % 40);
      if (x > 1000) continue;
      box(g, tones[(i * 2 + r * 3) % 7], x, y, 71, 210);
      shape(g, '#b84f33', [[x - 4, y + 2], [x + 12, y - 22], [x + 59, y - 22], [x + 75, y + 2]]);
      windows(g, '#fff', x + 9, y + 15, 2, 2, 31, 50, 20, 34);
      windows(g, '#4a4a5c', x + 12, y + 18, 2, 2, 31, 50, 14, 28);
    }
    // The church tower.
    box(g, '#d9c4b0', 760, 260, 46, 230);
    box(g, '#d9c4b0', 750, 330, 66, 13);
    dome(g, '#d9c4b0', 783, 262, 23, 1.6);
    for (const y of [310, 390]) arch(g, '#6b5a5c', 783, y + 14, 17, 36);
    // The iron bridge.
    const iron = '#3f4658';
    box(g, iron, -10, 520, 640, 17);
    g.strokeStyle = iron;
    g.lineWidth = 15;
    g.beginPath();
    g.moveTo(20, 830);
    g.quadraticCurveTo(290, 330, 560, 830);
    g.stroke();
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(70, 830);
    g.quadraticCurveTo(290, 420, 510, 830);
    g.stroke();
    for (let i = 1; i < 14; i++) {
      const t = i / 14;
      const y = (1 - t) ** 2 * 830 + 2 * t * (1 - t) * 330 + t * t * 830;
      const y2 = (1 - t) ** 2 * 830 + 2 * t * (1 - t) * 420 + t * t * 830;
      line(g, iron, 4, [[20 + 540 * t, Math.min(y, 530)], [20 + 540 * t, y]]);
      line(g, iron, 4, [[20 + 540 * t, y], [70 + 440 * t, y2]]);
      line(g, iron, 4, [[70 + 440 * t, y2], [70 + 440 * t, Math.max(y2, 772)]]);
    }
    box(g, iron, -10, 770, 610, 13);
    path(g, '#ffd23f', (p) => p.roundRect(220, 486, 130, 36, 7));
    windows(g, iron, 230, 494, 5, 1, 24, 1, 17, 15);
    box(g, '#c9a58a', 0, 826, 1000, 18);
    box(g, '#2f6f8f', 0, 842, 1000, 160);
    glints(g, '#fdd9a0', 250, 856, 5, 260);
    // A boat with barrels of port.
    line(g, '#4a2a22', 9, [[680, 920], [680, 660]]);
    path(g, '#fff1d9', (p) => {
      p.moveTo(600, 700);
      p.lineTo(770, 684);
      p.quadraticCurveTo(800, 780, 760, 850);
      p.lineTo(612, 850);
      p.quadraticCurveTo(630, 780, 600, 700);
    });
    path(g, '#8c2433', (p) => {
      p.moveTo(688, 744);
      p.quadraticCurveTo(714, 744, 714, 776);
      p.quadraticCurveTo(708, 796, 692, 798);
      p.lineTo(692, 818);
      p.lineTo(706, 822);
      p.lineTo(672, 822);
      p.lineTo(684, 818);
      p.lineTo(684, 798);
      p.quadraticCurveTo(662, 790, 662, 744);
    });
    for (let k = 0; k < 5; k++) {
      disc(g, '#a86a3a', 600 + k * 46, 892, 24);
      disc(g, '#7a4424', 600 + k * 46, 892, 15);
    }
    path(g, '#4a2a22', (p) => {
      p.moveTo(500, 870);
      p.quadraticCurveTo(560, 912, 700, 912);
      p.quadraticCurveTo(840, 910, 900, 860);
      p.quadraticCurveTo(870, 960, 790, 966);
      p.lineTo(600, 966);
      p.quadraticCurveTo(530, 956, 500, 870);
    });
    line(g, '#ffd23f', 6, [[524, 900], [600, 930], [790, 930], [880, 894]]);
  },
};

const varna: PlaceScene = {
  sky: ['#2f86b8', '#9fdbe0', '#fdeec4'],
  trail: '#fff',
  band: '#12507a',
  ink: '#ffdf8a',
  paint: (g) => {
    sun(g, '#fff6cf', 240, 380, 86);
    cloud(g, '#fff', 420, 320, 1);
    ground(g, '#7fb08a', [[0, 640], [300, 590], [700, 560], [1000, 520]]);
    // The cathedral with its green and gold domes.
    const wall = '#f3dfc0';
    const shade = '#d3b48a';
    box(g, wall, 560, 540, 360, 210);
    box(g, shade, 850, 540, 70, 210);
    for (let y = 560; y < 750; y += 30) line(g, '#c98a64', 5, [[562, y], [918, y]]);
    for (let x = 590; x < 900; x += 52) arch(g, '#6b4a42', x, 700, 23, 80);
    for (const [x, r, y] of [[600, 40, 520], [880, 40, 520]]) {
      box(g, wall, x - r * 0.8, y - 30, r * 1.6, 60);
      dome(g, '#3f8f7a', x, y - 28, r, 1.15);
      line(g, '#f3c13a', 5, [[x, y - 104], [x, y - 72]]);
    }
    box(g, wall, 670, 440, 140, 110);
    for (let x = 688; x < 810; x += 27) arch(g, '#6b4a42', x, 530, 14, 64);
    dome(g, '#3f8f7a', 740, 444, 86, 1.05);
    path(g, '#62ad96', (p) => p.ellipse(712, 404, 20, 42, 0.35, 0, Math.PI * 2));
    dome(g, '#f3c13a', 740, 360, 24, 1.3);
    line(g, '#f3c13a', 6, [[740, 280], [740, 334]]);
    line(g, '#f3c13a', 5, [[727, 296], [753, 296]]);
    // The Sea Garden.
    for (let i = 0; i < 14; i++) {
      const [x, y] = [370 + i * 50, 756 + ((i * 17) % 16)];
      disc(g, i % 2 ? '#3f7a55' : '#4f8f62', x, y, 44);
    }
    ground(g, '#fbe3ae', [[0, 780], [340, 790], [700, 800], [1000, 790]]);
    path(g, '#1f86b0', (p) => {
      p.moveTo(0, 680);
      p.lineTo(360, 680);
      p.quadraticCurveTo(420, 780, 620, 850);
      p.quadraticCurveTo(840, 900, 1000, 900);
      p.lineTo(1000, 1002);
      p.lineTo(0, 1002);
    });
    g.strokeStyle = '#fff';
    g.lineWidth = 8;
    g.beginPath();
    g.moveTo(362, 684);
    g.quadraticCurveTo(420, 786, 620, 856);
    g.quadraticCurveTo(840, 906, 1000, 906);
    g.stroke();
    glints(g, '#d3f0f0', 190, 700, 5, 230);
    for (const [x, y, c] of [[560, 814, '#e8604c'], [690, 838, '#ffd23f'], [830, 852, '#2f8fc4'], [940, 856, '#e8604c']] as const) {
      line(g, '#fff', 5, [[x, y + 10], [x, y - 46]]);
      dome(g, c, x, y - 32, 40, 0.65);
    }
    // The lighthouse at the end of its pier.
    path(g, '#a89a8a', (p) => p.roundRect(-20, 830, 330, 34, 10));
    shape(g, '#fffaf0', [[206, 834], [218, 650], [266, 650], [278, 834]]);
    shape(g, '#d8372a', [[210, 780], [214, 724], [270, 724], [274, 780]]);
    box(g, '#33424a', 208, 640, 68, 11);
    box(g, '#ffd23f', 224, 606, 36, 36);
    dome(g, '#d8372a', 242, 608, 25);
    // Dolphins.
    for (const [x, y, s] of [[480, 950, 1], [640, 970, 0.75]]) {
      path(g, '#3f6480', (p) => {
        p.moveTo(x - 86 * s, y + 20 * s);
        p.quadraticCurveTo(x - 40 * s, y - 80 * s, x + 40 * s, y - 50 * s);
        p.lineTo(x + 92 * s, y - 16 * s);
        p.quadraticCurveTo(x + 60 * s, y - 14 * s, x + 44 * s, y - 14 * s);
        p.quadraticCurveTo(x - 20 * s, y - 30 * s, x - 86 * s, y + 20 * s);
      });
      shape(g, '#3f6480', [[x - 24 * s, y - 52 * s], [x - 34 * s, y - 92 * s], [x + 12 * s, y - 58 * s]]);
    }
    glints(g, '#fff', 480, 976, 1, 210);
    // Gulls.
    for (const [x, y, s] of [[420, 470, 0.9], [490, 510, 0.6], [350, 540, 0.7]]) line(g, '#fff', 6 * s, [[x - 32 * s, y - 13 * s], [x - 14 * s, y - 17 * s], [x, y], [x + 14 * s, y - 17 * s], [x + 32 * s, y - 13 * s]]);
  },
};

const newYork: PlaceScene = {
  sky: ['#2f3f7a', '#c4688a', '#fba66a', '#fdd99a'],
  trail: '#fff0d6',
  band: '#1c2747',
  ink: '#ffcf6a',
  paint: (g) => {
    sun(g, '#fff0c4', 240, 560, 96);
    blocks(g, '#a8648a', '#fdc68a', 840, [[0, 620, 70], [80, 560, 60], [150, 640, 80], [330, 590, 70], [560, 610, 70], [860, 580, 60], [930, 530, 80]]);
    const near = '#4a3a6b';
    const lit = '#ffd36a';
    // The Empire State.
    for (const [w, y] of [[150, 640], [116, 500], [84, 330], [54, 280], [26, 240]]) box(g, near, 480 - w / 2, y, w, 860 - y);
    shape(g, near, [[472, 242], [480, 110], [488, 242]]);
    windows(g, lit, 448, 350, 4, 14, 18, 34, 8, 17);
    // The Chrysler.
    box(g, '#5c4a80', 680, 430, 90, 430);
    windows(g, lit, 692, 460, 4, 12, 20, 32, 8, 16);
    for (let k = 0; k < 5; k++) dome(g, k % 2 ? '#8f86b5' : '#c9c4de', 725, 434 - k * 24, 45 - k * 8, 1.2);
    shape(g, '#c9c4de', [[717, 330], [725, 210], [733, 330]]);
    blocks(g, '#3f3160', lit, 870, [[-10, 700, 90], [86, 660, 76], [250, 690, 90], [580, 700, 84], [790, 640, 84], [880, 690, 130]]);
    // Water tower.
    for (const x of [262, 290, 318]) line(g, '#2a2044', 5, [[x, 692], [x, 660]]);
    box(g, '#7a4a45', 258, 612, 64, 50);
    shape(g, '#5c3530', [[252, 614], [290, 584], [328, 614]]);
    box(g, '#2f4a7a', 0, 860, 1000, 142);
    glints(g, '#fba66a', 240, 876, 5, 240);
    // Liberty on her island.
    const green = '#6fb5a0';
    const dark = '#4a8f80';
    path(g, '#3a5a4a', (p) => p.ellipse(840, 966, 190, 30, 0, 0, Math.PI * 2));
    shape(g, '#d9b98a', [[780, 960], [796, 830], [884, 830], [900, 960]]);
    box(g, '#ecd2a0', 786, 820, 108, 15);
    path(g, green, (p) => {
      p.moveTo(800, 822);
      p.quadraticCurveTo(808, 700, 820, 640);
      p.lineTo(862, 640);
      p.quadraticCurveTo(876, 720, 880, 822);
    });
    for (const x of [820, 838, 856]) line(g, dark, 5, [[x + 2, 670], [x - 4, 816]]);
    line(g, green, 17, [[824, 652], [796, 590], [798, 540]]);
    shape(g, dark, [[784, 540], [812, 540], [806, 516], [790, 516]]);
    path(g, '#ffd23f', (p) => {
      p.moveTo(786, 516);
      p.quadraticCurveTo(782, 490, 798, 470);
      p.quadraticCurveTo(814, 490, 810, 516);
    });
    disc(g, green, 842, 616, 19, 1.2);
    for (let k = -3; k <= 3; k++) line(g, green, 5, [[842, 602], [842 + k * 13, 566 + Math.abs(k) * 5]]);
    shape(g, dark, [[862, 676], [896, 664], [902, 716], [868, 726]]);
    line(g, green, 14, [[858, 656], [880, 706]]);
    // The yellow cab of the water.
    path(g, '#ffc72f', (p) => {
      p.moveTo(330, 930);
      p.lineTo(600, 930);
      p.lineTo(580, 976);
      p.lineTo(356, 976);
    });
    box(g, '#ffc72f', 380, 898, 170, 34);
    windows(g, '#22304f', 392, 906, 5, 1, 31, 1, 21, 17);
    for (let k = 0; k < 17; k++) box(g, k % 2 ? '#22304f' : '#fff', 340 + k * 15, 940, 15, 9);
  },
};

const sanFrancisco: PlaceScene = {
  sky: ['#2f6f9f', '#f0a08a', '#fdd9b0'],
  trail: '#fff',
  band: '#a8321f',
  ink: '#ffe3c0',
  paint: (g) => {
    sun(g, '#fff3da', 480, 520, 92);
    ground(g, '#9a7f96', [[0, 680], [260, 600], [560, 670], [1000, 590]]);
    box(g, '#2f7f9a', 0, 680, 1000, 322);
    glints(g, '#fdd9b0', 480, 700, 6, 240);
    const red = '#d8452a';
    const dark = '#a8321f';
    const deck = 720;
    // Cables.
    const cable = (x0: number, y0: number, x1: number, y1: number, sag: number) => {
      const at = (t: number) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * sag] as const;
      for (let i = 1; i < 16; i++) {
        const [x, y] = at(i / 16);
        line(g, '#e8705a', 3, [[x, y], [x, deck]]);
      }
      line(g, dark, 9, Array.from({ length: 31 }, (_, i) => at(i / 30)));
    };
    cable(-160, 640, 250, 300, 60);
    cable(250, 300, 760, 380, 340);
    cable(760, 380, 1080, 680, 50);
    const tower = (x: number, top: number, w: number) => {
      box(g, red, x - w, top, w * 0.5, 880 - top);
      box(g, red, x + w * 0.5, top, w * 0.5, 880 - top);
      box(g, dark, x - w * 0.62, top, w * 0.12, 880 - top);
      box(g, dark, x + w * 0.88, top, w * 0.12, 880 - top);
      for (const d of [0.02, 0.22, 0.42, 0.62]) box(g, red, x - w, top + (deck - top) * d + 6, w * 2, 26);
      box(g, '#c4b5a8', x - w * 1.4, 874, w * 2.8, 40);
    };
    tower(250, 280, 52);
    tower(760, 366, 38);
    box(g, dark, 0, deck, 1000, 26);
    box(g, red, 0, deck, 1000, 11);
    for (let x = 6; x < 1000; x += 34) line(g, dark, 4, [[x, deck + 26], [x + 17, deck + 11], [x + 34, deck + 26]]);
    // Fog rolling through.
    g.globalAlpha = 0.86;
    for (const [x, y, s] of [[90, 770, 2.2], [400, 800, 2.4], [660, 776, 2], [920, 800, 2.4]]) cloud(g, '#fff3e6', x, y, s);
    g.globalAlpha = 1;
    // Painted ladies and a cable car on the hill.
    ground(g, '#5f8a5c', [[0, 900], [300, 900], [700, 980], [1000, 1002]]);
    const homes: [number, string, string, number][] = [[-10, '#f7a0a8', '#8c4a5c', 160], [88, '#8fc4d9', '#3f5f7a', 150], [186, '#fbe08a', '#a8703a', 146], [284, '#a8d3a0', '#4a7a55', 130]];
    homes.forEach(([x, wall, roof, h]) => {
      gable(g, wall, roof, '#fffaf0', x, 1002, 96, h);
      box(g, '#fffaf0', x + 32, 1002 - h - 26, 30, 30);
    });
    shape(g, '#6b6478', [[430, 1002], [1000, 880], [1000, 1002]]);
    g.save();
    g.translate(730, 930);
    g.rotate(-0.21);
    path(g, '#8c2433', (p) => p.roundRect(-120, -90, 250, 92, 10));
    box(g, '#f3c13a', -120, -44, 250, 7);
    windows(g, '#fff3cf', -106, -82, 6, 1, 39, 1, 28, 32);
    box(g, '#f7e6c4', -132, -106, 274, 17);
    for (const x of [-70, 80]) disc(g, '#22202b', x, 4, 15);
    g.restore();
  },
};

const losAngeles: PlaceScene = {
  sky: ['#7a3f96', '#f2609a', '#ffa35c', '#ffdc8a'],
  trail: '#fff0dc',
  band: '#3a1f5c',
  ink: '#ffc46a',
  paint: (g) => {
    sun(g, '#fff0a8', 500, 560, 170);
    ground(g, '#a84a8a', [[0, 640], [240, 560], [560, 620], [800, 540], [1000, 600]]);
    // An observatory on the ridge.
    box(g, '#fff1dc', 720, 510, 170, 60);
    dome(g, '#4a7a86', 805, 512, 42);
    dome(g, '#4a7a86', 736, 512, 19);
    dome(g, '#4a7a86', 874, 512, 19);
    ground(g, '#7a357a', [[0, 720], [300, 640], [640, 700], [1000, 640]]);
    blocks(g, '#5c2f70', '#ffc46a', 800, [[340, 600, 46], [392, 540, 50], [448, 500, 44], [498, 560, 50], [554, 520, 46], [606, 610, 50]]);
    ground(g, '#4a2563', [[0, 790], [300, 770], [700, 790], [1000, 760]]);
    // The pier with its wheel.
    box(g, '#e8705a', 0, 820, 1000, 182);
    glints(g, '#ffdc8a', 500, 830, 7, 330);
    box(g, '#3a1f5c', 0, 812, 420, 15);
    for (let x = 14; x < 420; x += 44) box(g, '#3a1f5c', x, 824, 9, 90);
    g.strokeStyle = '#3a1f5c';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(200, 690, 92, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 10; k++) {
      const a = (k * Math.PI) / 5;
      line(g, '#3a1f5c', 3, [[200, 690], [200 + 92 * Math.cos(a), 690 + 92 * Math.sin(a)]]);
      disc(g, k % 2 ? '#7de8e0' : '#ffdc5c', 200 + 92 * Math.cos(a), 690 + 92 * Math.sin(a), 13);
    }
    line(g, '#3a1f5c', 9, [[156, 814], [200, 690], [244, 814]]);
    ground(g, '#fbbf7a', [[0, 960], [300, 930], [700, 910], [1000, 880]]);
    // A lifeguard hut and a surfboard.
    for (const [a, b] of [[640, 660], [760, 740]]) line(g, '#2a6f86', 9, [[a, 940], [b, 860]]);
    box(g, '#3fb0c4', 636, 780, 130, 84);
    shape(g, '#fff1dc', [[620, 784], [640, 750], [764, 750], [784, 784]]);
    box(g, '#2a4a6b', 662, 798, 46, 34);
    box(g, '#fff1dc', 620, 860, 164, 10);
    path(g, '#ffdc5c', (p) => p.ellipse(560, 880, 17, 80, 0.12, 0, Math.PI * 2));
    line(g, '#e8408a', 5, [[568, 806], [552, 954]]);
    const tall = (x: number, y: number, h: number) => palm(g, '#2a1445', x, y, h, 0.03);
    for (const [x, y, h] of [[70, 990, 640], [150, 1000, 520], [860, 980, 700], [940, 1000, 560], [790, 990, 440]]) {
      line(g, '#2a1445', 13, [[x, y], [x + h * 0.02, y - h * 0.7]]);
      g.save();
      g.beginPath();
      g.rect(x - 220, y - h - 130, 440, 330);
      g.clip();
      tall(x + h * 0.01, y - h * 0.62, h * 0.4);
      g.restore();
    }
  },
};

const lasVegas: PlaceScene = {
  sky: ['#1a1040', '#5a1f7a', '#d93f86', '#ff9a5c'],
  trail: '#ffe3c0',
  band: '#1a1040',
  ink: '#ffd23f',
  paint: (g) => {
    for (let i = 0; i < 26; i++) disc(g, '#ffe9d0', (i * 211) % 1000, 10 + ((i * 89) % 360), 2 + (i % 3));
    ground(g, '#7a2f70', [[0, 660], [240, 580], [500, 650], [760, 570], [1000, 630]]);
    // Pyramid, needle, wheel, fountain hotel.
    shape(g, '#3a2a70', [[30, 830], [200, 560], [370, 830]]);
    shape(g, '#2a1d58', [[200, 560], [370, 830], [250, 830]]);
    for (let k = 1; k < 7; k++) line(g, '#ffc46a', 3, [[200 - k * 24, 560 + k * 38], [200 + k * 7, 560 + k * 38]]);
    shape(g, 'rgba(255,240,170,.28)', [[192, 562], [208, 562], [270, -900], [130, -900]]);
    shape(g, '#5c3f9a', [[838, 830], [854, 420], [870, 420], [886, 830]]);
    path(g, '#ff6fae', (p) => p.ellipse(862, 420, 52, 17, 0, 0, Math.PI * 2));
    box(g, '#5c3f9a', 830, 384, 64, 30);
    line(g, '#ffd23f', 6, [[862, 384], [862, 280]]);
    g.strokeStyle = '#7de8f2';
    g.lineWidth = 11;
    g.beginPath();
    g.arc(690, 690, 112, 0, Math.PI * 2);
    g.stroke();
    for (let k = 0; k < 14; k++) {
      const a = (k * Math.PI) / 7;
      line(g, '#5fa8d9', 2, [[690, 690], [690 + 108 * Math.cos(a), 690 + 108 * Math.sin(a)]]);
      disc(g, '#ff8fc4', 690 + 112 * Math.cos(a), 690 + 112 * Math.sin(a), 11);
    }
    line(g, '#7de8f2', 9, [[630, 830], [690, 690], [750, 830]]);
    blocks(g, '#4a2f86', '#ffd23f', 840, [[400, 580, 70], [476, 520, 80], [562, 610, 60], [920, 600, 90], [-10, 700, 60]]);
    ground(g, '#a8486a', [[0, 836], [500, 826], [1000, 836]]);
    shape(g, '#3a2348', [[430, 830], [570, 830], [860, 1002], [140, 1002]]);
    for (const [y, w, h] of [[850, 7, 20], [890, 11, 30], [944, 17, 50]]) box(g, '#ffd23f', 500 - w / 2, y, w, h);
    // A sign to be welcomed by: the shape only.
    for (const x of [196, 330]) box(g, '#d5dce3', x, 700, 13, 270);
    path(g, '#fff6e6', (p) => {
      p.moveTo(130, 720);
      p.quadraticCurveTo(270, 660, 410, 720);
      p.lineTo(384, 830);
      p.lineTo(270, 876);
      p.lineTo(156, 830);
    });
    g.strokeStyle = '#2f8fd9';
    g.lineWidth = 7;
    g.beginPath();
    g.moveTo(144, 728);
    g.quadraticCurveTo(270, 676, 396, 728);
    g.lineTo(374, 822);
    g.lineTo(270, 862);
    g.lineTo(166, 822);
    g.closePath();
    g.stroke();
    for (let k = 0; k < 7; k++) disc(g, '#e8303f', 180 + k * 30, 742 - Math.sin((k * Math.PI) / 6) * 14, 13);
    path(g, '#e8303f', (p) => p.roundRect(190, 768, 160, 34, 9));
    path(g, '#2f8fd9', (p) => p.roundRect(220, 814, 100, 17, 7));
    path(g, '#ffd23f', (p) => {
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8 - Math.PI / 2;
        const r = k % 2 ? 15 : 46;
        p.lineTo(270 + r * Math.cos(a), 646 + r * Math.sin(a));
      }
    });
    for (let k = 0; k < 19; k++) disc(g, k % 2 ? '#ffd23f' : '#fff', 130 + k * 15.5, 711 - Math.sin((k * Math.PI) / 18) * 30, 5);
    palm(g, '#1a1040', 930, 1002, 400, -0.1);
    palm(g, '#1a1040', 60, 1002, 330, 0.06);
  },
};

const miami: PlaceScene = {
  sky: ['#2fa8c4', '#a0e5dc', '#ffe3d0'],
  trail: '#fff',
  band: '#f2608a',
  ink: '#fff6e6',
  paint: (g) => {
    sun(g, '#fff6d0', 240, 370, 86);
    cloud(g, '#fff', 480, 330, 1.2);
    blocks(g, '#a3d3d6', '#fff', 800, [[40, 560, 60], [110, 500, 54], [172, 600, 66], [850, 520, 60], [920, 580, 80]]);
    // Art deco hotels.
    const deco = (x: number, y: number, w: number, tone: string, trim: string, fin: string) => {
      box(g, tone, x, y, w, 880 - y);
      box(g, trim, x + w / 2 - 28, y - 60, 56, 880 - y + 60);
      box(g, fin, x + w / 2 - 9, y - 110, 18, 330);
      for (let r = 0; r < Math.floor((860 - y) / 82); r++) {
        const wy = y + 28 + r * 82;
        for (const [wx, ww] of [[x + 14, w / 2 - 56], [x + w / 2 + 42, w / 2 - 56]]) {
          box(g, '#2f7f96', wx, wy, ww, 36);
          line(g, '#fff', 3, [[wx + ww / 2, wy], [wx + ww / 2, wy + 36]]);
          box(g, trim, wx - 9, wy - 13, ww + 18, 9);
        }
      }
      box(g, trim, x - 5, y - 7, w + 10, 13);
    };
    deco(-20, 540, 250, '#ffc4a0', '#fff6e6', '#2fb0b0');
    deco(236, 460, 250, '#ff9ab5', '#fff6e6', '#ffd23f');
    deco(492, 520, 240, '#a0e0d0', '#fff6e6', '#f2608a');
    deco(738, 440, 280, '#ffe08a', '#fff6e6', '#2f9fc4');
    ground(g, '#7fc48a', [[0, 866], [500, 860], [1000, 866]]);
    ground(g, '#fbe6c0', [[0, 906], [300, 890], [700, 900], [1000, 890]]);
    // A flamingo and a turquoise convertible.
    path(g, '#2fb0b8', (p) => {
      p.moveTo(520, 950);
      p.quadraticCurveTo(510, 900, 570, 894);
      p.lineTo(690, 888);
      p.lineTo(720, 850);
      p.lineTo(730, 850);
      p.lineTo(720, 890);
      p.lineTo(860, 890);
      p.quadraticCurveTo(906, 880, 916, 890);
      p.quadraticCurveTo(904, 920, 910, 950);
    });
    path(g, '#fff6e6', (p) => p.roundRect(730, 876, 130, 17, 7));
    box(g, '#fff6e6', 516, 920, 392, 9);
    disc(g, '#fff3b0', 536, 912, 11);
    for (const x of [600, 830]) {
      disc(g, '#22202b', x, 954, 33);
      disc(g, '#fff', x, 954, 20);
      disc(g, '#b8c4cc', x, 954, 10);
    }
    const pink = '#ff6f96';
    path(g, pink, (p) => {
      p.moveTo(170, 850);
      p.quadraticCurveTo(196, 800, 262, 814);
      p.quadraticCurveTo(320, 830, 330, 860);
      p.quadraticCurveTo(250, 884, 200, 876);
      p.quadraticCurveTo(170, 870, 170, 850);
    });
    g.strokeStyle = pink;
    g.lineWidth = 15;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(186, 846);
    g.bezierCurveTo(130, 800, 230, 760, 190, 700);
    g.quadraticCurveTo(176, 680, 156, 694);
    g.stroke();
    disc(g, pink, 160, 696, 16);
    shape(g, '#2a2228', [[148, 696], [128, 720], [140, 726], [158, 708]]);
    disc(g, '#2a2228', 162, 692, 3.4);
    line(g, '#f2608a', 7, [[240, 870], [240, 990]]);
    line(g, '#f2608a', 7, [[256, 870], [292, 910], [246, 930]]);
    palm(g, '#1f7a5c', 420, 980, 470, 0.1);
    palm(g, '#1f7a5c', 950, 990, 400, -0.12);
    palm(g, '#1f7a5c', 40, 1000, 360, 0.06);
  },
};

const chicago: PlaceScene = {
  sky: ['#2f5f96', '#9fc4d9', '#fbdcc0'],
  trail: '#fff',
  band: '#1f3f66',
  ink: '#ffd9b0',
  paint: (g) => {
    sun(g, '#fff3da', 220, 430, 82);
    blocks(g, '#8fa9c0', '#fbdcc0', 830, [[0, 620, 80], [90, 540, 70], [170, 600, 80], [800, 560, 70], [880, 500, 60], [946, 610, 70]]);
    // The black stepped tower.
    const black = '#2f3a4f';
    for (const [x, y, w] of [[380, 560, 170], [380, 440, 130], [408, 330, 110], [430, 250, 70]]) box(g, black, x, y, w, 870 - y);
    for (let y = 280; y < 860; y += 22) line(g, '#4a5a75', 3, [[y > 560 ? 384 : y > 440 ? 384 : y > 330 ? 412 : 434, y], [y > 560 ? 546 : y > 440 ? 506 : y > 330 ? 514 : 496, y]]);
    for (const x of [446, 484]) {
      box(g, '#fff', x - 4, 150, 8, 100);
      box(g, '#d8372a', x - 4, 170, 8, 24);
    }
    // The one with the crossed braces.
    shape(g, '#4a5a70', [[620, 870], [644, 340], [736, 340], [760, 870]]);
    for (let k = 0; k < 5; k++) {
      const [y0, y1] = [350 + k * 104, 454 + k * 104];
      const half = (y: number) => 46 + ((y - 340) / 530) * 24;
      line(g, '#8fa3b8', 5, [[690 - half(y0), y0], [690 + half(y1), y1]]);
      line(g, '#8fa3b8', 5, [[690 + half(y0), y0], [690 - half(y1), y1]]);
      line(g, '#8fa3b8', 4, [[690 - half(y0), y0], [690 + half(y0), y0]]);
    }
    for (const x of [670, 710]) line(g, '#fff', 6, [[x, 340], [x, 250]]);
    // Corn-cob towers.
    for (const x of [230, 316]) {
      box(g, '#e3cfb5', x - 34, 560, 68, 300);
      for (let y = 566; y < 850; y += 19) for (const d of [-26, 0, 26]) disc(g, '#b59a7d', x + d, y + 8, 13, 0.5);
    }
    // The elevated train.
    box(g, '#6b4a3a', 0, 786, 1000, 19);
    for (let x = 30; x < 1000; x += 130) {
      box(g, '#6b4a3a', x, 800, 13, 100);
      line(g, '#6b4a3a', 7, [[x + 6, 846], [x + 44, 804]]);
      line(g, '#6b4a3a', 7, [[x + 6, 846], [x - 32, 804]]);
    }
    for (const x of [520, 700, 880]) {
      path(g, '#dfe6ec', (p) => p.roundRect(x, 716, 172, 68, 9));
      box(g, '#2f6fb0', x, 762, 172, 10);
      windows(g, '#3a4a60', x + 13, 730, 5, 1, 31, 1, 22, 25);
    }
    ground(g, '#7aa06b', [[0, 890], [500, 876], [1000, 890]]);
    ground(g, '#c4b5a5', [[0, 960], [500, 930], [1000, 960]]);
    // The bean.
    const shine = g.createLinearGradient(0, 850, 0, 970);
    shine.addColorStop(0, '#dcecf5');
    shine.addColorStop(0.5, '#8fb0c9');
    shine.addColorStop(0.55, '#5f7a96');
    shine.addColorStop(1, '#e3d3c4');
    g.fillStyle = shine;
    g.beginPath();
    g.moveTo(120, 960);
    g.bezierCurveTo(90, 830, 440, 830, 420, 960);
    g.quadraticCurveTo(360, 966, 330, 938);
    g.quadraticCurveTo(270, 916, 210, 938);
    g.quadraticCurveTo(180, 966, 120, 960);
    g.fill();
    path(g, '#fff', (p) => p.ellipse(210, 890, 42, 11, -0.35, 0, Math.PI * 2));
    for (const [x, c] of [[480, '#d8372a'], [520, '#2f6fb0'], [80, '#f3a81f']] as const) {
      path(g, c, (p) => p.roundRect(x - 11, 920, 22, 34, 8));
      disc(g, '#e8b590', x, 910, 9);
      for (const d of [-5, 5]) line(g, '#2f3a4f', 7, [[x + d, 950], [x + d, 974]]);
    }
  },
};

const tokyo: PlaceScene = {
  sky: ['#1f1a4a', '#6b3a8a', '#f07a96', '#ffc4a0'],
  trail: '#ffe6e0',
  band: '#241c4a',
  ink: '#ffb0bd',
  paint: (g) => {
    sun(g, '#ffe3cf', 230, 560, 84);
    path(g, '#8a5a96', (p) => {
      p.moveTo(520, 760);
      p.quadraticCurveTo(720, 700, 790, 560);
      p.lineTo(850, 560);
      p.quadraticCurveTo(910, 690, 1040, 740);
      p.lineTo(1040, 780);
    });
    shape(g, '#ffe6e0', [[790, 560], [850, 560], [872, 600], [846, 592], [826, 612], [804, 592], [770, 604]]);
    blocks(g, '#54408a', '#ffc4a0', 860, [[-10, 620, 80], [80, 560, 60], [150, 650, 80], [240, 600, 60], [640, 640, 70], [860, 650, 60], [930, 600, 80]]);
    // Tokyo Tower.
    const red = '#f0452f';
    path(g, red, (p) => {
      p.moveTo(450, 200);
      p.lineTo(470, 200);
      p.quadraticCurveTo(486, 640, 620, 880);
      p.lineTo(560, 880);
      p.quadraticCurveTo(460, 740, 360, 880);
      p.lineTo(300, 880);
      p.quadraticCurveTo(434, 640, 450, 200);
    });
    for (let k = 0; k < 9; k++) {
      const y = 300 + k * 48;
      const half = 9 + (k * k) * 1.05 + k * 2;
      shape(g, k % 2 ? '#7a3f8a' : '#6b3a8a', [[460 - half * 0.66, y + 40], [460, y + 6], [460 + half * 0.66, y + 40]]);
    }
    for (const y of [270, 360, 450]) box(g, '#fff1e6', 440 - (y - 200) * 0.05, y, 40 + (y - 200) * 0.1, 15);
    box(g, '#fff1e6', 400, 566, 120, 38);
    box(g, '#3a2a5c', 408, 576, 104, 13);
    box(g, '#fff1e6', 432, 396, 56, 24);
    line(g, '#fff1e6', 7, [[460, 90], [460, 200]]);
    line(g, red, 7, [[460, 130], [460, 160]]);
    // Streets full of signs.
    const signs = ['#ffd23f', '#3fd9d0', '#ff5f8f', '#fff1e6', '#7a8fff'];
    for (const [x, y, w, tone] of [[-20, 640, 190, '#2b2158'], [168, 720, 110, '#382a6b'], [660, 710, 120, '#382a6b'], [780, 620, 240, '#2b2158']] as const) {
      box(g, tone, x, y, w, 390);
      windows(g, '#ffd9a0', x + 14, y + 18, Math.floor(w / 34), 9, 34, 38, 17, 20);
    }
    [[150, 690, 30, 150], [262, 760, 25, 120], [640, 750, 27, 130], [764, 670, 32, 170], [110, 830, 70, 40], [800, 830, 90, 46]].forEach(([x, y, w, h], i) => {
      path(g, signs[i % 5], (p) => p.roundRect(x, y, w, h, 6));
      if (h > w) for (let k = 0; k < h / 34 - 1; k++) {
        box(g, '#241c4a', x + w * 0.25, y + 13 + k * 32, w * 0.5, 4);
        box(g, '#241c4a', x + w * 0.44, y + 9 + k * 32, 4, 19);
        box(g, '#241c4a', x + w * 0.25, y + 23 + k * 32, w * 0.5, 4);
      } else disc(g, '#241c4a', x + w / 2, y + h / 2, 11);
    });
    shape(g, '#3a3560', [[280, 880], [660, 880], [860, 1002], [100, 1002]]);
    box(g, '#3a3560', 0, 960, 1000, 42);
    for (let k = 0; k < 9; k++) shape(g, '#f3ecff', [[290 + k * 46, 912], [312 + k * 46, 912], [290 + k * 62 - 44, 960], [262 + k * 62 - 44, 960]]);
    for (const [x, y, c] of [[340, 930, '#ff5f8f'], [430, 916, '#3fd9d0'], [540, 936, '#ffd23f'], [620, 920, '#ff5f8f']] as const) {
      line(g, '#1d1738', 11, [[x, y + 10], [x, y + 46]]);
      dome(g, c, x, y + 4, 34, 0.65);
    }
    // Lanterns and blossom.
    line(g, '#2a1a2f', 11, [[1010, 230], [900, 290], [820, 280]]);
    [[900, 280, 32], [840, 276, 25], [950, 250, 34], [806, 288, 19], [980, 290, 26]].forEach(([x, y, r], i) => {
      disc(g, i % 2 ? '#ff9ab5' : '#ffc4d2', x, y, r);
      disc(g, '#fff', x - r * 0.2, y - r * 0.2, r * 0.36);
    });
  },
};

const bangkok: PlaceScene = {
  sky: ['#7a2f6b', '#f0705a', '#ffc46a'],
  trail: '#fff3da',
  band: '#4a1f4f',
  ink: '#ffcf6a',
  paint: (g) => {
    sun(g, '#fff3b8', 250, 520, 104);
    blocks(g, '#c4586a', '#ffc46a', 820, [[0, 660, 70], [80, 620, 50], [860, 600, 60], [930, 650, 80]]);
    const stone = '#fbe3c0';
    const shade = '#d9a88a';
    const accents = ['#3f9a8a', '#e8604c', '#f3b83c'];
    // Wat Arun's spires.
    const prang = (x: number, base: number, h: number) => {
      const w = h * 0.5;
      for (let k = 0; k < 5; k++) {
        const kw = w * (1 - k * 0.15);
        const y = base - (k + 1) * h * 0.085;
        box(g, k % 2 ? shade : stone, x - kw / 2, y, kw, h * 0.09);
        for (let i = 0; i < kw / 21 - 1; i++) disc(g, accents[(i + k) % 3], x - kw / 2 + 13 + i * 21, y + h * 0.045, h * 0.011 + 2);
      }
      path(g, stone, (p) => {
        p.moveTo(x - w * 0.2, base - h * 0.42);
        p.bezierCurveTo(x - w * 0.22, base - h * 0.75, x - w * 0.12, base - h * 0.88, x, base - h);
        p.bezierCurveTo(x + w * 0.12, base - h * 0.88, x + w * 0.22, base - h * 0.75, x + w * 0.2, base - h * 0.42);
      });
      path(g, shade, (p) => {
        p.moveTo(x + w * 0.07, base - h * 0.42);
        p.bezierCurveTo(x + w * 0.09, base - h * 0.75, x + w * 0.05, base - h * 0.88, x, base - h);
        p.bezierCurveTo(x + w * 0.12, base - h * 0.88, x + w * 0.22, base - h * 0.75, x + w * 0.2, base - h * 0.42);
      });
      for (let k = 0; k < 6; k++) line(g, accents[k % 3], h * 0.012 + 1, [[x - w * 0.17 + k * 1.4, base - h * (0.48 + k * 0.07)], [x + w * 0.17 - k * 1.4, base - h * (0.48 + k * 0.07)]]);
      line(g, '#ffd23f', 5, [[x, base - h - 34], [x, base - h + 6]]);
    };
    prang(330, 820, 280);
    prang(790, 820, 280);
    prang(560, 820, 620);
    prang(420, 830, 210);
    prang(700, 830, 210);
    // Temple roofs in front.
    for (const [x, s] of [[200, 1], [900, 0.9]]) {
      for (const [k, c] of ['#d8452a', '#2f7a5c', '#d8452a'].entries()) {
        shape(g, c, [[x - (96 - k * 26) * s, 840 - k * 40 * s], [x, 840 - (92 + k * 42) * s], [x + (96 - k * 26) * s, 840 - k * 40 * s]]);
      }
      for (const d of [-1, 1]) line(g, '#ffd23f', 7 * s, [[x, 840 - 176 * s], [x + d * 98 * s, 840 - 4 * s], [x + d * 114 * s, 840 - 17 * s]]);
      line(g, '#ffd23f', 6 * s, [[x, 840 - 214 * s], [x, 840 - 172 * s]]);
      box(g, stone, x - 66 * s, 834, 132 * s, 40);
    }
    box(g, '#8c4a5c', 0, 850, 1000, 152);
    glints(g, '#ffc46a', 250, 866, 5, 260);
    // A long-tail boat.
    path(g, '#3a1a33', (p) => {
      p.moveTo(420, 910);
      p.quadraticCurveTo(640, 950, 900, 906);
      p.quadraticCurveTo(944, 896, 960, 850);
      p.quadraticCurveTo(960, 960, 880, 966);
      p.lineTo(500, 966);
      p.quadraticCurveTo(440, 956, 420, 910);
    });
    path(g, '#3f9a8a', (p) => {
      p.moveTo(540, 878);
      p.quadraticCurveTo(680, 842, 820, 878);
      p.lineTo(820, 890);
      p.lineTo(540, 890);
    });
    for (const x of [556, 680, 804]) line(g, '#ffd9a0', 5, [[x, 886], [x, 930]]);
    for (const [k, c] of ['#ff5f8f', '#ffd23f', '#fff'].entries()) line(g, c, 7, [[944, 880 - k * 7], [966 + k * 5, 916 - k * 5]]);
  },
};

const shanghai: PlaceScene = {
  sky: ['#141a4a', '#4a3a96', '#e0609a', '#ffb57a'],
  trail: '#ffe0d0',
  band: '#141a4a',
  ink: '#7de8e8',
  paint: (g) => {
    sun(g, '#ffe0b8', 220, 580, 84);
    blocks(g, '#54408f', '#ffc48a', 850, [[0, 660, 70], [80, 610, 60], [150, 690, 70], [420, 640, 60], [900, 620, 100]]);
    // The pearl tower.
    const pink = '#ff6f9a';
    line(g, '#c9b5e8', 13, [[300, 400], [300, 850]]);
    line(g, '#c9b5e8', 9, [[280, 420], [250, 850]]);
    line(g, '#c9b5e8', 9, [[320, 420], [350, 850]]);
    line(g, '#c9b5e8', 7, [[300, 180], [300, 380]]);
    line(g, '#fff', 4, [[300, 110], [300, 190]]);
    for (const [y, r] of [[270, 17], [420, 46], [720, 62]]) {
      disc(g, pink, 300, y, r);
      path(g, '#ff9ab8', (p) => p.ellipse(300 - r * 0.3, y - r * 0.3, r * 0.4, r * 0.28, -0.5, 0, Math.PI * 2));
      line(g, '#ffe0ec', r * 0.09 + 1, [[300 - r * 0.97, y + r * 0.2], [300 + r * 0.97, y + r * 0.2]]);
    }
    // The three giants.
    path(g, '#5fa0d9', (p) => {
      p.moveTo(680, 850);
      p.bezierCurveTo(670, 600, 696, 380, 710, 190);
      p.quadraticCurveTo(750, 170, 770, 210);
      p.bezierCurveTo(780, 400, 810, 600, 806, 850);
    });
    path(g, '#3f7ab5', (p) => {
      p.moveTo(770, 210);
      p.bezierCurveTo(780, 400, 810, 600, 806, 850);
      p.lineTo(750, 850);
      p.bezierCurveTo(790, 600, 720, 420, 770, 210);
    });
    for (let k = 0; k < 8; k++) line(g, '#a8d5f2', 3, [[696 - k * 1.5, 300 + k * 66], [786 + k * 2.6, 280 + k * 66]]);
    shape(g, '#7a8fd0', [[570, 850], [578, 330], [650, 330], [660, 850]]);
    shape(g, '#5a6ab0', [[630, 330], [650, 330], [660, 850], [624, 850]]);
    shape(g, '#a85f9f', [[590, 340], [638, 340], [632, 384], [597, 384]]);
    for (const [w, y] of [[110, 620], [92, 520], [72, 440], [44, 400]]) {
      box(g, '#8a70b8', 510 - w / 2, y, w, 850 - y);
      box(g, '#c4a8e0', 510 - w / 2, y, w, 7);
    }
    line(g, '#c4a8e0', 6, [[510, 340], [510, 404]]);
    windows(g, '#ffd36a', 478, 540, 4, 9, 18, 33, 8, 17);
    blocks(g, '#2f2766', '#7de8e8', 870, [[-10, 740, 90], [90, 770, 80], [400, 750, 80], [840, 720, 80], [930, 760, 90]]);
    box(g, '#1f2660', 0, 850, 1000, 152);
    for (let i = 0; i < 26; i++) {
      g.globalAlpha = 0.45;
      box(g, [pink, '#7de8e8', '#ffb57a', '#a8b5ff'][i % 4], 8 + i * 39, 856, 10, 36 + ((i * 53) % 84));
      g.globalAlpha = 1;
    }
    // A pavilion on the near bank.
    ground(g, '#141238', [[0, 960], [240, 940], [500, 980], [1000, 960]]);
    for (const x of [826, 920]) box(g, '#b5342f', x, 860, 13, 110);
    box(g, '#b5342f', 800, 950, 160, 15);
    sweepRoof(g, '#22204f', 880, 866, 200, 44);
    sweepRoof(g, '#22204f', 880, 820, 130, 40);
    box(g, '#b5342f', 850, 818, 60, 13);
    for (const x of [800, 960]) {
      line(g, '#ffd36a', 3, [[x, 852], [x, 872]]);
      disc(g, '#ff4a3f', x, 886, 13, 1.2);
    }
    path(g, '#fff1e6', (p) => {
      p.moveTo(470, 920);
      p.lineTo(720, 920);
      p.lineTo(700, 956);
      p.lineTo(496, 956);
    });
    box(g, '#ffb57a', 510, 890, 160, 31);
    windows(g, '#4a3a96', 520, 897, 6, 1, 25, 1, 15, 16);
  },
};

const edinburgh: PlaceScene = {
  sky: ['#4f6a8f', '#c9b0b5', '#fbdcb5'],
  trail: '#fff',
  band: '#2f3f5c',
  ink: '#ffdcae',
  paint: (g) => {
    sun(g, '#fff3da', 240, 460, 82);
    cloud(g, '#fbeee0', 700, 330, 1.2);
    // Castle rock.
    path(g, '#6b6470', (p) => {
      p.moveTo(330, 860);
      p.lineTo(420, 640);
      p.lineTo(520, 560);
      p.lineTo(880, 540);
      p.lineTo(1000, 620);
      p.lineTo(1000, 860);
    });
    for (const [x, y] of [[470, 640], [600, 600], [730, 620], [860, 600]]) shape(g, '#544e5c', [[x, y], [x + 60, y - 10], [x + 40, y + 200], [x - 30, y + 210]]);
    const stone = '#b59f8c';
    const shade = '#8f7a6e';
    box(g, stone, 540, 470, 350, 100);
    box(g, shade, 840, 470, 50, 100);
    for (let x = 536; x < 890; x += 29) box(g, stone, x, 456, 17, 17);
    box(g, stone, 640, 390, 130, 90);
    shape(g, '#5a5468', [[630, 394], [660, 350], [750, 350], [780, 394]]);
    box(g, stone, 800, 370, 70, 110);
    for (let x = 798; x < 870; x += 25) box(g, stone, x, 356, 14, 17);
    line(g, '#4a4454', 4, [[836, 356], [836, 290]]);
    shape(g, '#2f5fa8', [[836, 290], [886, 290], [886, 322], [836, 322]]);
    line(g, '#fff', 5, [[838, 292], [884, 320]]);
    line(g, '#fff', 5, [[884, 292], [838, 320]]);
    windows(g, '#4a4454', 570, 500, 7, 1, 41, 1, 13, 26);
    windows(g, '#ffd98a', 660, 416, 3, 1, 36, 1, 15, 30);
    // Tall houses of the old town.
    const homes: [number, string, number, string][] = [[-20, '#a89080', 330, '#4a5568'], [90, '#c4a88f', 380, '#5a4a55'], [200, '#8f7a70', 300, '#4a5568'], [310, '#b89c85', 250, '#5a4a55']];
    for (const [x, tone, h, roof] of homes) {
      gable(g, tone, roof, '#ffe0a0', x, 900, 108, h);
      box(g, tone, x + 80, 900 - h - 66, 17, 60);
    }
    // Bright shopfronts of the curving street.
    const shops = ['#c4342f', '#2f7a6b', '#e8b03a', '#2f5fa8', '#d9608a', '#7a5fa0'];
    shops.forEach((tone, i) => {
      const x = 420 + i * 98;
      const y = 730 - i * 7;
      box(g, '#c9b09a', x, y, 95, 200);
      windows(g, '#4a5568', x + 13, y + 15, 3, 1, 27, 1, 16, 32);
      box(g, tone, x, y + 66, 95, 140);
      box(g, '#fff6e6', x + 8, y + 76, 79, 11);
      box(g, '#ffe9b5', x + 11, y + 98, 42, 60);
      box(g, '#33303f', x + 63, y + 98, 23, 100);
    });
    ground(g, '#8f8490', [[0, 896], [400, 900], [1000, 880]]);
    for (let r = 0; r < 4; r++) for (let x = (r % 2) * 34 - 10; x < 1000; x += 68) disc(g, '#7a707e', x, 918 + r * 24, 23, 0.3);
    // A small faithful dog.
    path(g, '#33303f', (p) => {
      p.moveTo(190, 976);
      p.quadraticCurveTo(186, 910, 216, 896);
      p.quadraticCurveTo(212, 866, 240, 864);
      p.lineTo(248, 850);
      p.lineTo(258, 868);
      p.quadraticCurveTo(286, 874, 280, 892);
      p.lineTo(258, 902);
      p.quadraticCurveTo(270, 940, 266, 976);
    });
    line(g, '#33303f', 9, [[194, 966], [170, 940]]);
    line(g, '#c4342f', 6, [[218, 902], [256, 904]]);
    box(g, '#a89a90', 160, 974, 140, 17);
  },
};

export const CITY_SCENES: readonly CityScene[] = [
  { name: 'Rome', iso3: 'ITA', lon: 12.49, lat: 41.9, km: 40, scene: rome },
  { name: 'Venice', iso3: 'ITA', lon: 12.33, lat: 45.44, km: 35, scene: venice },
  { name: 'Milan', iso3: 'ITA', lon: 9.19, lat: 45.46, km: 55, scene: milan },
  { name: 'Pisa', iso3: 'ITA', lon: 10.4, lat: 43.72, km: 20, scene: pisa },
  { name: 'Barcelona', iso3: 'ESP', lon: 2.17, lat: 41.39, km: 30, scene: barcelona },
  { name: 'Madrid', iso3: 'ESP', lon: -3.7, lat: 40.42, km: 35, scene: madrid },
  { name: 'Istanbul', iso3: 'TUR', lon: 28.98, lat: 41.01, km: 60, scene: istanbul },
  { name: 'Berlin', iso3: 'DEU', lon: 13.4, lat: 52.52, km: 35, scene: berlin },
  { name: 'Munich', iso3: 'DEU', lon: 11.58, lat: 48.14, km: 40, scene: munich },
  { name: 'Amsterdam', iso3: 'NLD', lon: 4.9, lat: 52.37, km: 25, scene: amsterdam },
  { name: 'Athens', iso3: 'GRC', lon: 23.73, lat: 37.98, km: 40, scene: athens },
  { name: 'Nice', iso3: 'FRA', lon: 7.26, lat: 43.7, km: 25, scene: nice },
  { name: 'Porto', iso3: 'PRT', lon: -8.61, lat: 41.15, km: 25, scene: porto },
  { name: 'Varna', iso3: 'BGR', lon: 27.91, lat: 43.2, km: 25, scene: varna },
  { name: 'Edinburgh', iso3: 'SCT', lon: -3.19, lat: 55.95, km: 25, scene: edinburgh },
  { name: 'New York', iso3: 'USA', lon: -73.97, lat: 40.75, km: 40, scene: newYork },
  { name: 'San Francisco', iso3: 'USA', lon: -122.42, lat: 37.77, km: 35, scene: sanFrancisco },
  { name: 'Los Angeles', iso3: 'USA', lon: -118.24, lat: 34.05, km: 45, scene: losAngeles },
  { name: 'Las Vegas', iso3: 'USA', lon: -115.17, lat: 36.12, km: 30, scene: lasVegas },
  { name: 'Miami', iso3: 'USA', lon: -80.19, lat: 25.76, km: 45, scene: miami },
  { name: 'Chicago', iso3: 'USA', lon: -87.63, lat: 41.88, km: 40, scene: chicago },
  { name: 'Tokyo', iso3: 'JPN', lon: 139.75, lat: 35.68, km: 70, scene: tokyo },
  { name: 'Bangkok', iso3: 'THA', lon: 100.5, lat: 13.75, km: 40, scene: bangkok },
  { name: 'Shanghai', iso3: 'CHN', lon: 121.47, lat: 31.23, km: 45, scene: shanghai },
];
