import {
  arch, box, cloud, disc, dome, gable, glints, ground, line, mirrored, onion, path, peak, pine,
  sail, shape, sun, windows, type PlaceScene,
} from './brushes';

/** Vienna: Schoenbrunn behind its flower beds, and the big wheel. */
const austria: PlaceScene = {
  sky: ['#4f8fb0', '#a9cfca', '#fbe6b8'],
  trail: '#fffaf0',
  band: '#8f2436',
  ink: '#fbe6b8',
  paint: (g) => {
    sun(g, '#fff3cf', 230, 400, 84);
    cloud(g, '#fdf4de', 470, 330, 1);
    ground(g, '#8fb08a', [[0, 700], [260, 620], [560, 690], [1000, 630]]);
    // The wheel.
    const iron = '#8f2436';
    g.strokeStyle = iron;
    g.lineWidth = 9;
    g.beginPath();
    g.arc(790, 440, 200, 0, Math.PI * 2);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.arc(790, 440, 178, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      line(g, iron, 3, [[790, 440], [790 + 200 * Math.cos(a), 440 + 200 * Math.sin(a)]]);
    }
    line(g, iron, 14, [[700, 740], [790, 440], [880, 740]]);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      box(g, '#c43d3a', 790 + 200 * Math.cos(a) - 21, 440 + 200 * Math.sin(a) - 12, 42, 30);
      box(g, '#fbe6b8', 790 + 200 * Math.cos(a) - 14, 440 + 200 * Math.sin(a) - 6, 28, 11);
    }
    disc(g, iron, 790, 440, 17);
    // The palace.
    const wall = '#f3c65f';
    box(g, wall, 60, 690, 880, 160);
    box(g, '#7d8a80', 52, 672, 896, 20);
    box(g, wall, 380, 620, 240, 230);
    box(g, '#7d8a80', 372, 602, 256, 20);
    shape(g, '#fff1cf', [[400, 604], [500, 556], [600, 604]]);
    windows(g, '#fffaf0', 90, 712, 6, 2, 48, 66, 24, 42);
    windows(g, '#fffaf0', 646, 712, 6, 2, 48, 66, 24, 42);
    windows(g, '#6d8790', 95, 718, 6, 2, 48, 66, 14, 32);
    windows(g, '#6d8790', 651, 718, 6, 2, 48, 66, 14, 32);
    for (let x = 400; x <= 600; x += 40) box(g, '#fffaf0', x - 5, 640, 10, 210);
    for (let x = 420; x <= 580; x += 40) {
      arch(g, '#6d8790', x, 740, 20, 70);
      arch(g, '#5a4a3a', x, 850, 22, 80);
    }
    // The gardens.
    ground(g, '#5d8f52', [[0, 846], [500, 846], [1000, 846]]);
    shape(g, '#f3dfb4', [[460, 846], [540, 846], [660, 1002], [340, 1002]]);
    mirrored(g, 500, () => {
      path(g, '#c42c5a', (p) => p.ellipse(210, 930, 130, 34, 0, 0, Math.PI * 2));
      path(g, '#f7b1bd', (p) => p.ellipse(210, 926, 88, 20, 0, 0, Math.PI * 2));
      path(g, '#5d8f52', (p) => p.ellipse(210, 924, 44, 9, 0, 0, Math.PI * 2));
      for (const [x, y, h] of [[30, 1000, 130], [410, 880, 60], [370, 940, 86]]) {
        shape(g, '#2f5b3c', [[x, y - h], [x + h * 0.28, y], [x - h * 0.28, y]]);
      }
    });
  },
};

/** Budapest: the parliament over the Danube. */
const hungary: PlaceScene = {
  sky: ['#3f3a72', '#b9627e', '#f7a96f', '#fdd9a0'],
  trail: '#ffeccb',
  band: '#5c1f35',
  ink: '#fdd9a0',
  paint: (g) => {
    sun(g, '#ffe6ae', 250, 560, 96);
    ground(g, '#96557a', [[0, 700], [220, 640], [520, 710], [1000, 650]]);
    const stone = '#fbe8cb';
    const shade = '#dcb893';
    const roof = '#8c2f3b';
    box(g, stone, 70, 690, 860, 150);
    shape(g, roof, [[62, 692], [90, 640], [910, 640], [938, 692]]);
    for (let x = 86; x < 920; x += 34) {
      arch(g, '#8a5c5c', x + 10, 828, 17, 66);
      arch(g, '#8a5c5c', x + 10, 746, 14, 40);
      shape(g, stone, [[x - 6, 692], [x, 652], [x + 6, 692]]);
    }
    const spire = (x: number, top: number, w: number, base: number) => {
      box(g, stone, x - w / 2, top + w * 2.2, w, base - top - w * 2.2);
      box(g, shade, x + w * 0.18, top + w * 2.2, w * 0.32, base - top - w * 2.2);
      shape(g, roof, [[x - w * 0.6, top + w * 2.3], [x, top], [x + w * 0.6, top + w * 2.3]]);
      arch(g, '#8a5c5c', x - 2, top + w * 3.6, w * 0.3, w);
    };
    mirrored(g, 500, () => {
      spire(104, 510, 46, 840);
      spire(250, 550, 36, 840);
      spire(372, 390, 48, 840);
    });
    box(g, stone, 396, 560, 208, 280);
    box(g, shade, 560, 560, 44, 280);
    for (let x = 414; x <= 580; x += 34) arch(g, '#8a5c5c', x + 1, 640, 17, 60);
    for (let x = 424; x <= 580; x += 50) arch(g, '#8a5c5c', x + 1, 832, 32, 120);
    dome(g, roof, 500, 562, 104, 1.25);
    for (const r of [70, 34]) {
      g.strokeStyle = '#6d1f2c';
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(500, 562, r, 130, 0, Math.PI, 0);
      g.stroke();
    }
    shape(g, roof, [[480, 440], [500, 270], [520, 440]]);
    line(g, roof, 5, [[500, 230], [500, 290]]);
    box(g, '#c98f76', 0, 838, 1000, 22);
    box(g, '#4c4a7d', 0, 858, 1000, 144);
    for (let i = 0; i < 12; i++) box(g, 'rgba(253,217,160,.35)', 110 + i * 68, 866, 16, 34 + ((i * 29) % 46));
    glints(g, '#f7a96f', 250, 880, 5, 210);
    // A river boat.
    path(g, '#fffaf0', (p) => {
      p.moveTo(570, 920);
      p.lineTo(900, 920);
      p.quadraticCurveTo(890, 962, 850, 966);
      p.lineTo(610, 966);
      p.quadraticCurveTo(580, 958, 570, 920);
    });
    box(g, '#fffaf0', 640, 886, 200, 36);
    windows(g, '#8c2f3b', 654, 894, 6, 1, 30, 1, 20, 16);
    box(g, '#8c2f3b', 576, 934, 318, 8);
  },
};

