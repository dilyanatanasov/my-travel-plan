import {
  arch, box, cloud, disc, dome, glints, ground, line, mirrored, onion, palm, path, peak, pine,
  sail, shape, sun, windows, type Ctx, type PlaceScene,
} from './brushes';

/** A sweeping tiled roof, tips turned up, standing on y. */
export const sweepRoof = (g: Ctx, color: string, x: number, y: number, w: number, h: number) =>
  path(g, color, (p) => {
    p.moveTo(x - w * 0.3, y - h);
    p.quadraticCurveTo(x - w * 0.36, y - h * 0.3, x - w * 0.56, y - h * 0.32);
    p.quadraticCurveTo(x - w * 0.48, y, x - w * 0.4, y);
    p.lineTo(x + w * 0.4, y);
    p.quadraticCurveTo(x + w * 0.48, y, x + w * 0.56, y - h * 0.32);
    p.quadraticCurveTo(x + w * 0.36, y - h * 0.3, x + w * 0.3, y - h);
  });

/** The Great Wall over misty ridges. */
const china: PlaceScene = {
  sky: ['#c8452f', '#f0935a', '#fbd9a0'],
  trail: '#fff3de',
  band: '#8f1d1d',
  ink: '#fbd38a',
  paint: (g) => {
    sun(g, '#fff0c4', 260, 430, 110);
    cloud(g, '#fde3b8', 430, 500, 1.2);
    ground(g, '#c98a6a', [[0, 640], [160, 540], [360, 640], [600, 480], [820, 600], [1000, 500]]);
    ground(g, '#a3805a', [[0, 720], [220, 620], [440, 730], [700, 560], [1000, 680]]);
    ground(g, '#6f8a4c', [[0, 800], [240, 700], [480, 800], [740, 640], [1000, 760]]);
    ground(g, '#4f7340', [[0, 880], [260, 780], [540, 900], [800, 760], [1000, 850]]);
    // The wall, following the ridge towards us.
    const wall = '#ecd0a0';
    const shade = '#c49f6c';
    const along: [number, number, number][] = [
      [1010, 560, 22], [900, 600, 26], [800, 640, 32], [690, 690, 40], [600, 760, 52], [470, 790, 64], [330, 790, 78], [190, 850, 96], [-20, 930, 120],
    ];
    for (let i = 0; i < along.length - 1; i++) {
      const [x0, y0, h0] = along[i];
      const [x1, y1, h1] = along[i + 1];
      shape(g, shade, [[x0, y0], [x1, y1], [x1, y1 + h1 * 0.9], [x0, y0 + h0 * 0.9]]);
      shape(g, wall, [[x0, y0 - h0 * 0.35], [x1, y1 - h1 * 0.35], [x1, y1 + 5], [x0, y0 + 5]]);
      for (let k = 0; k < 6; k++) {
        const t = k / 6;
        const x = x0 + (x1 - x0) * t;
        const s = h0 + (h1 - h0) * t;
        box(g, wall, x - s * 0.12, y0 + (y1 - y0) * t - s * 0.58, s * 0.24, s * 0.3);
      }
    }
    const tower = (x: number, y: number, s: number) => {
      box(g, wall, x - 50 * s, y - 120 * s, 100 * s, 170 * s);
      box(g, shade, x + 20 * s, y - 120 * s, 30 * s, 170 * s);
      for (let k = -58; k < 56; k += 26) box(g, wall, x + k * s, y - 142 * s, 17 * s, 26 * s);
      for (const d of [-26, 6]) arch(g, '#6b4028', x + d * s, y - 50 * s, 18 * s, 38 * s);
    };
    tower(800, 640, 0.62);
    tower(560, 780, 0.95);
    tower(200, 860, 1.5);
    ground(g, '#355c36', [[0, 1002], [300, 1000], [640, 920], [1000, 900]]);
    for (const [x, y, h] of [[940, 990, 220], [860, 1000, 150], [760, 1002, 120]]) pine(g, '#22432a', x, y, h);
  },
};

/** The Taj at dawn, on its own reflection. */
const india: PlaceScene = {
  sky: ['#e0607a', '#f6a08a', '#fddcb4'],
  trail: '#fff6ea',
  band: '#b8324f',
  ink: '#ffe6c4',
  paint: (g) => {
    sun(g, '#fff3cf', 500, 380, 150);
    ground(g, '#d9908a', [[0, 720], [300, 690], [700, 700], [1000, 680]]);
    const white = '#fffaf0';
    const shade = '#ead2c4';
    const dark = '#a8707a';
    mirrored(g, 500, () => {
      // Minaret.
      shape(g, white, [[86, 800], [94, 430], [122, 430], [130, 800]]);
      for (const y of [430, 550, 670]) box(g, shade, 84, y, 48, 11);
      dome(g, white, 108, 428, 21, 1.3);
      line(g, dark, 4, [[108, 378], [108, 404]]);
      // Side chhatri.
      box(g, white, 316, 520, 70, 60);
      onion(g, white, 351, 524, 38);
      arch(g, dark, 351, 580, 30, 44);
    });
    box(g, white, 260, 574, 480, 230);
    shape(g, shade, [[700, 574], [740, 574], [740, 804], [700, 804]]);
    box(g, white, 416, 460, 168, 120);
    onion(g, white, 500, 470, 118);
    path(g, shade, (p) => {
      p.moveTo(500, 210);
      p.bezierCurveTo(541, 310, 677, 376, 573, 470);
      p.lineTo(540, 470);
      p.bezierCurveTo(610, 380, 540, 320, 500, 210);
    });
    line(g, '#e8a13c', 6, [[500, 166], [500, 216]]);
    box(g, white, 414, 540, 172, 264);
    const niche = (x: number, y: number, w: number, h: number) => path(g, dark, (p) => {
      p.moveTo(x - w / 2, y);
      p.lineTo(x - w / 2, y - h * 0.62);
      p.quadraticCurveTo(x - w / 2, y - h * 0.86, x, y - h);
      p.quadraticCurveTo(x + w / 2, y - h * 0.86, x + w / 2, y - h * 0.62);
      p.lineTo(x + w / 2, y);
    });
    niche(500, 804, 106, 214);
    for (const x of [306, 370, 630, 694]) {
      niche(x, 680, 38, 80);
      niche(x, 796, 38, 90);
    }
    box(g, shade, 40, 800, 920, 26);
    ground(g, '#5f8a5c', [[0, 824], [500, 824], [1000, 824]]);
    // The long pool.
    shape(g, '#f3d2b8', [[410, 826], [590, 826], [760, 1002], [240, 1002]]);
    shape(g, '#7fa8b8', [[430, 832], [570, 832], [716, 1002], [284, 1002]]);
    g.globalAlpha = 0.6;
    path(g, white, (p) => {
      p.moveTo(440, 834);
      p.lineTo(560, 834);
      p.quadraticCurveTo(570, 910, 500, 976);
      p.quadraticCurveTo(430, 910, 440, 834);
    });
    g.globalAlpha = 1;
    glints(g, '#fddcb4', 500, 880, 4, 150);
    for (const [x, y, h] of [[360, 870, 90], [310, 920, 116], [250, 980, 146]]) {
      for (const at of [x, 1000 - x]) path(g, '#2f5f45', (p) => p.ellipse(at, y - h / 2, h * 0.17, h / 2, 0, 0, Math.PI * 2));
    }
  },
};