/** Krakow: the two uneven towers of St Mary's over the market square. */
const poland: PlaceScene = {
  sky: ['#3d7ea6', '#9cc8cf', '#fbe3bd'],
  trail: '#fffaf0',
  band: '#b3262e',
  ink: '#fff3dc',
  paint: (g) => {
    sun(g, '#fff0c4', 220, 420, 86);
    cloud(g, '#fff8ea', 300, 330, 1.1);
    cloud(g, '#fff8ea', 880, 420, 0.9);
    const brick = '#b9543a';
    const dark = '#8c3a2b';
    // Nave.
    shape(g, '#5d6f63', [[520, 640], [560, 520], [880, 520], [920, 640]]);
    box(g, brick, 540, 636, 370, 240);
    for (let x = 580; x < 900; x += 66) arch(g, '#e8c98f', x, 830, 26, 150);
    const tower = (x: number, y: number, w: number) => {
      box(g, brick, x, y, w, 880 - y);
      box(g, dark, x + w * 0.72, y, w * 0.28, 880 - y);
      for (let k = 0; k < 4; k++) {
        arch(g, '#3a2430', x + w * 0.24, y + 84 + k * 106, 18, 64);
        arch(g, '#3a2430', x + w * 0.52, y + 84 + k * 106, 18, 64);
      }
      box(g, '#e8c98f', x - 5, y - 6, w + 10, 12);
    };
    tower(560, 390, 120);
    dome(g, '#5d8a72', 620, 386, 54, 1);
    box(g, '#5d8a72', 606, 310, 28, 26);
    dome(g, '#5d8a72', 620, 312, 20, 1.3);
    tower(410, 300, 130);
    // The crown of spires.
    shape(g, '#3f5548', [[418, 296], [475, 96], [532, 296]]);
    for (const x of [414, 446, 504, 536]) shape(g, '#3f5548', [[x - 12, 296], [x, 214], [x + 12, 296]]);
    disc(g, '#f3c13a', 475, 180, 17, 0.55);
    line(g, '#f3c13a', 5, [[475, 62], [475, 100]]);
    // Houses around the square.
    const row: [number, string, string, number][] = [
      [0, '#f3c98b', '#a3432f', 190], [104, '#e58f6d', '#7d3a34', 230], [208, '#f7e2b8', '#a3432f', 200],
      [312, '#8fb8a6', '#7d3a34', 176], [900, '#f3c98b', '#a3432f', 220],
    ];
    row.forEach(([x, wall, roof, h]) => gable(g, wall, roof, '#4a5f70', x, 890, 100, h));
    ground(g, '#dcc29a', [[0, 886], [500, 886], [1000, 886]]);
    for (let r = 0; r < 4; r++) {
      for (let x = -40 + (r % 2) * 50; x < 1000; x += 100) box(g, '#cbae84', x, 906 + r * 26, 60, 5);
    }
    // A carriage horse.
    const horse = '#fffaf0';
    path(g, horse, (p) => {
      p.ellipse(330, 900, 48, 23, 0, 0, Math.PI * 2);
      p.moveTo(360, 900);
      p.lineTo(388, 836);
      p.lineTo(424, 852);
      p.lineTo(420, 866);
      p.lineTo(396, 864);
      p.lineTo(376, 908);
    });
    for (const x of [294, 312, 348, 364]) line(g, horse, 9, [[x, 912], [x, 956]]);
    line(g, '#b3262e', 7, [[386, 836], [390, 816]]);
    line(g, '#6b2a26', 6, [[288, 896], [180, 900]]);
    path(g, '#b3262e', (p) => {
      p.moveTo(90, 868);
      p.lineTo(196, 868);
      p.quadraticCurveTo(190, 926, 146, 928);
      p.quadraticCurveTo(94, 926, 90, 868);
    });
    for (const x of [110, 184]) {
      g.strokeStyle = '#3a2430';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(x, 934, 25, 0, Math.PI * 2);
      g.stroke();
    }
  },
};

/** Belgrade: the white temple above the city. */
const serbia: PlaceScene = {
  sky: ['#7a4b86', '#e5877e', '#fbcb94'],
  trail: '#fff3de',
  band: '#27365f',
  ink: '#fbdcae',
  paint: (g) => {
    sun(g, '#fff0c4', 240, 500, 92);
    ground(g, '#a8647e', [[0, 700], [300, 640], [640, 700], [1000, 640]]);
    const white = '#fff6e8';
    const shade = '#dcc7c4';
    const green = '#5f9f8d';
    const cross = (x: number, y: number, s: number) => {
      line(g, '#f3c13a', 5 * s, [[x, y], [x, y - 44 * s]]);
      line(g, '#f3c13a', 5 * s, [[x - 13 * s, y - 28 * s], [x + 13 * s, y - 28 * s]]);
    };
    mirrored(g, 540, () => {
      box(g, white, 290, 460, 58, 420);
      arch(g, '#7a5a72', 319, 540, 24, 54);
      dome(g, green, 319, 462, 36, 1.1);
      cross(319, 424, 0.8);
      box(g, white, 336, 640, 220, 240);
      dome(g, green, 440, 642, 104, 0.7);
    });
    box(g, white, 400, 470, 280, 410);
    box(g, shade, 610, 470, 70, 410);
    for (let x = 420; x <= 670; x += 40) arch(g, '#7a5a72', x, 550, 20, 60);
    dome(g, green, 540, 474, 154, 1.05);
    path(g, '#7dbba6', (p) => p.ellipse(498, 420, 40, 80, 0.35, 0, Math.PI * 2));
    cross(540, 316, 1.4);
    dome(g, shade, 540, 880, 120, 1.7);
    dome(g, white, 540, 880, 100, 1.7);
    for (const x of [482, 540, 598]) arch(g, '#7a5a72', x, 880, 40, 110);
    for (const x of [360, 420, 660, 720]) arch(g, '#7a5a72', x, 820, 24, 74);
    ground(g, '#4f7d5b', [[0, 860], [260, 850], [540, 890], [800, 850], [1000, 866]]);
    shape(g, '#f3dcb8', [[490, 878], [590, 878], [680, 1002], [400, 1002]]);
    for (const [x, y, r] of [[60, 860, 60], [170, 880, 46], [900, 870, 62], [810, 890, 40]]) {
      box(g, '#2f3f3a', x - 6, y, 12, 70);
      disc(g, '#35614a', x, y, r);
      disc(g, '#4b8261', x - r * 0.25, y - r * 0.25, r * 0.5);
    }
    for (let i = 0; i < 14; i++) disc(g, i % 2 ? '#e8505b' : '#fbdcae', (i < 7 ? 60 : 280) + i * 46, 966 + ((i * 17) % 22), 11);
  },
};

/** Mostar: the old bridge over the green river. */
const bosnia: PlaceScene = {
  sky: ['#3f8fb5', '#a5d3cf', '#fbe9c2'],
  trail: '#fffaf0',
  band: '#1f6b62',
  ink: '#fbe9c2',
  paint: (g) => {
    sun(g, '#fff3cf', 500, 380, 84);
    peak(g, 180, 740, 620, 330, '#8fae9c', '#6d9186');
    peak(g, 860, 740, 660, 380, '#8fae9c', '#6d9186');
    const minaret = (x: number, top: number, base: number) => {
      box(g, '#f3e2c4', x - 11, top, 22, base - top);
      box(g, '#d5bd97', x - 18, top + 60, 36, 9);
      shape(g, '#5d7280', [[x - 14, top + 2], [x, top - 72], [x + 14, top + 2]]);
    };
    minaret(850, 420, 760);
    dome(g, '#5d7280', 926, 640, 58);
    box(g, '#f3e2c4', 868, 638, 120, 140);
    const roof = '#b9a68c';
    for (const [x, y, w, h] of [[-10, 620, 130, 300], [96, 670, 110, 250], [800, 700, 110, 220], [890, 736, 120, 200]]) {
      box(g, '#f0dcb8', x, y, w, h);
      shape(g, roof, [[x - 10, y + 2], [x + w * 0.3, y - 48], [x + w * 0.7, y - 48], [x + w + 10, y + 2]]);
      windows(g, '#6b5140', x + 22, y + 24, 2, 3, w / 2 - 6, 58, 18, 28);
    }
    // Towers, then the span itself.
    box(g, '#d8c19a', 170, 600, 100, 340);
    shape(g, roof, [[160, 602], [220, 550], [280, 602]]);
    box(g, '#d8c19a', 740, 616, 96, 330);
    shape(g, roof, [[730, 618], [788, 566], [846, 618]]);
    windows(g, '#6b5140', 210, 640, 1, 2, 1, 80, 18, 34);
    windows(g, '#6b5140', 780, 660, 1, 2, 1, 80, 18, 34);
    path(g, '#ecd9b2', (p) => {
      p.moveTo(200, 740);
      p.quadraticCurveTo(500, 560, 800, 740);
      p.lineTo(800, 950);
      p.lineTo(740, 950);
      p.bezierCurveTo(730, 590, 270, 590, 260, 950);
      p.lineTo(200, 950);
    });
    g.strokeStyle = '#c9ad7c';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(200, 760);
    g.quadraticCurveTo(500, 584, 800, 760);
    g.stroke();
    box(g, '#2f9a8c', 0, 900, 1000, 102);
    glints(g, '#8fdcc6', 500, 912, 4, 320);
    ground(g, '#8d9a78', [[0, 880], [150, 880], [260, 960], [300, 1002], [1000, 1002]]);
    shape(g, '#8d9a78', [[1000, 880], [850, 890], [740, 960], [700, 1002], [1000, 1002]]);
    // The diver.
    line(g, '#7a4327', 9, [[500, 720], [500, 776]]);
    line(g, '#7a4327', 7, [[470, 752], [500, 768], [530, 752]]);
    disc(g, '#7a4327', 500, 790, 11);
    line(g, '#c43d2a', 11, [[500, 726], [500, 740]]);
  },
};

/** Dubrovnik: red roofs inside the walls, on the blue sea. */
const croatia: PlaceScene = {
  sky: ['#2b8cbe', '#86cbe0', '#e6f4ea'],
  trail: '#fff',
  band: '#d2502f',
  ink: '#fff3df',
  paint: (g) => {
    sun(g, '#fff6d6', 250, 340, 82);
    ground(g, '#7fa58a', [[0, 600], [300, 580], [620, 470], [1000, 400]]);
    ground(g, '#5f8c72', [[0, 650], [360, 640], [700, 560], [1000, 500]]);
    const stone = '#f0dfbf';
    const shade = '#d3bd95';
    const roof = '#d2623a';
    const homes: [number, number, number][] = [];
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) homes.push([330 + i * 82 - r * 26, 600 + r * 46 + ((i * 31) % 26), 78]);
    homes.forEach(([x, y, w], i) => {
      box(g, i % 3 ? stone : '#fff3df', x, y, w, 80);
      shape(g, i % 2 ? roof : '#bd4f2c', [[x - 5, y + 2], [x + 14, y - 28], [x + w - 14, y - 28], [x + w + 5, y + 2]]);
      box(g, '#7a6552', x + 18, y + 16, 11, 16);
      box(g, '#7a6552', x + 48, y + 16, 11, 16);
    });
    // Bell tower and dome.
    box(g, stone, 640, 440, 56, 260);
    box(g, shade, 678, 440, 18, 260);
    arch(g, '#7a6552', 664, 510, 22, 46);
    dome(g, '#8fa3aa', 668, 442, 32, 1.1);
    box(g, stone, 800, 520, 90, 130);
    dome(g, '#8fa3aa', 845, 522, 56, 1.1);
    line(g, '#8fa3aa', 6, [[845, 430], [845, 466]]);
    // The walls.
    const wall = (x: number, y: number, w: number) => {
      box(g, shade, x, y, w, 1002 - y);
      for (let k = x; k < x + w - 12; k += 34) box(g, shade, k, y - 16, 20, 20);
    };
    box(g, '#1c78ae', 0, 800, 1000, 202);
    wall(270, 770, 740);
    path(g, stone, (p) => {
      p.moveTo(200, 950);
      p.lineTo(214, 700);
      p.lineTo(386, 700);
      p.lineTo(400, 950);
    });
    for (let k = 208; k < 380; k += 36) box(g, stone, k, 678, 22, 26);
    shape(g, shade, [[340, 700], [386, 700], [400, 950], [346, 950]]);
    for (const [x, y] of [[270, 770], [310, 850], [560, 850], [720, 850], [880, 850]]) box(g, '#7a6552', x, y, 12, 32);
    ground(g, '#1c78ae', [[0, 900], [180, 930], [420, 915], [700, 935], [1000, 915]]);
    for (const [x, y, r] of [[190, 938, 40], [260, 950, 48], [410, 946, 40], [620, 950, 36]]) disc(g, '#a8977a', x, y, r, 0.45);
    glints(g, '#86cbe0', 120, 830, 6, 170);
    glints(g, '#86cbe0', 760, 958, 2, 240);
    sail(g, '#d2502f', '#fff', 100, 880, 0.95);
  },
};

/** Prague: the bridge tower and the castle on its hill. */
const czechia: PlaceScene = {
  sky: ['#d8765c', '#f5b07c', '#fde0b0'],
  trail: '#fffaf0',
  band: '#3a3558',
  ink: '#fde0b0',
  paint: (g) => {
    sun(g, '#fff3d0', 640, 430, 92);
    ground(g, '#a87a7e', [[0, 640], [280, 540], [640, 600], [1000, 690]]);
    const far = '#6b5277';
    box(g, far, 90, 500, 520, 90);
    windows(g, '#f5b07c', 108, 524, 13, 1, 38, 1, 12, 20);
    box(g, far, 270, 400, 150, 130);
    for (const [x, t, w] of [[290, 270, 42], [352, 270, 42], [440, 330, 34]]) {
      box(g, far, x, t + 80, w, 160);
      shape(g, far, [[x - 4, t + 84], [x + w / 2, t], [x + w + 4, t + 84]]);
    }
    ground(g, '#7d8a5c', [[0, 720], [260, 590], [560, 650], [1000, 740]]);
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 9; i++) {
        const x = -10 + i * 84 + r * 34;
        const y = 690 + r * 60 + ((i * 23) % 20);
        box(g, ['#fbe3bd', '#f3c08a', '#f7d3a8'][i % 3], x, y, 78, 130);
        shape(g, r ? '#c4512d' : '#a8432c', [[x - 4, y + 2], [x + 39, y - 44], [x + 82, y + 2]]);
        windows(g, '#6b4a4a', x + 18, y + 18, 2, 1, 28, 1, 13, 20);
      }
    }
    // The river and the bridge of statues.
    box(g, '#5a7d92', 0, 850, 1000, 152);
    glints(g, '#fde0b0', 480, 940, 2, 240);
    path(g, '#cda87c', (p) => p.rect(0, 800, 1000, 140));
    for (let x = 80; x < 780; x += 170) {
      path(g, '#4b6a80', (p) => {
        p.moveTo(x - 58, 942);
        p.lineTo(x - 58, 900);
        p.arc(x, 900, 58, Math.PI, 0);
        p.lineTo(x + 58, 942);
      });
    }
    box(g, '#e0c096', 0, 792, 1000, 16);
    for (const x of [165, 335, 505, 675]) {
      box(g, '#3a3558', x - 13, 776, 26, 18);
      path(g, '#3a3558', (p) => {
        p.moveTo(x - 11, 778);
        p.quadraticCurveTo(x - 10, 724, x, 716);
        p.quadraticCurveTo(x + 12, 724, x + 11, 778);
      });
      disc(g, '#3a3558', x, 710, 9);
    }
    const stone = '#4a3f5c';
    box(g, stone, 780, 400, 170, 602);
    box(g, '#3a3050', 900, 400, 50, 602);
    arch(g, '#f5b07c', 850, 802, 86, 170);
    for (const y of [450, 540]) for (const x of [822, 868]) arch(g, '#f5b07c', x, y + 40, 20, 54);
    shape(g, '#2c2540', [[770, 404], [812, 250], [918, 250], [960, 404]]);
    for (const x of [780, 950]) shape(g, '#2c2540', [[x - 18, 404], [x, 270], [x + 18, 404]]);
    for (const x of [822, 908]) line(g, '#f3c13a', 5, [[x, 252], [x, 214]]);
  },
};