/** A palace gate in Seoul, with the mountain behind. */
const korea: PlaceScene = {
  sky: ['#3f6f9f', '#a9c4d0', '#fbdcd0'],
  trail: '#fff',
  band: '#1f4d52',
  ink: '#ffdcd0',
  paint: (g) => {
    sun(g, '#fff3da', 240, 420, 86);
    peak(g, 620, 760, 820, 460, '#7d9aa0', '#617f8a');
    peak(g, 160, 760, 560, 270, '#8fa9ac', '#72919a');
    ground(g, '#5f8a72', [[0, 720], [300, 690], [700, 720], [1000, 680]]);
    // Stone base with three gates.
    box(g, '#d8cdbb', 150, 730, 700, 160);
    for (let r = 0; r < 4; r++) line(g, '#bfb29c', 4, [[150, 762 + r * 34], [850, 762 + r * 34]]);
    arch(g, '#4a3a3a', 500, 890, 100, 120);
    for (const x of [320, 680]) arch(g, '#4a3a3a', x, 890, 74, 96);
    const roof = '#2f3f4a';
    const storey = (y: number, w: number, h: number) => {
      box(g, '#b8402f', 500 - w / 2, y, w, h);
      for (let x = 500 - w / 2; x <= 500 + w / 2 - 14; x += (w - 14) / 7) box(g, '#7d2a22', x, y, 14, h);
      box(g, '#2f8f7a', 500 - w / 2 - 20, y - 4, w + 40, 17);
      for (let x = 500 - w / 2 - 14; x < 500 + w / 2 + 16; x += 24) box(g, '#f3c13a', x, y, 9, 8);
    };
    storey(650, 520, 82);
    sweepRoof(g, roof, 500, 652, 700, 82);
    storey(510, 390, 64);
    sweepRoof(g, roof, 500, 512, 560, 120);
    box(g, '#d8cdbb', 330, 386, 340, 12);
    ground(g, '#e3d6c0', [[0, 888], [500, 888], [1000, 888]]);
    ground(g, '#cdbd9f', [[0, 980], [500, 960], [1000, 980]]);
    // Two guards.
    for (const [x, robe] of [[250, '#c4342f'], [750, '#2f5fa3']] as const) {
      shape(g, robe, [[x - 17, 862], [x + 17, 862], [x + 28, 956], [x - 28, 956]]);
      box(g, '#f3c13a', x - 19, 894, 38, 7);
      disc(g, '#f0c79c', x, 850, 13);
      box(g, '#1d1d22', x - 23, 838, 46, 6);
      box(g, '#1d1d22', x - 11, 820, 22, 20);
      line(g, '#5b3a35', 5, [[x + 32, 800], [x + 32, 956]]);
    }
    // Plum blossom.
    line(g, '#5b3a35', 13, [[1010, 300], [920, 340], [850, 330], [800, 380]]);
    line(g, '#5b3a35', 8, [[916, 340], [890, 420]]);
    [[930, 330, 26], [870, 322, 22], [810, 372, 24], [892, 410, 22], [970, 306, 28], [840, 344, 16]].forEach(([x, y, r], i) => {
      disc(g, i % 2 ? '#f7a8b8' : '#fbd0d8', x, y, r);
      disc(g, '#fff', x, y, r * 0.35);
    });
  },
};

/** Ha Long bay with a red-sailed junk. */
const vietnam: PlaceScene = {
  sky: ['#1f6f6b', '#7fc0a0', '#f7e6a8'],
  trail: '#fffbe6',
  band: '#c4342f',
  ink: '#ffe08a',
  paint: (g) => {
    sun(g, '#fff6cf', 380, 440, 96);
    const karst = (x: number, y: number, w: number, h: number, rock: string, moss: string) => {
      path(g, rock, (p) => {
        p.moveTo(x - w / 2, y);
        p.bezierCurveTo(x - w * 0.5, y - h * 0.7, x - w * 0.34, y - h, x, y - h);
        p.bezierCurveTo(x + w * 0.3, y - h, x + w * 0.42, y - h * 0.6, x + w / 2, y);
      });
      path(g, moss, (p) => {
        p.moveTo(x - w * 0.42, y - h * 0.6);
        p.bezierCurveTo(x - w * 0.36, y - h * 0.94, x - w * 0.2, y - h * 1.02, x, y - h * 1.02);
        p.bezierCurveTo(x + w * 0.26, y - h * 1.02, x + w * 0.36, y - h * 0.76, x + w * 0.42, y - h * 0.5);
        p.quadraticCurveTo(x + w * 0.26, y - h * 0.66, x + w * 0.16, y - h * 0.5);
        p.quadraticCurveTo(x, y - h * 0.72, x - w * 0.16, y - h * 0.52);
        p.quadraticCurveTo(x - w * 0.28, y - h * 0.72, x - w * 0.42, y - h * 0.6);
      });
    };
    for (const [x, w, h] of [[120, 200, 170], [300, 140, 110], [560, 170, 200], [700, 130, 130]]) karst(x, 700, w, h, '#8db8a4', '#79ab92');
    karst(860, 730, 300, 420, '#7d8f86', '#3f8a5c');
    karst(70, 740, 280, 330, '#7d8f86', '#3f8a5c');
    box(g, '#2a8a86', 0, 700, 1000, 302);
    karst(860, 736, 300, 420, '#7d8f86', '#3f8a5c');
    karst(50, 750, 280, 330, '#6f8278', '#357a50');
    glints(g, '#f7e6a8', 380, 724, 6, 230);
    // The junk.
    const sailOf = (x: number, y: number, w: number, h: number) => {
      path(g, '#c4442c', (p) => {
        p.moveTo(x, y);
        p.lineTo(x, y - h);
        p.quadraticCurveTo(x + w * 0.9, y - h * 0.86, x + w, y - h * 0.3);
        p.lineTo(x + w * 0.9, y);
      });
      for (let k = 1; k < 5; k++) line(g, '#8c2a1f', 5, [[x, y - (h * k) / 5], [x + w * (1 - k * 0.09), y - (h * k) / 5 + 12]]);
    };
    line(g, '#4a2a1c', 9, [[430, 870], [430, 540]]);
    line(g, '#4a2a1c', 9, [[570, 870], [570, 490]]);
    sailOf(434, 830, 110, 270);
    sailOf(574, 830, 150, 330);
    path(g, '#6b3a24', (p) => {
      p.moveTo(330, 850);
      p.quadraticCurveTo(520, 880, 740, 820);
      p.quadraticCurveTo(730, 910, 680, 930);
      p.lineTo(420, 930);
      p.quadraticCurveTo(360, 910, 330, 850);
    });
    line(g, '#f3c13a', 6, [[348, 868], [520, 890], [728, 846]]);
    glints(g, '#8fd6c4', 520, 944, 2, 420);
    for (const [x, y] of [[170, 890], [820, 930]]) {
      path(g, '#3a241c', (p) => {
        p.moveTo(x - 60, y);
        p.quadraticCurveTo(x, y + 34, x + 60, y);
        p.quadraticCurveTo(x, y + 14, x - 60, y);
      });
      shape(g, '#2b3f3f', [[x - 13, y + 6], [x, y - 32], [x + 13, y + 6]]);
      shape(g, '#f3dca0', [[x - 26, y - 28], [x, y - 50], [x + 26, y - 28]]);
    }
  },
};