/** The cliffs, the lighthouse and a great deal of green. */
const ireland: PlaceScene = {
  sky: ['#5f8fa8', '#b3cfc9', '#f5e6c2'],
  trail: '#fffaf0',
  band: '#1e6b46',
  ink: '#f5e6c2',
  paint: (g) => {
    sun(g, '#fff3cf', 260, 430, 86);
    cloud(g, '#eef0e2', 180, 330, 1.3);
    cloud(g, '#eef0e2', 560, 290, 1);
    box(g, '#2f7a94', 0, 640, 1000, 362);
    glints(g, '#f5e6c2', 260, 664, 6, 230);
    const cliff = (x: number, y: number, w: number, tone: string, side: string, grass: string) => {
      path(g, tone, (p) => {
        p.moveTo(1000, y - 60);
        p.lineTo(x + w * 0.3, y - 10);
        p.lineTo(x, y + 8);
        p.lineTo(x + 26, y + 130);
        p.lineTo(x + 8, y + 260);
        p.lineTo(x + 46, 1002);
        p.lineTo(1000, 1002);
      });
      for (let k = 1; k < 6; k++) line(g, side, 7, [[x + 30 + k * 8, y + 34 + k * 44], [1000, y + 14 + k * 44]]);
      path(g, grass, (p) => {
        p.moveTo(1000, y - 74);
        p.quadraticCurveTo(x + w * 0.4, y - 40, x - 6, y + 6);
        p.quadraticCurveTo(x + w * 0.4, y + 30, 1000, y - 6);
      });
    };
    cliff(690, 500, 310, '#6f7f86', '#5c6b74', '#7bab5c');
    cliff(560, 590, 440, '#5f6e73', '#4d5b62', '#5f9c4d');
    cliff(400, 700, 600, '#4c5a5e', '#3d494e', '#478a42');
    // Lighthouse.
    shape(g, '#fffaf0', [[776, 660], [790, 430], [846, 430], [860, 660]]);
    shape(g, '#d2402f', [[781, 580], [785, 520], [851, 520], [855, 580]]);
    box(g, '#33424a', 780, 420, 76, 12);
    box(g, '#ffd23f', 796, 382, 44, 40);
    dome(g, '#d2402f', 818, 384, 30);
    ground(g, '#2f7440', [[0, 950], [200, 890], [480, 950], [1000, 830]]);
    ground(g, '#3f8c4a', [[0, 990], [300, 940], [700, 980], [1000, 900]]);
    // Sheep.
    for (const [x, y, s] of [[640, 900, 1], [770, 930, 1.2], [180, 930, 1.1]]) {
      for (const d of [-14, 14]) line(g, '#2c2f33', 6 * s, [[x + d * s, y + 10 * s], [x + d * s, y + 32 * s]]);
      for (const [dx, dy] of [[-20, 0], [0, -9], [20, 0], [0, 6]]) disc(g, '#fffaf0', x + dx * s, y + dy * s, 18 * s);
      disc(g, '#2c2f33', x + 38 * s, y - 6 * s, 11 * s, 1.2);
    }
    for (const x of [420, 450, 500]) glints(g, '#e8f0ea', x, 975, 1, 60);
  },
};

/** A castle on the loch, purple with heather. */
const scotland: PlaceScene = {
  sky: ['#4a5d86', '#a98fae', '#f3c7b0'],
  trail: '#fff3e6',
  band: '#4b2d5f',
  ink: '#f3d3bd',
  paint: (g) => {
    sun(g, '#ffeed2', 250, 500, 84);
    peak(g, 200, 700, 660, 270, '#8a7fa6', '#6f6590');
    peak(g, 820, 700, 760, 380, '#7f7299', '#625783');
    ground(g, '#5f6a7c', [[0, 690], [300, 640], [640, 690], [1000, 640]]);
    box(g, '#5f86a0', 0, 700, 1000, 302);
    glints(g, '#f3c7b0', 250, 730, 6, 240);
    ground(g, '#5a6b4c', [[0, 1002], [300, 1002], [440, 800], [700, 760], [1000, 780]]);
    const stone = '#a38f88';
    const shade = '#7e6b6a';
    const keep = (x: number, y: number, w: number, h: number) => {
      box(g, stone, x, y, w, h);
      box(g, shade, x + w * 0.7, y, w * 0.3, h);
      for (let k = x - 6; k < x + w; k += 26) box(g, stone, k, y - 16, 17, 20);
    };
    keep(560, 560, 230, 230);
    keep(760, 630, 130, 160);
    keep(520, 460, 100, 330);
    shape(g, '#57506b', [[590, 546], [640, 470], [730, 470], [770, 546]]);
    shape(g, '#57506b', [[532, 446], [570, 370], [608, 446]]);
    windows(g, '#ffd98a', 548, 500, 2, 3, 28, 80, 13, 30);
    windows(g, '#ffd98a', 646, 600, 3, 2, 42, 76, 14, 30);
    windows(g, '#ffd98a', 790, 680, 2, 1, 40, 1, 13, 28);
    // Stone bridge to the island.
    path(g, stone, (p) => {
      p.rect(130, 780, 360, 34);
      p.rect(130, 800, 360, 70);
    });
    for (const x of [195, 310, 425]) dome(g, '#5f86a0', x, 872, 46, 1.1);
    ground(g, '#6b7a4c', [[0, 800], [120, 782], [220, 880], [300, 1002], [1000, 1002]]);
    ground(g, '#75497f', [[0, 940], [240, 880], [520, 950], [800, 890], [1000, 930]]);
    for (let i = 0; i < 46; i++) {
      const [x, y] = [(i * 379) % 1000, 926 + ((i * 53) % 74)];
      disc(g, i % 3 ? '#a86bb0' : '#d59ad2', x, y, 9 + (i % 4) * 2);
    }
    // Stag.
    const deer = '#3a2438';
    path(g, deer, (p) => {
      p.ellipse(180, 836, 52, 23, 0, 0, Math.PI * 2);
      p.moveTo(206, 836);
      p.lineTo(226, 768);
      p.lineTo(262, 776);
      p.lineTo(258, 790);
      p.lineTo(240, 792);
      p.lineTo(228, 846);
    });
    for (const x of [142, 158, 204, 218]) line(g, deer, 9, [[x, 846], [x, 906]]);
    line(g, deer, 6, [[232, 770], [210, 736], [204, 700]]);
    line(g, deer, 5, [[212, 740], [184, 726]]);
    line(g, deer, 6, [[238, 770], [256, 736], [266, 700]]);
    line(g, deer, 5, [[254, 740], [282, 728]]);
  },
};

/** A fjord with red cabins on the shore. */
const norway: PlaceScene = {
  sky: ['#16324f', '#1f6f7d', '#7fd0b0'],
  trail: '#eafff4',
  band: '#a32a2f',
  ink: '#fff1dc',
  paint: (g) => {
    // Northern lights.
    for (const [x, tone, a] of [[180, '138,255,192', 0.42], [420, '182,255,216', 0.34], [690, '125,232,216', 0.4]] as const) {
      const fade = g.createLinearGradient(0, -300, 0, 470);
      fade.addColorStop(0, `rgba(${tone},0)`);
      fade.addColorStop(0.6, `rgba(${tone},${a})`);
      fade.addColorStop(1, `rgba(${tone},0)`);
      g.fillStyle = fade;
      g.beginPath();
      g.moveTo(x, -400);
      g.bezierCurveTo(x + 180, 0, x - 120, 180, x + 60, 480);
      g.lineTo(x + 170, 480);
      g.bezierCurveTo(x, 160, x + 300, 0, x + 150, -400);
      g.fill();
    }
    for (let i = 0; i < 22; i++) disc(g, '#eafff4', (i * 173) % 1000, 20 + ((i * 97) % 380), 2 + (i % 3));
    peak(g, 500, 720, 460, 240, '#4d7d8c', '#38616f', '#eaf6f2');
    peak(g, 130, 760, 620, 440, '#3f6473', '#2c4b5a', '#eaf6f2');
    peak(g, 880, 760, 620, 520, '#3f6473', '#2c4b5a', '#eaf6f2');
    box(g, '#1d5566', 0, 740, 1000, 262);
    glints(g, '#7fd0b0', 500, 764, 7, 210);
    ground(g, '#24483f', [[0, 770], [200, 760], [340, 880], [420, 1002], [1000, 1002]]);
    shape(g, '#24483f', [[1000, 760], [830, 790], [690, 900], [600, 1002], [1000, 1002]]);
    const cabin = (x: number, y: number, s: number, wall: string) => {
      for (const d of [14, 60, 106]) box(g, '#3a2a28', x + d * s, y, 7 * s, 34 * s);
      box(g, wall, x, y - 74 * s, 126 * s, 76 * s);
      shape(g, '#eaf6f2', [[x - 10 * s, y - 70 * s], [x + 63 * s, y - 128 * s], [x + 136 * s, y - 70 * s], [x + 126 * s, y - 62 * s], [x + 63 * s, y - 112 * s], [x, y - 62 * s]]);
      for (const d of [18, 78]) {
        box(g, '#fff', x + d * s, y - 54 * s, 30 * s, 32 * s);
        box(g, '#ffd36a', x + (d + 4) * s, y - 50 * s, 22 * s, 24 * s);
      }
    };
    for (const [x, y, h] of [[40, 800, 120], [120, 790, 90], [930, 800, 130], [860, 810, 90]]) pine(g, '#16352f', x, y, h);
    cabin(60, 880, 1, '#c4342f');
    cabin(800, 890, 1.15, '#c4342f');
    cabin(180, 960, 1.2, '#e0a02f');
    cabin(660, 970, 1, '#a32a2f');
  },
};