/** A lake temple in Bali, a volcano behind it. */
const indonesia: PlaceScene = {
  sky: ['#5b3f86', '#e0708a', '#fcbf8a'],
  trail: '#fff0dc',
  band: '#2f2a55',
  ink: '#fcc99a',
  paint: (g) => {
    sun(g, '#fff0c4', 690, 520, 100);
    path(g, '#7d5590', (p) => {
      p.moveTo(-40, 740);
      p.quadraticCurveTo(220, 640, 300, 430);
      p.lineTo(380, 430);
      p.quadraticCurveTo(480, 640, 740, 740);
    });
    cloud(g, '#f3b0a8', 360, 410, 0.8);
    ground(g, '#5a4478', [[0, 730], [300, 700], [700, 730], [1000, 690]]);
    box(g, '#6f6fa8', 0, 740, 1000, 262);
    glints(g, '#fcbf8a', 690, 762, 7, 220);
    // The many-roofed shrine.
    const meru = (x: number, y: number, tiers: number, s: number) => {
      box(g, '#7a4a52', x - 60 * s, y - 34 * s, 120 * s, 40 * s);
      box(g, '#8f5a5c', x - 46 * s, y - 60 * s, 92 * s, 28 * s);
      let top = y - 60 * s;
      for (let i = 0; i < tiers; i++) {
        const w = (190 - i * (130 / tiers)) * s;
        box(g, '#c4583a', x - w * 0.19, top - 28 * s, w * 0.38, 30 * s);
        top -= 24 * s;
        path(g, '#2b1f3a', (p) => {
          p.moveTo(x - w / 2, top + 4 * s);
          p.quadraticCurveTo(x - w * 0.2, top - 6 * s, x - w * 0.15, top - 34 * s);
          p.lineTo(x + w * 0.15, top - 34 * s);
          p.quadraticCurveTo(x + w * 0.2, top - 6 * s, x + w / 2, top + 4 * s);
        });
        top -= 32 * s;
      }
      line(g, '#f3c13a', 5 * s, [[x, top - 34 * s], [x, top + 4 * s]]);
    };
    path(g, '#4f6a55', (p) => p.ellipse(420, 880, 300, 32, 0, 0, Math.PI * 2));
    meru(400, 880, 8, 1);
    meru(590, 884, 3, 0.8);
    glints(g, '#2b1f3a', 400, 922, 2, 160);
    // Split gate on the shore.
    ground(g, '#2f4a45', [[0, 1002], [400, 1002], [700, 960], [1000, 900]]);
    mirrored(g, 860, () => {
      shape(g, '#3a2c44', [[836, 980], [836, 650], [820, 690], [806, 690], [800, 740], [784, 744], [778, 800], [760, 806], [752, 980]]);
    });
    palm(g, '#1f3436', 60, 1002, 420, 0.2);
    for (const [x, y] of [[130, 960], [210, 978], [300, 966]]) {
      path(g, '#3f7a5c', (p) => p.ellipse(x, y, 34, 9, 0, 0, Math.PI * 2));
      disc(g, '#f7a8b8', x, y - 8, 11, 0.8);
    }
  },
};

/** Marina Bay and its gardens by night. */
const singapore: PlaceScene = {
  sky: ['#16204a', '#4a3a86', '#d96a8f', '#fbb98a'],
  trail: '#ffe6d0',
  band: '#14203f',
  ink: '#ffb99a',
  paint: (g) => {
    for (let i = 0; i < 16; i++) disc(g, '#ffe6d0', (i * 173) % 1000, 20 + ((i * 97) % 260), 2 + (i % 3));
    for (const [x, y, w] of [[20, 620, 70], [96, 560, 60], [160, 650, 80], [900, 560, 100], [830, 640, 70]]) {
      box(g, '#5a4a8a', x, y, w, 260);
      windows(g, '#f7c98a', x + 12, y + 18, 3, 6, (w - 14) / 3, 34, 8, 15);
    }
    // Three towers holding up a ship.
    for (const x of [290, 450, 610]) {
      path(g, '#e8d5e0', (p) => {
        p.moveTo(x, 450);
        p.lineTo(x + 84, 450);
        p.quadraticCurveTo(x + 92, 640, x + 122, 850);
        p.lineTo(x - 24, 850);
        p.quadraticCurveTo(x + 4, 640, x, 450);
      });
      path(g, '#a88fb8', (p) => {
        p.moveTo(x + 50, 450);
        p.lineTo(x + 84, 450);
        p.quadraticCurveTo(x + 92, 640, x + 122, 850);
        p.lineTo(x + 62, 850);
      });
      for (let k = 0; k < 11; k++) line(g, '#7a5f96', 4, [[x + 6 - k * 1.4, 478 + k * 33], [x + 84 + k * 2.6, 478 + k * 33]]);
    }
    path(g, '#fff1e6', (p) => {
      p.moveTo(236, 418);
      p.lineTo(786, 412);
      p.quadraticCurveTo(760, 456, 690, 458);
      p.lineTo(286, 458);
      p.quadraticCurveTo(244, 452, 236, 418);
    });
    for (let x = 280; x < 740; x += 38) disc(g, '#3f8a6b', x, 412, 15, 0.8);
    box(g, '#2a3f7a', 0, 846, 1000, 156);
    for (let i = 0; i < 16; i++) box(g, i % 2 ? 'rgba(251,185,138,.45)' : 'rgba(217,106,143,.45)', 30 + i * 62, 852, 13, 30 + ((i * 41) % 70));
    // The lotus-shaped museum.
    for (const [dx, h] of [[-80, 70], [-44, 104], [0, 120], [44, 104], [80, 70]]) {
      path(g, dx % 88 ? '#fff1e6' : '#e8d5e0', (p) => {
        p.moveTo(820, 880);
        p.quadraticCurveTo(820 + dx * 1.5 - 24, 880 - h * 0.6, 820 + dx, 880 - h);
        p.quadraticCurveTo(820 + dx * 1.1 + 24, 880 - h * 0.6, 820, 880);
      });
    }
    // Supertrees.
    ground(g, '#173a3f', [[0, 940], [260, 920], [560, 1002], [1000, 1002]]);
    const supertree = (x: number, y: number, h: number) => {
      path(g, '#7a3f86', (p) => {
        p.moveTo(x - h * 0.05, y);
        p.quadraticCurveTo(x - h * 0.02, y - h * 0.6, x - h * 0.3, y - h);
        p.lineTo(x + h * 0.3, y - h);
        p.quadraticCurveTo(x + h * 0.02, y - h * 0.6, x + h * 0.05, y);
      });
      for (let k = -4; k <= 4; k++) line(g, '#ff8fb0', 4, [[x, y - h * 0.6], [x + k * h * 0.09, y - h * 1.03 + Math.abs(k) * 2]]);
      line(g, '#ffd36a', 6, [[x - h * 0.34, y - h * 0.99], [x + h * 0.34, y - h * 0.99]]);
    };
    supertree(90, 990, 330);
    supertree(230, 1000, 240);
    supertree(340, 1002, 160);
  },
};