/** Stockholm's old town on the water. */
const sweden: PlaceScene = {
  sky: ['#2f6fa3', '#8fc1d6', '#fdeabf'],
  trail: '#fffaf0',
  band: '#1d4e86',
  ink: '#ffd766',
  paint: (g) => {
    sun(g, '#fff0bd', 240, 430, 88);
    cloud(g, '#fff8e6', 420, 340, 1);
    // City hall with its three crowns.
    box(g, '#a8452f', 760, 330, 130, 520);
    box(g, '#83321f', 850, 330, 40, 520);
    windows(g, '#3a2a2a', 784, 380, 3, 1, 30, 1, 14, 60);
    box(g, '#4f8c7a', 780, 296, 90, 36);
    for (let x = 786; x < 866; x += 18) box(g, '#a8452f', x, 262, 7, 40);
    dome(g, '#4f8c7a', 825, 266, 44, 0.8);
    line(g, '#ffd23f', 6, [[825, 236], [825, 176]]);
    for (const [x, y] of [[825, 176], [809, 192], [841, 192]]) disc(g, '#ffd23f', x, y, 9);
    // Church spire.
    box(g, '#a8452f', 420, 420, 76, 400);
    shape(g, '#38506b', [[412, 422], [458, 190], [504, 422]]);
    line(g, '#ffd23f', 5, [[458, 150], [458, 196]]);
    const tones = ['#e8a13c', '#c9583a', '#f0c16b', '#d97b4a', '#f7dfa8', '#b94a34', '#e8b45a', '#d3683f'];
    tones.forEach((tone, i) => {
      const x = 10 + i * 118;
      const h = 210 + ((i * 47) % 70);
      box(g, tone, x, 860 - h, 114, h);
      // Stepped gables.
      for (let k = 0; k < 3; k++) box(g, tone, x + 14 + k * 16, 860 - h - 20 - k * 20, 86 - k * 32, 24);
      windows(g, '#fffaf0', x + 16, 860 - h + 18, 3, 4, 31, 52, 20, 32);
      windows(g, '#3f5f7a', x + 19, 860 - h + 21, 3, 4, 31, 52, 14, 26);
    });
    box(g, '#cbb79a', 0, 850, 1000, 22);
    box(g, '#2a6a94', 0, 870, 1000, 132);
    tones.forEach((tone, i) => {
      g.globalAlpha = 0.28;
      box(g, tone, 24 + i * 118, 872, 86, 60 + ((i * 31) % 40));
      g.globalAlpha = 1;
    });
    glints(g, '#fdeabf', 300, 900, 4, 260);
    // White archipelago ferry.
    path(g, '#fffaf0', (p) => {
      p.moveTo(500, 908);
      p.lineTo(830, 908);
      p.lineTo(800, 956);
      p.lineTo(530, 956);
    });
    box(g, '#fffaf0', 560, 872, 200, 38);
    windows(g, '#1d4e86', 574, 882, 6, 1, 31, 1, 19, 16);
    box(g, '#ffd23f', 640, 832, 34, 42);
    box(g, '#1d4e86', 640, 844, 34, 12);
  },
};

/** Copenhagen: Nyhavn. */
const denmark: PlaceScene = {
  sky: ['#5fa8c9', '#b9dde0', '#fdf0d0'],
  trail: '#fff',
  band: '#c4283a',
  ink: '#fff6e6',
  paint: (g) => {
    sun(g, '#fff4cc', 760, 340, 84);
    cloud(g, '#fff', 260, 340, 1.2);
    cloud(g, '#fff', 900, 460, 0.9);
    const tones = ['#e8553f', '#f3b83c', '#3f7fa8', '#f7e3bd', '#d9743c', '#6fa88c', '#f0c95a', '#c4384a'];
    tones.forEach((tone, i) => {
      const x = i * 126 - 4;
      const h = 270 + ((i * 61) % 100);
      const y = 840 - h;
      box(g, tone, x, y, 124, h);
      shape(g, i % 2 ? '#8c3a2b' : '#4d4a55', [[x - 2, y + 2], [x + 18, y - 70], [x + 106, y - 70], [x + 126, y + 2]]);
      box(g, '#fffaf0', x + 48, y - 50, 28, 34);
      box(g, '#34495a', x + 53, y - 44, 18, 24);
      windows(g, '#fffaf0', x + 14, y + 20, 3, 4, 36, 62, 25, 42);
      windows(g, '#34495a', x + 18, y + 24, 3, 4, 36, 62, 17, 34);
      box(g, ['#fffaf0', '#c4283a'][i % 2], x + 8, 790, 108, 14);
    });
    box(g, '#b9a68c', 0, 838, 1000, 30);
    box(g, '#2f7391', 0, 866, 1000, 136);
    tones.forEach((tone, i) => {
      g.globalAlpha = 0.3;
      box(g, tone, i * 126 + 14, 868, 90, 50 + ((i * 37) % 50));
      g.globalAlpha = 1;
    });
    const ship = (x: number, s: number, hull: string) => {
      line(g, '#4a2f22', 9 * s, [[x - 60 * s, 900], [x - 60 * s, 900 - 390 * s]]);
      line(g, '#4a2f22', 8 * s, [[x + 70 * s, 900], [x + 70 * s, 900 - 330 * s]]);
      line(g, '#4a2f22', 5 * s, [[x - 190 * s, 890], [x - 60 * s, 900 - 380 * s], [x + 70 * s, 900 - 320 * s], [x + 170 * s, 890]]);
      line(g, '#4a2f22', 6 * s, [[x - 60 * s, 900 - 130 * s], [x + 40 * s, 900 - 200 * s]]);
      path(g, '#f7ead0', (p) => p.roundRect(x - 58 * s, 900 - 126 * s, 106 * s, 20 * s, 10 * s));
      path(g, hull, (p) => {
        p.moveTo(x - 170 * s, 880);
        p.quadraticCurveTo(x, 910, x + 170 * s, 874);
        p.quadraticCurveTo(x + 140 * s, 960, x + 100 * s, 962);
        p.lineTo(x - 110 * s, 962);
        p.quadraticCurveTo(x - 150 * s, 950, x - 170 * s, 880);
      });
      line(g, '#fffaf0', 6 * s, [[x - 160 * s, 900], [x, 918], [x + 158 * s, 894]]);
    };
    ship(270, 1, '#1f4a5c');
    ship(730, 0.9, '#7a2f28');
    glints(g, '#b9dde0', 500, 972, 1, 420);
  },
};