/** Dubai: the tallest tower, the sail and the dunes. */
const emirates: PlaceScene = {
  sky: ['#3d5a96', '#e59a86', '#fcd9a0'],
  trail: '#fff6e6',
  band: '#8a4a26',
  ink: '#fde3b0',
  paint: (g) => {
    sun(g, '#fff3cf', 260, 520, 104);
    const far = '#b98a94';
    for (const [x, y, w] of [[0, 660, 60], [70, 600, 50], [130, 640, 70], [330, 620, 56], [396, 560, 50], [700, 600, 60], [770, 540, 56], [940, 610, 60]]) box(g, far, x, y, w, 260);
    shape(g, far, [[396, 562], [421, 500], [446, 562]]);
    shape(g, far, [[770, 542], [826, 500], [826, 542]]);
    // The tower, step by step.
    const glass = '#5a7ba6';
    const lit = '#9dbbd0';
    for (const [w, y] of [[150, 700], [122, 600], [98, 500], [74, 400], [50, 300], [28, 200]]) {
      box(g, glass, 570 - w / 2, y, w, 860 - y);
      box(g, lit, 570 - w / 2, y, w * 0.3, 860 - y);
    }
    shape(g, glass, [[560, 204], [570, 40], [580, 204]]);
    for (let y = 320; y < 850; y += 30) line(g, '#46658f', 3, [[540, y], [600, y]]);
    // The sail hotel.
    path(g, '#fffaf0', (p) => {
      p.moveTo(850, 860);
      p.lineTo(850, 480);
      p.quadraticCurveTo(980, 600, 960, 860);
    });
    for (let y = 560; y < 850; y += 34) line(g, '#8fb3c6', 7, [[856, y], [870 + (y - 500) * 0.27, y]]);
    line(g, '#fffaf0', 9, [[850, 430], [850, 860]]);
    box(g, '#fffaf0', 820, 540, 56, 9);
    box(g, '#3f8fa0', 700, 836, 300, 50);
    ground(g, '#eab574', [[0, 860], [260, 790], [560, 880], [1000, 840]]);
    ground(g, '#d6934f', [[0, 920], [320, 880], [560, 930], [820, 860], [1000, 890]]);
    ground(g, '#b8703a', [[0, 960], [240, 990], [560, 940], [1000, 980]]);
    // A camel and its rider's flag.
    const camel = '#5c2f1c';
    path(g, camel, (p) => {
      p.moveTo(120, 880);
      p.quadraticCurveTo(124, 836, 160, 836);
      p.quadraticCurveTo(180, 786, 204, 836);
      p.quadraticCurveTo(240, 838, 250, 868);
      p.quadraticCurveTo(272, 860, 276, 806);
      p.lineTo(314, 800);
      p.lineTo(318, 816);
      p.lineTo(292, 822);
      p.quadraticCurveTo(292, 890, 240, 898);
      p.lineTo(130, 898);
    });
    for (const x of [134, 156, 218, 238]) line(g, camel, 9, [[x, 890], [x + 2, 964]]);
    shape(g, '#c4342f', [[166, 836], [200, 836], [206, 872], [160, 872]]);
    palm(g, '#4a3420', 930, 1002, 260, -0.12);
  },
};

/** Petra, seen from the end of the canyon. */
const jordan: PlaceScene = {
  sky: ['#4d8fb0', '#f0c9a0', '#fbdfb8'],
  trail: '#fffaf0',
  band: '#8c3a2a',
  ink: '#fbdcb0',
  paint: (g) => {
    sun(g, '#fff3cf', 500, 250, 70);
    box(g, '#d98a62', 170, 330, 660, 680);
    shape(g, '#d98a62', [[170, 334], [260, 280], [420, 312], [600, 270], [830, 334]]);
    const rock = '#f0b58a';
    const dark = '#a3543c';
    // The treasury.
    box(g, dark, 300, 620, 400, 280);
    box(g, rock, 290, 604, 420, 24);
    shape(g, rock, [[330, 606], [500, 540], [670, 606]]);
    for (const x of [306, 372, 440, 532, 600, 666]) {
      box(g, rock, x, 640, 30, 250);
      box(g, '#fbd0a4', x - 6, 630, 42, 14);
      box(g, '#d08f68', x + 21, 644, 9, 246);
    }
    box(g, '#5c2a22', 474, 700, 54, 190);
    // The upper storey.
    for (const x of [320, 620]) {
      box(g, dark, x, 420, 70, 130);
      box(g, rock, x - 6, 430, 20, 120);
      box(g, rock, x + 56, 430, 20, 120);
      box(g, rock, x - 14, 410, 98, 18);
    }
    shape(g, rock, [[306, 412], [320, 370], [390, 398], [404, 412]]);
    shape(g, rock, [[606, 412], [620, 398], [690, 370], [704, 412]]);
    box(g, rock, 440, 430, 120, 122);
    arch(g, dark, 500, 548, 46, 100);
    box(g, '#fbd0a4', 430, 416, 140, 18);
    shape(g, '#e8a67c', [[430, 418], [500, 340], [570, 418]]);
    disc(g, rock, 500, 332, 17, 1.3);
    box(g, '#fbd0a4', 280, 888, 440, 18);
    ground(g, '#eebd8c', [[0, 904], [500, 904], [1000, 904]]);
    // The canyon walls.
    const wall = (tone: string, points: [number, number][]) => shape(g, tone, points);
    wall('#8c3f30', [[0, -900], [250, -900], [210, 120], [260, 340], [196, 560], [244, 760], [180, 1002], [0, 1002]]);
    wall('#b0553c', [[0, -900], [170, -900], [140, 200], [176, 420], [120, 640], [156, 820], [90, 1002], [0, 1002]]);
    wall('#8c3f30', [[1000, -900], [760, -900], [800, 160], [746, 380], [806, 580], [760, 780], [830, 1002], [1000, 1002]]);
    wall('#b0553c', [[1000, -900], [850, -900], [880, 220], [836, 460], [890, 660], [850, 830], [916, 1002], [1000, 1002]]);
    for (const y of [260, 420, 600, 780]) {
      line(g, '#c96c4c', 7, [[0, y], [66, y + 24], [112, y + 10]]);
      line(g, '#c96c4c', 7, [[1000, y + 40], [940, y + 60], [896, y + 44]]);
    }
    // Someone standing there, looking.
    path(g, '#3a1f22', (p) => {
      p.moveTo(424, 966);
      p.quadraticCurveTo(428, 902, 440, 898);
      p.quadraticCurveTo(454, 902, 458, 966);
    });
    disc(g, '#3a1f22', 441, 888, 12);
    shape(g, 'rgba(92,42,34,.25)', [[426, 966], [458, 966], [560, 996], [520, 996]]);
  },
};

/** Angkor at sunrise, doubled in the pond. */
const cambodia: PlaceScene = {
  sky: ['#3f2f6b', '#c45a6b', '#fba65a', '#fde0a0'],
  trail: '#ffeccb',
  band: '#3a1f3f',
  ink: '#fdc27a',
  paint: (g) => {
    sun(g, '#fff3c4', 500, 470, 130);
    const stone = '#3a2440';
    const half = () => {
      const prang = (x: number, y: number, r: number, h: number) => path(g, stone, (p) => {
        p.moveTo(x - r, y);
        p.bezierCurveTo(x - r * 1.15, y - h * 0.5, x - r * 0.4, y - h * 0.8, x, y - h);
        p.bezierCurveTo(x + r * 0.4, y - h * 0.8, x + r * 1.15, y - h * 0.5, x + r, y);
      });
      box(g, stone, 60, 690, 880, 60);
      box(g, stone, 200, 640, 600, 60);
      box(g, stone, 340, 570, 320, 80);
      prang(500, 580, 58, 250);
      prang(370, 590, 42, 170);
      prang(630, 590, 42, 170);
      prang(230, 650, 38, 140);
      prang(770, 650, 38, 140);
      for (const x of [90, 910]) shape(g, stone, [[x - 40, 694], [x, 630], [x + 40, 694]]);
      for (let x = 90; x < 920; x += 34) box(g, '#c4583f', x, 706, 10, 32);
    };
    const palms = () => {
      for (const [x, h] of [[70, 240], [150, 180], [880, 260], [950, 190]]) {
        line(g, '#2a1a33', 8, [[x, 750], [x + 4, 750 - h]]);
        for (let k = 0; k < 9; k++) {
          const a = Math.PI + (k * Math.PI) / 8;
          line(g, '#2a1a33', 8, [[x + 4, 750 - h], [x + 4 + 46 * Math.cos(a), 750 - h + 46 * Math.sin(a)]]);
        }
      }
    };
    palms();
    half();
    // The pond holds all of it upside down.
    box(g, '#e0825f', 0, 750, 1000, 252);
    g.save();
    g.beginPath();
    g.rect(0, 750, 1000, 252);
    g.clip();
    g.globalAlpha = 0.62;
    g.translate(0, 1500);
    g.scale(1, -1);
    half();
    palms();
    g.restore();
    disc(g, 'rgba(255,243,196,.5)', 500, 985, 90, 0.4);
    box(g, '#2a1a33', 0, 746, 1000, 12);
    for (let i = 0; i < 16; i++) {
      const [x, y] = [(i * 271) % 1000, 900 + ((i * 47) % 90)];
      disc(g, '#4f7a55', x, y, 30, 0.26);
      if (i % 3 === 0) disc(g, '#ff8fa8', x, y - 8, 11, 0.8);
    }
  },
};

/** Prayer flags under the highest mountains. */
const nepal: PlaceScene = {
  sky: ['#1f5fa0', '#7fb8d8', '#e8f1ea'],
  trail: '#fff',
  band: '#b32a3a',
  ink: '#fff1dc',
  paint: (g) => {
    peak(g, 180, 720, 560, 330, '#8aa6c0', '#66839f', '#fff');
    peak(g, 850, 720, 600, 360, '#8aa6c0', '#66839f', '#fff');
    peak(g, 520, 780, 760, 560, '#7391b0', '#4f6c8c', '#fff');
    ground(g, '#6d8a6b', [[0, 760], [260, 700], [600, 780], [1000, 700]]);
    ground(g, '#54734f', [[0, 840], [300, 790], [640, 850], [1000, 780]]);
    // The stupa.
    path(g, '#fffaf0', (p) => {
      p.moveTo(300, 900);
      p.bezierCurveTo(300, 700, 720, 700, 720, 900);
    });
    box(g, '#fffaf0', 270, 880, 480, 40);
    box(g, '#e3dccb', 240, 916, 540, 34);
    box(g, '#f3c13a', 452, 640, 116, 104);
    box(g, '#d99a26', 452, 636, 116, 11);
    for (const x of [484, 536]) {
      path(g, '#fffaf0', (p) => p.ellipse(x, 688, 20, 12, 0, 0, Math.PI * 2));
      disc(g, '#27407f', x, 690, 8);
      line(g, '#b32a3a', 6, [[x - 21, 670], [x, 664], [x + 21, 670]]);
    }
    line(g, '#b32a3a', 6, [[510, 696], [506, 716], [516, 720]]);
    for (let k = 0; k < 9; k++) box(g, k % 2 ? '#d99a26' : '#f3c13a', 466 + k * 4.4, 624 - k * 14, 88 - k * 8.8, 14);
    line(g, '#f3c13a', 7, [[510, 470], [510, 510]]);
    disc(g, '#f3c13a', 510, 486, 15, 0.5);
    const flags = ['#2f6fc4', '#fffaf0', '#d8372a', '#3f9a5c', '#f3c13a'];
    const string = (x0: number, y0: number, x1: number, y1: number, n: number, s: number) => {
      const at = (t: number) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(Math.PI * t) * 46] as const;
      line(g, '#5b4a3a', 3, Array.from({ length: 21 }, (_, i) => at(i / 20)));
      for (let i = 0; i < n; i++) {
        const [x, y] = at((i + 0.5) / n);
        shape(g, flags[i % 5], [[x - s, y], [x + s, y], [x + s - 3, y + s * 2.1], [x - s - 3, y + s * 2.1]]);
      }
    };
    string(510, 480, -20, 700, 13, 14);
    string(510, 480, 1020, 660, 13, 14);
    string(510, 480, 60, 960, 11, 15);
    string(510, 480, 970, 950, 11, 15);
    ground(g, '#3f5f3f', [[0, 960], [300, 940], [700, 960], [1000, 930]]);
  },
};