/** Lapland: a cabin in the snow, a reindeer and the lights. */
const finland: PlaceScene = {
  sky: ['#1c2350', '#3f4f8f', '#a98fc4', '#f3c6cf'],
  trail: '#fff',
  band: '#f4f7fb',
  ink: '#27407f',
  paint: (g) => {
    g.globalAlpha = 0.3;
    path(g, '#7dffc8', (p) => {
      p.moveTo(-20, 300);
      p.bezierCurveTo(260, 120, 420, 420, 700, 200);
      p.bezierCurveTo(840, 90, 940, 160, 1020, 60);
      p.lineTo(1020, -140);
      p.bezierCurveTo(800, 40, 700, -60, 520, 80);
      p.bezierCurveTo(340, 200, 200, -40, -20, 80);
    });
    g.globalAlpha = 1;
    for (let i = 0; i < 26; i++) disc(g, '#fff', (i * 211) % 1000, 20 + ((i * 83) % 420), 2 + (i % 3));
    ground(g, '#8f93c4', [[0, 640], [300, 560], [640, 640], [1000, 570]]);
    ground(g, '#c3cbe6', [[0, 730], [280, 690], [600, 740], [1000, 690]]);
    const snowy = (x: number, y: number, h: number) => {
      pine(g, '#2a4a66', x, y, h);
      for (const [top, w] of [[1, 0.09], [0.8, 0.13], [0.56, 0.17]]) {
        shape(g, '#fff', [[x, y - h * top], [x + h * w, y - h * (top - 0.21)], [x, y - h * (top - 0.15)], [x - h * w, y - h * (top - 0.21)]]);
      }
    };
    for (const [x, y, h] of [[60, 780, 330], [170, 770, 230], [270, 760, 170], [940, 780, 360], [830, 765, 230], [740, 755, 160]]) snowy(x, y, h);
    ground(g, '#eef2fb', [[0, 800], [260, 760], [560, 800], [1000, 760]]);
    // The cabin.
    box(g, '#7a4327', 430, 700, 250, 150);
    for (let y = 722; y < 850; y += 24) box(g, '#5f321d', 430, y, 250, 5);
    box(g, '#5f321d', 610, 590, 34, 80);
    path(g, '#fff', (p) => {
      p.moveTo(396, 712);
      p.lineTo(555, 586);
      p.lineTo(714, 712);
      p.quadraticCurveTo(690, 736, 666, 706);
      p.lineTo(555, 626);
      p.lineTo(444, 706);
      p.quadraticCurveTo(420, 736, 396, 712);
    });
    box(g, '#ffd36a', 460, 750, 56, 50);
    line(g, '#5f321d', 6, [[488, 750], [488, 800]]);
    box(g, '#c4342f', 582, 750, 54, 100);
    for (const [x, y, r] of [[640, 556, 14], [662, 520, 20], [650, 474, 26]]) disc(g, 'rgba(255,255,255,.6)', x, y, r);
    ground(g, '#fff', [[0, 900], [300, 840], [620, 870], [1000, 830]]);
    ground(g, '#dfe6f5', [[0, 970], [340, 920], [700, 960], [1000, 920]]);
    // Reindeer.
    const fur = '#6b4636';
    path(g, fur, (p) => {
      p.ellipse(230, 860, 62, 28, 0, 0, Math.PI * 2);
      p.moveTo(266, 860);
      p.lineTo(290, 792);
      p.lineTo(330, 802);
      p.lineTo(326, 818);
      p.lineTo(306, 820);
      p.lineTo(292, 874);
    });
    path(g, '#fff', (p) => p.ellipse(284, 846, 13, 26, 0.3, 0, Math.PI * 2));
    for (const x of [184, 204, 256, 274]) line(g, fur, 10, [[x, 872], [x, 940]]);
    line(g, '#e8d5c0', 7, [[296, 794], [270, 750], [276, 700]]);
    line(g, '#e8d5c0', 6, [[272, 752], [240, 726]]);
    line(g, '#e8d5c0', 7, [[304, 794], [324, 750], [318, 700]]);
    line(g, '#e8d5c0', 6, [[322, 752], [354, 728]]);
    disc(g, '#c4342f', 330, 810, 8);
  },
};

/** A waterfall, black sand and a volcano that is awake. */
const iceland: PlaceScene = {
  sky: ['#26355f', '#6b5f97', '#ef8f7a'],
  trail: '#fff1e2',
  band: '#1f3f5c',
  ink: '#ffd9bd',
  paint: (g) => {
    // The volcano.
    g.globalAlpha = 0.5;
    for (const [x, y, r] of [[720, 330, 60], [770, 270, 76], [710, 210, 84], [800, 150, 100]]) disc(g, '#a38fb0', x, y, r);
    g.globalAlpha = 1;
    path(g, '#3f3a5c', (p) => {
      p.moveTo(380, 760);
      p.quadraticCurveTo(620, 640, 670, 400);
      p.lineTo(780, 400);
      p.quadraticCurveTo(840, 640, 1080, 760);
    });
    for (const [x, h] of [[690, 90], [725, 130], [760, 84]]) line(g, '#ff7a2f', 13, [[725, 404], [x, 404 - h]]);
    path(g, '#ff7a2f', (p) => {
      p.moveTo(672, 398);
      p.lineTo(780, 398);
      p.quadraticCurveTo(770, 480, 800, 560);
      p.quadraticCurveTo(764, 540, 750, 470);
      p.quadraticCurveTo(740, 560, 700, 640);
      p.quadraticCurveTo(706, 520, 672, 398);
    });
    ground(g, '#56607a', [[0, 700], [420, 690], [700, 740], [1000, 720]]);
    // The falls.
    path(g, '#3d4a55', (p) => p.rect(0, 610, 620, 330));
    path(g, '#6f9a5c', (p) => {
      p.moveTo(0, 560);
      p.quadraticCurveTo(300, 590, 640, 600);
      p.quadraticCurveTo(650, 640, 610, 650);
      p.quadraticCurveTo(300, 650, 0, 640);
    });
    for (let x = 14; x < 610; x += 42) box(g, '#2f3a44', x, 650, 10, 280);
    path(g, '#eaf6fb', (p) => {
      p.moveTo(200, 600);
      p.lineTo(390, 606);
      p.lineTo(410, 930);
      p.lineTo(180, 930);
    });
    for (const x of [226, 262, 300, 340, 372]) line(g, '#a9d3e3', 7, [[x, 630], [x + (x - 295) * 0.08, 900]]);
    ground(g, '#2c5f7d', [[0, 910], [300, 900], [700, 890], [1000, 860]]);
    for (const [x, y, r] of [[200, 916, 46], [260, 908, 56], [330, 906, 58], [400, 918, 44]]) disc(g, '#fff', x, y, r, 0.6);
    glints(g, '#a9d3e3', 560, 926, 3, 300);
    ground(g, '#23262e', [[0, 1002], [400, 1002], [700, 940], [1000, 900]]);
    // A puffin.
    path(g, '#1c1d24', (p) => p.ellipse(850, 850, 46, 72, 0.12, 0, Math.PI * 2));
    path(g, '#fff', (p) => p.ellipse(832, 866, 30, 52, 0.12, 0, Math.PI * 2));
    disc(g, '#1c1d24', 838, 776, 38);
    disc(g, '#fff', 828, 778, 25);
    path(g, '#ff7a2f', (p) => {
      p.moveTo(812, 762);
      p.quadraticCurveTo(770, 768, 764, 792);
      p.quadraticCurveTo(790, 800, 814, 796);
    });
    disc(g, '#1c1d24', 830, 772, 6);
    for (const x of [832, 862]) line(g, '#ff7a2f', 9, [[x, 918], [x, 940], [x - 14, 942]]);
  },
};

/** The guild houses and the tower of the Grand Place. */
const belgium: PlaceScene = {
  sky: ['#2d3f6b', '#7d6f9c', '#f2b78c'],
  trail: '#ffeccf',
  band: '#2a2230',
  ink: '#f7c948',
  paint: (g) => {
    sun(g, '#ffe9bd', 270, 520, 90);
    const stone = '#ecd2a4';
    const shade = '#c9a572';
    // Town hall.
    box(g, stone, 560, 560, 440, 320);
    shape(g, '#4a3f5c', [[550, 562], [590, 470], [990, 470], [1010, 562]]);
    for (let x = 586; x < 1000; x += 46) {
      arch(g, '#5c4632', x, 680, 24, 80);
      arch(g, '#5c4632', x, 870, 30, 120);
      shape(g, stone, [[x - 8, 562], [x, 520], [x + 8, 562]]);
    }
    box(g, stone, 650, 360, 110, 520);
    box(g, shade, 726, 360, 34, 520);
    for (const y of [460, 580, 700]) for (const x of [676, 706]) arch(g, '#5c4632', x, y, 17, 74);
    box(g, stone, 668, 250, 74, 120);
    arch(g, '#5c4632', 705, 350, 26, 72);
    shape(g, shade, [[660, 254], [705, 70], [750, 254]]);
    for (const x of [650, 760]) shape(g, stone, [[x - 9, 362], [x, 290], [x + 9, 362]]);
    disc(g, '#f7c948', 705, 62, 11);
    // Guild houses with gold on them.
    const tones = ['#d9a35a', '#f0d2a0', '#c98650', '#e8bf82', '#b9764a'];
    tones.forEach((tone, i) => {
      const x = i * 112 - 6;
      const y = 600 + ((i * 43) % 60);
      box(g, tone, x, y, 110, 300);
      path(g, tone, (p) => {
        p.moveTo(x, y + 2);
        p.quadraticCurveTo(x + 24, y - 10, x + 24, y - 44);
        p.quadraticCurveTo(x + 40, y - 48, x + 42, y - 78);
        p.arc(x + 55, y - 78, 13, Math.PI, 0);
        p.quadraticCurveTo(x + 70, y - 48, x + 86, y - 44);
        p.quadraticCurveTo(x + 86, y - 10, x + 110, y + 2);
      });
      disc(g, '#f7c948', x + 55, y - 40, 11);
      box(g, '#f7c948', x, y, 110, 6);
      windows(g, '#4a3a42', x + 12, y + 20, 3, 4, 32, 66, 22, 46);
      box(g, '#f7c948', x, y + 140, 110, 5);
    });
    ground(g, '#8a7a86', [[0, 880], [500, 880], [1000, 880]]);
    for (let r = 0; r < 4; r++) for (let x = (r % 2) * 45 - 20; x < 1000; x += 90) box(g, '#76667a', x, 900 + r * 27, 54, 5);
    // The flower carpet.
    path(g, '#c4283a', (p) => p.ellipse(480, 945, 250, 36, 0, 0, Math.PI * 2));
    path(g, '#f7c948', (p) => p.ellipse(480, 943, 180, 24, 0, 0, Math.PI * 2));
    path(g, '#fff6e6', (p) => p.ellipse(480, 941, 110, 14, 0, 0, Math.PI * 2));
    path(g, '#c4283a', (p) => p.ellipse(480, 940, 50, 7, 0, 0, Math.PI * 2));
  },
};

/** Bran: the castle on its rock, and bats. */
const romania: PlaceScene = {
  sky: ['#2a1f45', '#6b3a68', '#e0705a', '#f9b872'],
  trail: '#ffe7c4',
  band: '#2a1f3a',
  ink: '#f9b872',
  paint: (g) => {
    sun(g, '#ffe3a6', 290, 480, 110);
    peak(g, 120, 760, 560, 260, '#7a4a70', '#5f3a60');
    peak(g, 880, 760, 700, 340, '#7a4a70', '#5f3a60');
    ground(g, '#4a3358', [[0, 760], [260, 700], [600, 760], [1000, 700]]);
    path(g, '#5c4a52', (p) => {
      p.moveTo(330, 1002);
      p.lineTo(420, 740);
      p.lineTo(500, 690);
      p.lineTo(760, 670);
      p.lineTo(850, 760);
      p.lineTo(930, 1002);
    });
    shape(g, '#46363f', [[640, 1002], [690, 760], [760, 670], [850, 760], [930, 1002]]);
    const wall = '#f3dcc0';
    const shade = '#cda894';
    const roof = '#a83c2c';
    const tower = (x: number, y: number, w: number, base: number, tip: number) => {
      box(g, wall, x, y, w, base - y);
      box(g, shade, x + w * 0.66, y, w * 0.34, base - y);
      shape(g, roof, [[x - 10, y + 4], [x + w / 2, y - tip], [x + w + 10, y + 4]]);
      shape(g, '#7d2a22', [[x + w / 2, y - tip], [x + w + 10, y + 4], [x + w * 0.6, y + 4]]);
    };
    tower(610, 370, 90, 700, 140);
    box(g, wall, 470, 530, 290, 190);
    shape(g, roof, [[458, 534], [500, 460], [740, 460], [774, 534]]);
    tower(440, 470, 100, 760, 150);
    tower(720, 510, 96, 760, 130);
    tower(560, 590, 80, 740, 90);
    windows(g, '#ffcf6a', 464, 510, 2, 3, 32, 74, 15, 28);
    windows(g, '#ffcf6a', 634, 400, 1, 2, 1, 74, 16, 28);
    windows(g, '#4a2f3a', 552, 552, 2, 1, 110, 1, 15, 26);
    windows(g, '#ffcf6a', 742, 550, 2, 2, 30, 80, 14, 28);
    windows(g, '#ffcf6a', 590, 630, 1, 1, 1, 1, 18, 34);
    for (const [x, y, h] of [[30, 1000, 330], [130, 1004, 260], [220, 1006, 330], [320, 1006, 220], [410, 1008, 170], [980, 1000, 340], [890, 1004, 240], [800, 1008, 160], [600, 1008, 130], [700, 1008, 150], [510, 1008, 120]]) pine(g, '#1d1a30', x, y, h);
    const bat = (x: number, y: number, s: number) => path(g, '#1d1530', (p) => {
      p.moveTo(x, y);
      p.quadraticCurveTo(x - 26 * s, y - 34 * s, x - 66 * s, y - 14 * s);
      p.quadraticCurveTo(x - 44 * s, y - 4 * s, x - 40 * s, y + 14 * s);
      p.quadraticCurveTo(x - 20 * s, y, x, y + 22 * s);
      p.quadraticCurveTo(x + 20 * s, y, x + 40 * s, y + 14 * s);
      p.quadraticCurveTo(x + 44 * s, y - 4 * s, x + 66 * s, y - 14 * s);
      p.quadraticCurveTo(x + 26 * s, y - 34 * s, x, y);
    });
    bat(300, 420, 1);
    bat(400, 340, 0.7);
    bat(850, 330, 0.9);
    bat(210, 560, 0.6);
  },
};