/** Overwater huts on a clear lagoon. */
const maldives: PlaceScene = {
  sky: ['#1f9fc4', '#8fdce0', '#fdf3d0'],
  trail: '#fff',
  band: '#0f7f92',
  ink: '#fff6dc',
  paint: (g) => {
    sun(g, '#fff6cf', 270, 380, 88);
    cloud(g, '#fff', 640, 360, 1.2);
    cloud(g, '#fff', 850, 460, 0.8);
    box(g, '#1c8fb0', 0, 620, 1000, 382);
    ground(g, '#2fb3bf', [[0, 700], [300, 680], [700, 710], [1000, 670]]);
    ground(g, '#6fd6cf', [[0, 800], [340, 780], [660, 810], [1000, 760]]);
    ground(g, '#a8ebdc', [[0, 900], [300, 880], [700, 910], [1000, 860]]);
    glints(g, '#fff', 260, 640, 4, 200);
    path(g, '#f7e0ac', (p) => p.ellipse(130, 640, 160, 20, 0, 0, Math.PI * 2));
    palm(g, '#1f6b55', 90, 640, 150, -0.1);
    palm(g, '#1f6b55', 150, 640, 180, 0.14);
    // The jetty and its huts.
    const wood = '#9a6a42';
    shape(g, wood, [[1002, 760], [560, 706], [560, 716], [1002, 784]]);
    const hut = (x: number, y: number, s: number) => {
      for (const d of [-60, -20, 24, 62]) box(g, '#7a4f30', x + d * s, y - 6 * s, 9 * s, 84 * s);
      box(g, wood, x - 84 * s, y - 14 * s, 176 * s, 14 * s);
      box(g, '#e8c79a', x - 56 * s, y - 84 * s, 118 * s, 72 * s);
      box(g, '#5c3a26', x - 20 * s, y - 70 * s, 40 * s, 58 * s);
      path(g, '#b8864f', (p) => {
        p.moveTo(x - 88 * s, y - 78 * s);
        p.quadraticCurveTo(x - 26 * s, y - 120 * s, x, y - 186 * s);
        p.quadraticCurveTo(x + 32 * s, y - 120 * s, x + 94 * s, y - 78 * s);
      });
      path(g, '#966a3a', (p) => {
        p.moveTo(x + 20 * s, y - 78 * s);
        p.quadraticCurveTo(x + 14 * s, y - 130 * s, x, y - 186 * s);
        p.quadraticCurveTo(x + 32 * s, y - 120 * s, x + 94 * s, y - 78 * s);
      });
    };
    hut(590, 694, 0.5);
    hut(700, 720, 0.72);
    hut(850, 770, 1.05);
    // Fish, and a small boat.
    for (const [x, y, c] of [[250, 900, '#ff7a4f'], [330, 930, '#ffd23f'], [420, 890, '#ff7a4f'], [600, 940, '#ffd23f'], [180, 950, '#1f7fa3']] as const) {
      path(g, c, (p) => p.ellipse(x, y, 21, 10, 0, 0, Math.PI * 2));
      shape(g, c, [[x - 17, y], [x - 34, y - 11], [x - 34, y + 11]]);
      disc(g, '#143f4a', x + 11, y - 2, 2.6);
    }
    path(g, '#174f5c', (p) => p.ellipse(790, 935, 62, 34, -0.2, 0, Math.PI * 2));
    for (const [dx, dy] of [[-52, -30], [42, -46], [-40, 34], [58, 16]]) path(g, '#174f5c', (p) => p.ellipse(790 + dx, 935 + dy, 26, 11, dx > 0 ? -0.7 : 0.7, 0, Math.PI * 2));
    disc(g, '#174f5c', 862, 918, 17);
    path(g, '#2f7f7a', (p) => p.ellipse(790, 932, 42, 21, -0.2, 0, Math.PI * 2));
    sail(g, '#c4512d', '#fff', 420, 700, 0.8);
  },
};

/** The twin towers of Kuala Lumpur. */
const malaysia: PlaceScene = {
  sky: ['#1a2a5c', '#6a4a96', '#f08a86', '#fcc99a'],
  trail: '#ffe9d6',
  band: '#1c2f5c',
  ink: '#ffd08a',
  paint: (g) => {
    sun(g, '#ffe9bd', 230, 560, 86);
    for (const [x, y, w] of [[0, 640, 90], [100, 570, 70], [180, 660, 90], [760, 600, 80], [850, 520, 70], [930, 640, 80]]) {
      box(g, '#6d4f8c', x, y, w, 300);
      windows(g, '#fcc99a', x + 12, y + 20, 3, 7, (w - 14) / 3, 34, 9, 14);
    }
    const steel = '#d5dcea';
    const dark = '#8f9cc0';
    mirrored(g, 520, () => {
      const x = 390;
      for (const [w, y] of [[112, 500], [96, 390], [76, 310], [52, 250], [28, 210]]) {
        box(g, steel, x - w / 2, y, w, 880 - y);
        box(g, dark, x + w * 0.16, y, w * 0.34, 880 - y);
      }
      shape(g, steel, [[x - 13, 214], [x, 90], [x + 13, 214]]);
      disc(g, '#ffd08a', x, 176, 9);
      for (let y = 330; y < 870; y += 22) line(g, '#5a6aa0', 5, [[x - (y > 500 ? 50 : y > 390 ? 42 : 32), y], [x + (y > 500 ? 50 : y > 390 ? 42 : 32), y]]);
    });
    // The sky bridge.
    box(g, steel, 440, 596, 160, 24);
    line(g, dark, 8, [[446, 690], [520, 622], [594, 690]]);
    ground(g, '#234a45', [[0, 880], [260, 850], [560, 880], [1000, 850]]);
    for (const [x, y, r] of [[60, 880, 54], [170, 890, 44], [880, 880, 56], [780, 892, 44], [960, 900, 48]]) {
      disc(g, '#2f6b55', x, y, r);
      disc(g, '#45876a', x - 12, y - 14, r * 0.5);
    }
    box(g, '#3f5a96', 0, 920, 1000, 82);
    for (const [x, h] of [[340, 60], [430, 90], [520, 120], [610, 90], [700, 60]]) {
      line(g, '#dff0ff', 7, [[x, 950], [x, 950 - h]]);
      for (const d of [-1, 1]) line(g, '#dff0ff', 4, [[x, 950 - h], [x + d * 13, 950 - h + 14], [x + d * 17, 950 - h * 0.4]]);
    }
    glints(g, '#fcc99a', 520, 960, 2, 460);
  },
};

/** The church on the hill at Gergeti, below Kazbek. */
const georgia: PlaceScene = {
  sky: ['#3b6fa8', '#a8c9d9', '#fbe6c8'],
  trail: '#fff',
  band: '#8a2434',
  ink: '#ffe6c8',
  paint: (g) => {
    sun(g, '#fff3d6', 210, 400, 76);
    peak(g, 620, 740, 860, 600, '#8fa5bd', '#6a819d', '#fff');
    peak(g, 120, 740, 480, 260, '#8a9fb0', '#70879c', '#fff');
    cloud(g, '#fff', 360, 560, 1.2);
    cloud(g, '#fff', 900, 520, 1.1);
    ground(g, '#7a9a5c', [[0, 740], [240, 720], [500, 640], [760, 730], [1000, 700]]);
    ground(g, '#5f8a4a', [[0, 860], [260, 800], [480, 690], [700, 800], [1000, 830]]);
    const stone = '#c9a582';
    const dark = '#a07c60';
    const roof = '#6d5a56';
    // The church.
    box(g, stone, 420, 610, 190, 130);
    box(g, dark, 560, 610, 50, 130);
    shape(g, roof, [[410, 614], [440, 566], [590, 566], [622, 614]]);
    box(g, stone, 474, 480, 84, 100);
    box(g, dark, 530, 480, 28, 100);
    for (const x of [490, 512, 536]) arch(g, '#4a3330', x, 560, 10, 54);
    shape(g, roof, [[464, 484], [516, 380], [568, 484]]);
    line(g, roof, 5, [[516, 350], [516, 390]]);
    line(g, roof, 5, [[505, 362], [527, 362]]);
    arch(g, '#4a3330', 490, 740, 34, 66);
    // The bell tower.
    box(g, stone, 660, 590, 66, 140);
    box(g, dark, 704, 590, 22, 140);
    arch(g, '#4a3330', 692, 660, 26, 50);
    shape(g, roof, [[652, 594], [693, 510], [734, 594]]);
    ground(g, '#4a7a40', [[0, 900], [300, 850], [540, 740], [760, 800], [1000, 880]]);
    line(g, '#e8d3a8', 13, [[540, 760], [600, 810], [520, 860], [620, 920], [540, 1002]]);
    ground(g, '#35612f', [[0, 980], [240, 930], [420, 1002], [1000, 1002]]);
    for (const [x, y, h] of [[60, 980, 210], [150, 980, 150], [940, 990, 220], [850, 1000, 150], [780, 1002, 110]]) pine(g, '#22452c', x, y, h);
    for (let i = 0; i < 12; i++) disc(g, i % 2 ? '#ffd23f' : '#fff', 300 + ((i * 151) % 460), 930 + ((i * 31) % 60), 6);
  },
};

/** Old Jaffa above its harbour, and the towers up the beach. */
const israel: PlaceScene = {
  sky: ['#e2705a', '#f8b07a', '#fde4b4'],
  trail: '#fffaf0',
  band: '#1f5f86',
  ink: '#ffe6b8',
  paint: (g) => {
    sun(g, '#fff3cf', 330, 500, 104);
    // The new city, far up the shore.
    for (const [x, y, w] of [[20, 600, 46], [76, 520, 40], [126, 570, 54], [190, 480, 36], [236, 590, 60]]) {
      box(g, '#c98a86', x, y, w, 160);
      windows(g, '#fde4b4', x + 8, y + 14, 2, 5, w / 2 - 2, 26, 8, 12);
    }
    box(g, '#2f86a3', 0, 700, 1000, 302);
    ground(g, '#f3d6a0', [[0, 730], [180, 716], [420, 706], [1000, 1002]]);
    box(g, '#2f86a3', 0, 740, 1000, 262);
    glints(g, '#fde4b4', 330, 724, 6, 240);
    // The hill of stone houses.
    shape(g, '#b8935f', [[430, 850], [520, 700], [700, 600], [1000, 560], [1000, 1002], [430, 1002]]);
    const stone = ['#f3dfb8', '#e3c592', '#fbecd0'];
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 6; i++) {
        const x = 700 - r * 76 + i * 92;
        const y = 560 + r * 74 - ((i * 29) % 34);
        box(g, stone[(i + r) % 3], x, y, 94, 190);
        for (const d of [22, 60]) arch(g, (i + r) % 2 ? '#2f6f96' : '#8a5f3a', x + d, y + 62, 18, 34);
        if ((i * 2 + r) % 5 === 0) dome(g, '#fbecd0', x + 46, y + 2, 34, 0.8);
      }
    }
    // The church tower.
    box(g, '#e8a878', 770, 380, 80, 230);
    box(g, '#c9845a', 826, 380, 24, 230);
    box(g, '#fbecd0', 762, 460, 96, 11);
    arch(g, '#6b3f2f', 800, 440, 28, 46);
    arch(g, '#6b3f2f', 800, 560, 28, 60);
    shape(g, '#a8482f', [[762, 384], [810, 290], [858, 384]]);
    line(g, '#a8482f', 5, [[810, 262], [810, 296]]);
    line(g, '#a8482f', 5, [[799, 274], [821, 274]]);
    // The quay and the boats.
    shape(g, '#d9bd8a', [[400, 880], [1000, 850], [1000, 1002], [400, 1002]]);
    box(g, '#2a7894', 0, 930, 1000, 72);
    for (const [x, c] of [[470, '#c4342f'], [640, '#1f5f86'], [810, '#e8a13c']] as const) {
      path(g, c, (p) => {
        p.moveTo(x - 60, 912);
        p.quadraticCurveTo(x, 930, x + 64, 906);
        p.quadraticCurveTo(x + 50, 950, x + 30, 954);
        p.lineTo(x - 34, 954);
        p.quadraticCurveTo(x - 54, 944, x - 60, 912);
      });
      box(g, '#fffaf0', x - 24, 884, 40, 34);
      line(g, '#5b3a35', 5, [[x + 26, 916], [x + 26, 840]]);
    }
    sail(g, '#c4512d', '#fff', 200, 840, 1.1);
    palm(g, '#2f5a45', 950, 900, 250, -0.14);
  },
};