/** Saint Basil's under the first snow. */
const russia: PlaceScene = {
  sky: ['#355a8f', '#8fb0cf', '#fbdcc4'],
  trail: '#fff',
  band: '#8f2430',
  ink: '#ffe3bd',
  paint: (g) => {
    sun(g, '#fff0d2', 200, 450, 80);
    const brick = '#b5402f';
    const dark = '#8c2d24';
    // The wall behind.
    box(g, dark, 0, 740, 1000, 140);
    for (let x = 0; x < 1000; x += 44) box(g, dark, x, 720, 26, 24);
    const drum = (x: number, y: number, w: number, tones: [string, string], r: number) => {
      box(g, brick, x - w / 2, y, w, 890 - y);
      box(g, dark, x + w * 0.2, y, w * 0.3, 890 - y);
      box(g, '#fff1dc', x - w / 2 - 4, y + 4, w + 8, 9);
      box(g, '#fff1dc', x - w / 2 - 4, y + 92, w + 8, 9);
      arch(g, '#fff1dc', x, y + 80, w * 0.36, 58);
      arch(g, '#4a2430', x, y + 80, w * 0.22, 48);
      onion(g, tones[0], x, y + 4, r);
      g.save();
      g.beginPath();
      g.moveTo(x - r * 0.62, y + 4);
      g.bezierCurveTo(x - r * 1.5, y + 4 - r * 0.8, x - r * 0.35, y + 4 - r * 1.35, x, y + 4 - r * 2.2);
      g.bezierCurveTo(x + r * 0.35, y + 4 - r * 1.35, x + r * 1.5, y + 4 - r * 0.8, x + r * 0.62, y + 4);
      g.clip();
      for (let k = -5; k < 6; k++) line(g, tones[1], r * 0.17, [[x + k * r * 0.45 - r, y + 10], [x + k * r * 0.45 + r, y - r * 2.2]]);
      g.restore();
      line(g, '#ffd23f', 5, [[x, y - r * 2.1], [x, y - r * 2.1 - 40]]);
      line(g, '#ffd23f', 5, [[x - 11, y - r * 2.1 - 24], [x + 11, y - r * 2.1 - 24]]);
    };
    // The middle tent.
    box(g, brick, 520, 480, 120, 400);
    shape(g, brick, [[516, 484], [580, 220], [644, 484]]);
    shape(g, dark, [[580, 220], [644, 484], [600, 484]]);
    for (const y of [330, 400, 460]) line(g, '#fff1dc', 6, [[580 - (y - 220) * 0.24, y], [580 + (y - 220) * 0.24, y]]);
    onion(g, '#ffd23f', 580, 232, 26);
    line(g, '#ffd23f', 5, [[580, 176], [580, 130]]);
    drum(390, 560, 96, ['#2f8f6b', '#f7d96b'], 56);
    drum(770, 550, 96, ['#e8a13c', '#2f6fa3'], 56);
    drum(480, 660, 96, ['#c4384a', '#fff1dc'], 50);
    drum(680, 650, 96, ['#2f6fa3', '#fff1dc'], 52);
    drum(300, 690, 84, ['#e8a13c', '#c4384a'], 44);
    drum(870, 690, 84, ['#2f8f6b', '#fff1dc'], 44);
    drum(580, 740, 92, ['#3f7f5c', '#ffd23f'], 42);
    ground(g, '#fff', [[0, 890], [260, 860], [560, 896], [1000, 866]]);
    ground(g, '#dde8f2', [[0, 960], [300, 920], [700, 964], [1000, 920]]);
    for (const [x, y, h] of [[70, 940, 230], [160, 930, 150], [960, 930, 170]]) pine(g, '#2f5a4c', x, y, h);
    for (let i = 0; i < 40; i++) disc(g, '#fff', (i * 137) % 1000, 60 + ((i * 211) % 840), 4 + (i % 3) * 2);
  },
};

/** Kotor: a bay between mountains, with a church on its own island. */
const montenegro: PlaceScene = {
  sky: ['#3c6f9c', '#9dbfc9', '#fbdcb0'],
  trail: '#fffaf0',
  band: '#17495f',
  ink: '#fbdcb0',
  paint: (g) => {
    sun(g, '#fff1cc', 480, 440, 84);
    peak(g, 520, 720, 560, 260, '#8fa9ac', '#76929a');
    peak(g, 130, 760, 640, 480, '#5f8280', '#476a6e');
    peak(g, 900, 760, 680, 560, '#5f8280', '#476a6e');
    box(g, '#2a7f97', 0, 730, 1000, 272);
    glints(g, '#fbdcb0', 480, 752, 5, 220);
    // The old town along the shore.
    path(g, '#6f8f62', (p) => {
      p.moveTo(720, 764);
      p.quadraticCurveTo(800, 710, 1000, 716);
      p.lineTo(1000, 764);
    });
    for (let i = 0; i < 6; i++) {
      const [x, y] = [780 + i * 40, 676 - ((i * 19) % 30)];
      box(g, '#f3e2c4', x, y, 46, 70);
      shape(g, '#c4512d', [[x - 4, y + 2], [x + 23, y - 24], [x + 50, y + 2]]);
    }
    // The island church.
    path(g, '#a8a08c', (p) => p.ellipse(420, 868, 270, 32, 0, 0, Math.PI * 2));
    path(g, '#5f8c5c', (p) => p.ellipse(420, 856, 240, 20, 0, 0, Math.PI * 2));
    box(g, '#fbeed2', 330, 730, 190, 124);
    box(g, '#dcc7a0', 470, 730, 50, 124);
    shape(g, '#c4512d', [[320, 734], [350, 692], [500, 692], [530, 734]]);
    box(g, '#fbeed2', 390, 640, 100, 60);
    dome(g, '#5a93a8', 440, 642, 58, 1.05);
    line(g, '#f3c13a', 5, [[440, 582], [440, 546]]);
    box(g, '#fbeed2', 270, 600, 60, 254);
    arch(g, '#5c5048', 300, 664, 26, 48);
    shape(g, '#c4512d', [[262, 602], [300, 548], [338, 602]]);
    arch(g, '#7a4327', 425, 854, 34, 66);
    for (const x of [360, 480]) disc(g, '#5a93a8', x, 772, 13);
    for (const [x, h] of [[220, 150], [190, 110], [560, 140], [596, 100]]) {
      path(g, '#2f5a45', (p) => p.ellipse(x, 850 - h / 2, 17, h / 2, 0, 0, Math.PI * 2));
    }
    glints(g, '#9dd0d6', 420, 914, 3, 420);
    sail(g, '#fff', '#fff', 800, 860, 1.1);
  },
};

/** Azure coves and Ottoman houses stacked window upon window: Berat. */
const albania: PlaceScene = {
  sky: ['#c4412f', '#ee8a55', '#fbd291'],
  trail: '#fff3de',
  band: '#6e1a22',
  ink: '#fbd291',
  paint: (g) => {
    sun(g, '#fff0c4', 250, 460, 90);
    peak(g, 820, 720, 900, 420, '#b56a5a', '#97534c');
    ground(g, '#7f8a4c', [[0, 760], [260, 640], [560, 520], [800, 500], [1000, 560]]);
    // The castle wall on top.
    box(g, '#d9b98a', 520, 480, 330, 50);
    for (let x = 520; x < 850; x += 36) box(g, '#d9b98a', x, 464, 21, 20);
    box(g, '#d9b98a', 640, 420, 70, 90);
    for (let r = 0; r < 4; r++) {
      const n = 5 + r;
      for (let i = 0; i < n; i++) {
        const w = 126;
        const x = 560 - (n * 134) / 2 + i * 134 + (r % 2) * 14 + 20;
        const y = 556 + r * 88;
        box(g, '#fff8ea', x, y, w, 100);
        box(g, '#e3cfae', x + w - 24, y, 24, 100);
        shape(g, r % 2 ? '#a8472c' : '#c05a34', [[x - 10, y + 4], [x + 18, y - 30], [x + w - 18, y - 30], [x + w + 10, y + 4]]);
        windows(g, '#5c3526', x + 10, y + 18, 4, 1, 25, 1, 17, 44);
      }
    }
    ground(g, '#5f7a45', [[0, 900], [300, 890], [700, 900], [1000, 890]]);
    for (const [x, y, r] of [[60, 890, 44], [150, 900, 36], [930, 890, 46], [500, 904, 30]]) disc(g, '#3f5f38', x, y, r);
    box(g, '#3f8f9c', 0, 920, 1000, 82);
    glints(g, '#fbd291', 300, 936, 3, 320);
  },
};

export const EUROPE_SCENES: Readonly<Record<string, PlaceScene>> = {
  AUT: austria,
  HUN: hungary,
  POL: poland,
  SRB: serbia,
  BIH: bosnia,
  HRV: croatia,
  CZE: czechia,
  IRL: ireland,
  SCT: scotland,
  NOR: norway,
  SWE: sweden,
  DNK: denmark,
  FIN: finland,
  ISL: iceland,
  BEL: belgium,
  ROU: romania,
  RUS: russia,
  MNE: montenegro,
  ALB: albania,
};