/** Tea hills, a train on nine arches and an elephant. */
const sriLanka: PlaceScene = {
  sky: ['#1f8a86', '#a3d9ae', '#fdf0b8'],
  trail: '#fffbe6',
  band: '#8c3a1c',
  ink: '#ffdf8a',
  paint: (g) => {
    sun(g, '#fff8d0', 260, 400, 84);
    ground(g, '#7fbf94', [[0, 620], [240, 520], [480, 620], [760, 480], [1000, 580]]);
    ground(g, '#4f9f70', [[0, 720], [260, 600], [560, 700], [820, 580], [1000, 660]]);
    for (const [x, y] of [[250, 620], [820, 610]]) for (let k = 0; k < 4; k++) line(g, '#3f8a5c', 6, [[x - 130, y + 30 + k * 24], [x, y + 8 + k * 24], [x + 130, y + 30 + k * 24]]);
    // The viaduct.
    const stone = '#d9b98f';
    path(g, stone, (p) => p.rect(0, 690, 1000, 40));
    for (let x = 0; x <= 1000; x += 125) box(g, stone, x - 17, 726, 34, 230);
    for (let x = 62; x < 1000; x += 125) {
      path(g, stone, (p) => {
        p.moveTo(x - 63, 724);
        p.lineTo(x + 63, 724);
        p.lineTo(x + 63, 790);
        p.lineTo(x + 46, 790);
        p.arc(x, 790, 46, 0, Math.PI, true);
        p.lineTo(x - 63, 790);
      });
    }
    box(g, '#b8956a', 0, 686, 1000, 9);
    for (const [i, x] of [280, 440, 600].entries()) {
      box(g, i === 2 ? '#1f5f96' : '#c4342f', x, 610, 150, 66);
      box(g, '#f3dcb0', x, 602, 150, 11);
      windows(g, '#fff3cf', x + 12, 624, 4, 1, 33, 1, 23, 24);
      for (const d of [28, 120]) disc(g, '#2a2a33', x + d, 680, 12);
    }
    ground(g, '#2f7a4f', [[0, 900], [260, 850], [560, 920], [1000, 850]]);
    // The elephant.
    const grey = '#6a6f80';
    path(g, grey, (p) => {
      p.moveTo(560, 960);
      p.bezierCurveTo(540, 820, 620, 800, 700, 806);
      p.bezierCurveTo(740, 780, 812, 790, 816, 850);
      p.quadraticCurveTo(816, 910, 836, 940);
      p.quadraticCurveTo(850, 956, 862, 944);
      p.lineTo(870, 956);
      p.quadraticCurveTo(840, 984, 812, 950);
      p.quadraticCurveTo(792, 910, 780, 890);
      p.quadraticCurveTo(760, 900, 744, 890);
      p.lineTo(744, 984);
      p.lineTo(700, 984);
      p.lineTo(696, 930);
      p.lineTo(620, 930);
      p.lineTo(612, 984);
      p.lineTo(566, 984);
    });
    path(g, '#565b6d', (p) => p.ellipse(728, 846, 32, 44, 0.2, 0, Math.PI * 2));
    disc(g, '#1f2230', 784, 836, 5);
    path(g, '#fff8e6', (p) => {
      p.moveTo(782, 884);
      p.quadraticCurveTo(800, 922, 832, 906);
      p.quadraticCurveTo(806, 906, 796, 876);
    });
    ground(g, '#1f5c40', [[0, 960], [300, 940], [640, 980], [1000, 960]]);
    palm(g, '#174a3a', 90, 1002, 400, 0.14);
    palm(g, '#174a3a', 940, 1002, 320, -0.1);
  },
};

/** Hong Kong: neon towers, the peak and a red-sailed junk. */
const hongKong: PlaceScene = {
  sky: ['#1a1440', '#5a2f86', '#e0588a', '#fba87a'],
  trail: '#ffe3d0',
  band: '#1a1440',
  ink: '#ffb38a',
  paint: (g) => {
    sun(g, '#ffd9b0', 260, 520, 80);
    ground(g, '#54357f', [[0, 640], [240, 560], [560, 420], [800, 500], [1000, 580]]);
    const lights = ['#ffd36a', '#7de8e0', '#ff8fb0'];
    const tower = (x: number, y: number, w: number, tone: string, k: number) => {
      box(g, tone, x, y, w, 820 - y);
      box(g, 'rgba(10,6,40,.25)', x + w * 0.72, y, w * 0.28, 820 - y);
      windows(g, lights[k % 3], x + 9, y + 18, 3, Math.floor((800 - y) / 32), (w - 10) / 3, 32, 9, 14);
    };
    [[-10, 620, 80], [66, 560, 66], [130, 640, 76], [210, 520, 70], [284, 600, 70], [640, 560, 70], [712, 480, 74], [790, 590, 80], [876, 520, 66], [940, 610, 80]].forEach(([x, y, w], i) => tower(x, y, w, ['#33246b', '#3f2f7d', '#2b3a7a'][i % 3], i));
    // The faceted bank and the tall one with a crown.
    shape(g, '#4f7fc0', [[360, 820], [360, 460], [400, 360], [444, 460], [444, 820]]);
    for (let k = 0; k < 4; k++) {
      line(g, '#dff0ff', 5, [[360, 470 + k * 90], [444, 560 + k * 90]]);
      line(g, '#dff0ff', 5, [[444, 470 + k * 90], [360, 560 + k * 90]]);
    }
    line(g, '#dff0ff', 5, [[390, 380], [390, 290]]);
    line(g, '#dff0ff', 5, [[410, 380], [410, 290]]);
    box(g, '#5c4a9f', 510, 330, 90, 490);
    for (let x = 512; x < 598; x += 15) box(g, '#ffd36a', x, 306, 7, 30);
    windows(g, '#ffd36a', 522, 356, 4, 14, 20, 32, 8, 16);
    box(g, '#231a55', 0, 816, 1000, 186);
    for (let i = 0; i < 24; i++) {
      g.globalAlpha = 0.5;
      box(g, lights[i % 3], 14 + i * 42, 822, 10, 40 + ((i * 47) % 90));
      g.globalAlpha = 1;
    }
    const batten = (x: number, y: number, w: number, h: number) => {
      path(g, '#e0402f', (p) => {
        p.moveTo(x, y);
        p.lineTo(x + w * 0.1, y - h);
        p.quadraticCurveTo(x + w * 0.9, y - h * 0.8, x + w, y - h * 0.12);
        p.lineTo(x + w * 0.94, y);
      });
      for (let k = 1; k < 5; k++) line(g, '#93201f', 4, [[x + w * 0.02 * k, y - (h * k) / 5], [x + w * (1 - k * 0.07), y - (h * k) / 5 + 9]]);
    };
    batten(400, 900, 90, 180);
    batten(500, 900, 140, 250);
    batten(650, 896, 70, 140);
    path(g, '#4a2230', (p) => {
      p.moveTo(370, 906);
      p.quadraticCurveTo(540, 930, 740, 886);
      p.quadraticCurveTo(730, 960, 680, 968);
      p.lineTo(440, 968);
      p.quadraticCurveTo(390, 960, 370, 906);
    });
    glints(g, '#ff8fb0', 560, 980, 1, 420);
  },
};

export const ASIA_SCENES: Readonly<Record<string, PlaceScene>> = {
  CHN: china,
  IND: india,
  KOR: korea,
  VNM: vietnam,
  IDN: indonesia,
  SGP: singapore,
  ARE: emirates,
  JOR: jordan,
  KHM: cambodia,
  NPL: nepal,
  MDV: maldives,
  MYS: malaysia,
  GEO: georgia,
  ISR: israel,
  LKA: sriLanka,
  HKG: hongKong,
};
