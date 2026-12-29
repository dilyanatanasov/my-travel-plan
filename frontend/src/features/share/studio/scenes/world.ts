import {
  arch, box, cloud, disc, dome, glints, ground, line, palm, path, peak, pine, sail,
  shape, sun, windows, type Ctx, type PlaceScene,
} from './brushes';

/** Marrakesh: the minaret over the evening market. */
const morocco: PlaceScene = {
  sky: ['#2f6f8f', '#f0a56a', '#fbd59a'],
  trail: '#fff6e6',
  band: '#a83a26',
  ink: '#ffe0a8',
  paint: (g) => {
    sun(g, '#fff0c4', 250, 460, 96);
    peak(g, 250, 740, 560, 220, '#c9a39a', '#ab8484', '#fff3e6');
    peak(g, 700, 740, 640, 260, '#c9a39a', '#ab8484', '#fff3e6');
    const clay = '#d9764a';
    const dark = '#b35534';
    for (const [x, y, w] of [[-10, 690, 150], [130, 640, 120], [240, 700, 170], [700, 660, 130], [820, 700, 190]]) {
      box(g, clay, x, y, w, 220);
      box(g, dark, x + w * 0.76, y, w * 0.24, 220);
      for (let k = x; k < x + w - 8; k += 28) box(g, clay, k, y - 13, 16, 15);
      for (const d of [0.24, 0.52]) arch(g, '#5c2a22', x + w * d, y + 74, 22, 44);
    }
    // The minaret.
    box(g, '#e08a58', 480, 330, 150, 560);
    box(g, dark, 592, 330, 38, 560);
    box(g, '#2f8f8a', 474, 352, 162, 26);
    for (let k = 478; k < 624; k += 30) box(g, '#e08a58', k, 306, 19, 28);
    for (const y of [470, 610]) {
      arch(g, '#b35534', 536, y + 34, 74, 92);
      arch(g, '#5c2a22', 518, y + 30, 24, 60);
      arch(g, '#5c2a22', 554, y + 30, 24, 60);
    }
    for (let r = 0; r < 2; r++) for (let k = 0; k < 5; k++) shape(g, '#b35534', [[496 + k * 24, 408 + r * 26], [506 + k * 24, 395 + r * 26], [516 + k * 24, 408 + r * 26], [506 + k * 24, 421 + r * 26]]);
    box(g, '#e08a58', 520, 236, 70, 80);
    arch(g, '#5c2a22', 555, 306, 24, 50);
    dome(g, '#e08a58', 555, 238, 32, 1.1);
    line(g, '#f3c13a', 5, [[555, 150], [555, 206]]);
    for (const [y, r] of [[194, 9], [176, 7], [160, 5]]) disc(g, '#f3c13a', 555, y, r);
    ground(g, '#eebf86', [[0, 880], [500, 870], [1000, 880]]);
    // Market stalls and their lamps.
    const stall = (x: number, y: number, w: number, a: string, b: string) => {
      box(g, '#5c2a22', x + 6, y, 7, 110);
      box(g, '#5c2a22', x + w - 13, y, 7, 110);
      const n = 6;
      for (let i = 0; i < n; i++) shape(g, i % 2 ? a : b, [[x + 18 + (i * (w - 36)) / n, y - 40], [x + 18 + ((i + 1) * (w - 36)) / n, y - 40], [x + ((i + 1) * w) / n, y + 10], [x + (i * w) / n, y + 10]]);
      box(g, '#8c4a2a', x, y + 60, w, 46);
      for (let i = 0; i < 6; i++) dome(g, ['#f3a01f', '#c4342f', '#e8c83a', '#7a8f3a', '#d96a2a', '#8c3a5c'][i], x + 20 + (i * (w - 40)) / 5, y + 62, 17, 1.1);
    };
    stall(40, 860, 210, '#2f8f8a', '#fff1dc');
    stall(300, 880, 190, '#c4342f', '#fff1dc');
    stall(720, 866, 230, '#e8a13c', '#fff1dc');
    palm(g, '#2f5a45', 965, 1002, 420, -0.12);
    for (const [x, y] of [[270, 830], [600, 846], [690, 820]]) {
      line(g, '#5c2a22', 3, [[x, y - 60], [x, y - 20]]);
      disc(g, '#ffd36a', x, y, 15, 1.3);
    }
  },
};

/** Zebras and elephants below Kilimanjaro. */
const elephant = (g: Ctx, tone: string, x: number, y: number, s: number) => {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  path(g, tone, (p) => {
    p.moveTo(-130, 0);
    p.bezierCurveTo(-150, -150, -70, -170, 10, -160);
    p.bezierCurveTo(50, -190, 130, -176, 132, -110);
    p.quadraticCurveTo(134, -40, 128, 0);
    p.lineTo(112, 0);
    p.quadraticCurveTo(108, -50, 92, -74);
    p.lineTo(56, -70);
    p.lineTo(54, 0);
    p.lineTo(12, 0);
    p.lineTo(8, -44);
    p.lineTo(-74, -44);
    p.lineTo(-80, 0);
  });
  path(g, 'rgba(0,0,0,.18)', (p) => p.ellipse(44, -112, 34, 46, 0.2, 0, Math.PI * 2));
  path(g, '#fff3da', (p) => {
    p.moveTo(94, -84);
    p.quadraticCurveTo(116, -40, 152, -56);
    p.quadraticCurveTo(122, -62, 110, -92);
  });
  g.restore();
};
const acacia = (g: Ctx, tone: string, x: number, y: number, h: number) => {
  line(g, tone, h * 0.05, [[x, y], [x + h * 0.03, y - h * 0.5], [x - h * 0.2, y - h * 0.86]]);
  line(g, tone, h * 0.04, [[x + h * 0.02, y - h * 0.45], [x + h * 0.24, y - h * 0.84]]);
  path(g, tone, (p) => p.ellipse(x - h * 0.16, y - h * 0.88, h * 0.4, h * 0.1, 0, 0, Math.PI * 2));
  path(g, tone, (p) => p.ellipse(x + h * 0.22, y - h * 0.98, h * 0.36, h * 0.09, 0, 0, Math.PI * 2));
};

const kenya: PlaceScene = {
  sky: ['#f08a3c', '#f9b95c', '#fde6a8'],
  trail: '#fffaf0',
  band: '#2f5a35',
  ink: '#ffe6a8',
  paint: (g) => {
    sun(g, '#fff3cf', 730, 430, 110);
    ground(g, '#d99a4c', [[0, 700], [300, 660], [640, 700], [1000, 650]]);
    ground(g, '#c9a03f', [[0, 760], [300, 740], [700, 770], [1000, 730]]);
    acacia(g, '#4a5f2f', 860, 790, 260);
    acacia(g, '#5c6f3a', 420, 740, 120);
    elephant(g, '#7d7480', 560, 800, 0.7);
    elephant(g, '#8f8490', 700, 806, 0.4);
    ground(g, '#dcb54a', [[0, 840], [300, 790], [640, 830], [1000, 800]]);
    // A zebra up close.
    g.save();
    g.beginPath();
    g.moveTo(90, 1002);
    g.lineTo(90, 900);
    g.bezierCurveTo(90, 760, 200, 770, 280, 780);
    g.bezierCurveTo(320, 740, 330, 640, 390, 600);
    g.lineTo(396, 560);
    g.lineTo(420, 596);
    g.quadraticCurveTo(452, 604, 470, 650);
    g.lineTo(496, 706);
    g.quadraticCurveTo(490, 736, 464, 730);
    g.lineTo(420, 706);
    g.quadraticCurveTo(400, 800, 380, 860);
    g.lineTo(376, 1002);
    g.closePath();
    g.fillStyle = '#fffaf0';
    g.fill();
    g.clip();
    const ink = '#2a2228';
    for (let k = 0; k < 6; k++) line(g, ink, 15, [[120 + k * 32, 740], [104 + k * 34, 850], [124 + k * 32, 1010]]);
    for (let k = 0; k < 3; k++) line(g, ink, 14, [[300, 890 + k * 40], [400, 870 + k * 40]]);
    for (let k = 0; k < 6; k++) line(g, ink, 12, [[290 + k * 14, 800 - k * 40], [420 + k * 10, 830 - k * 40]]);
    for (let k = 0; k < 3; k++) line(g, ink, 7, [[400 + k * 20, 600 + k * 14], [440 + k * 12, 700]]);
    disc(g, ink, 482, 722, 25);
    g.restore();
    disc(g, '#2a2228', 432, 640, 7);
    line(g, '#2a2228', 17, [[384, 600], [330, 680], [296, 768]]);
    ground(g, '#8f8f35', [[0, 950], [240, 930], [600, 960], [1000, 900]]);
    for (let i = 0; i < 60; i++) {
      const x = i * 17;
      line(g, i % 2 ? '#6f7a2f' : '#a8a03f', 5, [[x, 1002], [x + ((i * 7) % 13) - 6, 930 + ((i * 29) % 40)]]);
    }
    // Birds riding along.
    for (const [x, y] of [[170, 772], [215, 768]]) {
      path(g, '#fff', (p) => p.ellipse(x, y - 12, 15, 9, -0.3, 0, Math.PI * 2));
      line(g, '#f08a3c', 4, [[x + 12, y - 22], [x + 22, y - 20]]);
    }
  },
};

const tanzania: PlaceScene = {
  sky: ['#4a3a7a', '#d96a7a', '#fbb878'],
  trail: '#ffeed6',
  band: '#3a2446',
  ink: '#fcc68a',
  paint: (g) => {
    sun(g, '#ffe9bd', 230, 560, 90);
    // Kilimanjaro, flat-topped.
    path(g, '#6f5a94', (p) => {
      p.moveTo(40, 780);
      p.quadraticCurveTo(360, 640, 450, 430);
      p.quadraticCurveTo(600, 390, 740, 430);
      p.quadraticCurveTo(820, 640, 1100, 780);
    });
    path(g, '#fff3ea', (p) => {
      p.moveTo(420, 500);
      p.quadraticCurveTo(440, 460, 450, 430);
      p.quadraticCurveTo(600, 390, 740, 430);
      p.quadraticCurveTo(752, 470, 776, 510);
      for (const [x, y] of [[730, 480], [700, 560], [660, 490], [610, 580], [560, 490], [510, 556], [470, 480]]) p.lineTo(x, y);
    });
    cloud(g, '#f7b8a4', 340, 640, 1.5);
    cloud(g, '#f7b8a4', 860, 620, 1.3);
    ground(g, '#8a5a70', [[0, 780], [400, 760], [1000, 780]]);
    ground(g, '#b8704a', [[0, 830], [300, 810], [700, 840], [1000, 810]]);
    acacia(g, '#2a1b33', 820, 930, 420);
    elephant(g, '#3a2840', 420, 930, 1);
    elephant(g, '#3a2840', 220, 934, 0.55);
    ground(g, '#2a1b33', [[0, 930], [300, 920], [700, 934], [1000, 916]]);
    for (let i = 0; i < 50; i++) line(g, '#2a1b33', 4, [[i * 20, 940], [i * 20 + ((i * 5) % 9) - 4, 900 + ((i * 17) % 18)]]);
  },
};

/** Cape Town: the table and its cloth. */
const southAfrica: PlaceScene = {
  sky: ['#1f7fb5', '#8fd0dc', '#fdeec8'],
  trail: '#fff',
  band: '#1c6b4a',
  ink: '#ffdf7a',
  paint: (g) => {
    sun(g, '#fff6d0', 210, 370, 78);
    shape(g, '#7d8f96', [[0, 720], [60, 600], [110, 520], [170, 600], [240, 720]]);
    path(g, '#8795a0', (p) => {
      p.moveTo(180, 730);
      p.lineTo(290, 590);
      p.lineTo(330, 450);
      p.lineTo(820, 440);
      p.lineTo(870, 580);
      p.lineTo(1000, 700);
      p.lineTo(1000, 730);
    });
    for (let x = 350; x < 820; x += 52) shape(g, '#6b7a87', [[x, 458], [x + 26, 456], [x + 18, 590], [x - 14, 640]]);
    path(g, '#fff', (p) => {
      p.moveTo(300, 470);
      for (let i = 0; i < 9; i++) p.arc(340 + i * 60, 440 - (i % 2) * 9, 38, Math.PI, 0);
      p.quadraticCurveTo(880, 500, 830, 474);
      p.quadraticCurveTo(700, 484, 560, 470);
      p.quadraticCurveTo(420, 490, 300, 470);
    });
    ground(g, '#5f8f5c', [[0, 720], [240, 690], [560, 720], [1000, 690]]);
    // Bright houses.
    const tones = ['#ff8a5c', '#ffd23f', '#4fb0a5', '#f27a9a', '#6fa8dc', '#b8d957', '#e8604c', '#fff1cf'];
    tones.forEach((tone, i) => {
      const x = i * 126 - 4;
      box(g, tone, x, 720, 124, 150);
      box(g, '#fff', x, 712, 124, 13);
      box(g, '#fff', x + 48, 776, 32, 94);
      box(g, '#35505f', x + 53, 782, 22, 88);
      for (const d of [12, 90]) {
        box(g, '#fff', x + d, 756, 26, 44);
        box(g, '#35505f', x + d + 4, 760, 18, 36);
      }
    });
    ground(g, '#f3dcae', [[0, 868], [500, 864], [1000, 868]]);
    box(g, '#2f9fb5', 0, 940, 1000, 62);
    ground(g, '#2f9fb5', [[0, 950], [300, 930], [700, 956], [1000, 930]]);
    glints(g, '#fff', 480, 966, 2, 520);
    // Penguins.
    for (const [x, y, s] of [[170, 950, 1.1], [260, 962, 0.9], [760, 950, 1]]) {
      path(g, '#1d2430', (p) => p.ellipse(x, y - 40 * s, 24 * s, 40 * s, 0, 0, Math.PI * 2));
      path(g, '#fff', (p) => p.ellipse(x + 5 * s, y - 34 * s, 15 * s, 31 * s, 0, 0, Math.PI * 2));
      disc(g, '#1d2430', x + 2 * s, y - 84 * s, 17 * s);
      disc(g, '#fff', x + 7 * s, y - 81 * s, 9 * s);
      shape(g, '#1d2430', [[x + 14 * s, y - 88 * s], [x + 34 * s, y - 81 * s], [x + 14 * s, y - 76 * s]]);
      line(g, '#f08a5c', 6 * s, [[x - 7 * s, y], [x + 4 * s, y]]);
    }
  },
};

/** Sidi Bou Said, blue on white over the gulf. */
const tunisia: PlaceScene = {
  sky: ['#2f8fc4', '#9fd6e0', '#fdf0cf'],
  trail: '#fff',
  band: '#1f5fa3',
  ink: '#fff6e0',
  paint: (g) => {
    sun(g, '#fff6d0', 270, 370, 84);
    ground(g, '#8fb0bd', [[0, 600], [200, 540], [420, 610], [1000, 610]]);
    box(g, '#1f86b0', 0, 606, 1000, 396);
    glints(g, '#cfeef0', 270, 630, 7, 240);
    sail(g, '#c4512d', '#fff', 160, 740, 0.8);
    const white = '#fffdf8';
    const shade = '#d9e4ea';
    const blue = '#2369b0';
    shape(g, '#d9bf8f', [[360, 1002], [450, 820], [620, 680], [1000, 560], [1000, 1002]]);
    box(g, white, 640, 520, 370, 300);
    box(g, shade, 930, 520, 80, 300);
    dome(g, white, 760, 522, 66);
    box(g, white, 860, 380, 74, 160);
    box(g, shade, 910, 380, 24, 160);
    arch(g, blue, 892, 450, 24, 46);
    shape(g, '#3f9a6b', [[854, 384], [897, 320], [940, 384]]);
    for (const x of [690, 800]) {
      box(g, blue, x, 590, 60, 80);
      for (let k = 0; k < 4; k++) line(g, '#8fbce0', 3, [[x + 10 + k * 13, 594], [x + 10 + k * 13, 666]]);
      box(g, blue, x - 8, 668, 76, 9);
    }
    box(g, white, 480, 720, 540, 290);
    box(g, shade, 480, 720, 540, 12);
    // The studded door.
    arch(g, '#e8c27a', 620, 1002, 170, 240);
    arch(g, blue, 620, 1002, 136, 218);
    line(g, '#174a80', 5, [[620, 790], [620, 1002]]);
    for (let r = 0; r < 5; r++) for (const d of [-44, -22, 22, 44]) disc(g, '#174a80', 620 + d, 850 + r * 32, 5);
    box(g, blue, 790, 790, 120, 110);
    for (let k = 0; k < 6; k++) line(g, '#8fbce0', 4, [[802 + k * 19, 796], [802 + k * 19, 896]]);
    box(g, blue, 778, 898, 144, 12);
    for (const [x, y, r] of [[960, 720, 60], [910, 700, 44], [990, 780, 52], [950, 810, 36], [870, 726, 28]]) disc(g, r > 45 ? '#d0407f' : '#ec6aa0', x, y, r);
    for (const [x, y] of [[520, 990], [730, 994]]) {
      shape(g, '#c4623a', [[x - 26, y - 50], [x + 26, y - 50], [x + 18, y + 12], [x - 18, y + 12]]);
      for (const d of [-16, 0, 16]) disc(g, '#3f8a5c', x + d, y - 66, 20);
    }
  },
};

/** Moraine-blue lake, a red canoe and a moose. */
const canada: PlaceScene = {
  sky: ['#f0744a', '#f9b27a', '#fde6c0'],
  trail: '#fff',
  band: '#b3262a',
  ink: '#fff3e0',
  paint: (g) => {
    sun(g, '#fff6da', 500, 430, 92);
    peak(g, 200, 720, 560, 420, '#8a97b0', '#68768f', '#fff');
    peak(g, 820, 720, 620, 470, '#8a97b0', '#68768f', '#fff');
    peak(g, 520, 720, 420, 210, '#a3aec0', '#808ca3', '#fff');
    for (let i = 0; i < 26; i++) pine(g, i % 2 ? '#24513f' : '#2f6149', i * 40, 740 + ((i * 13) % 14), 90 + ((i * 37) % 60));
    box(g, '#25a0b0', 0, 730, 1000, 272);
    glints(g, '#a8e6e6', 500, 760, 6, 330);
    // The canoe.
    path(g, '#c4262a', (p) => {
      p.moveTo(520, 846);
      p.quadraticCurveTo(540, 876, 660, 876);
      p.quadraticCurveTo(780, 876, 800, 846);
      p.quadraticCurveTo(806, 908, 760, 912);
      p.lineTo(560, 912);
      p.quadraticCurveTo(516, 908, 520, 846);
    });
    disc(g, '#f0c79c', 650, 816, 16);
    path(g, '#ffd23f', (p) => p.roundRect(630, 832, 40, 46, 10));
    line(g, '#5b3a22', 7, [[600, 910], [690, 800]]);
    // The moose in the reeds.
    const fur = '#4a2f28';
    path(g, fur, (p) => {
      p.moveTo(90, 870);
      p.quadraticCurveTo(100, 780, 190, 776);
      p.quadraticCurveTo(230, 756, 262, 780);
      p.quadraticCurveTo(290, 730, 330, 734);
      p.quadraticCurveTo(386, 760, 396, 800);
      p.quadraticCurveTo(384, 824, 360, 812);
      p.lineTo(330, 796);
      p.quadraticCurveTo(300, 860, 268, 880);
      p.lineTo(110, 884);
    });
    for (const x of [116, 144, 236, 260]) line(g, fur, 15, [[x, 870], [x, 980]]);
    for (const d of [-1, 1]) path(g, '#d9b98a', (p) => {
      const x = 318;
      p.moveTo(x, 738);
      p.quadraticCurveTo(x + d * 40, 730, x + d * 56, 690);
      for (const [a, b] of [[74, 640], [84, 676], [104, 636], [108, 682], [130, 660], [118, 720]]) p.lineTo(x + d * a, b);
      p.quadraticCurveTo(x + d * 70, 760, x, 748);
    });
    ground(g, '#1d4434', [[0, 940], [200, 950], [420, 1002], [1000, 1002]]);
    shape(g, '#1d4434', [[1000, 900], [860, 940], [760, 1002], [1000, 1002]]);
    for (const [x, y, h] of [[950, 980, 400], [870, 1000, 280], [30, 970, 260]]) pine(g, '#173a2c', x, y, h);
    for (let i = 0; i < 9; i++) line(g, '#5f8a4a', 6, [[60 + i * 40, 1002], [66 + i * 40, 940 + ((i * 23) % 30)]]);
  },
};

/** Chichen Itza, agave and paper flags. */
const mexico: PlaceScene = {
  sky: ['#1f9a9a', '#f7b45c', '#fde0a0'],
  trail: '#fffaf0',
  band: '#c42a6b',
  ink: '#fff0b8',
  paint: (g) => {
    sun(g, '#fff0b0', 500, 400, 120);
    ground(g, '#4f9a6b', [[0, 760], [260, 700], [720, 710], [1000, 750]]);
    const stone = '#d9c08f';
    const dark = '#b0925f';
    for (let i = 0; i < 8; i++) {
      const w = 660 - i * 66;
      box(g, stone, 500 - w / 2, 820 - i * 42, w, 44);
      box(g, dark, 500 + w / 2 - w * 0.2, 820 - i * 42, w * 0.2, 44);
      box(g, '#ecd9ac', 500 - w / 2, 820 - i * 42, w, 7);
    }
    box(g, stone, 420, 440, 160, 90);
    box(g, '#ecd9ac', 412, 428, 176, 15);
    for (const x of [444, 486, 528]) box(g, '#5c4632', x, 466, 26, 62);
    shape(g, '#ecd9ac', [[462, 526], [538, 526], [566, 864], [434, 864]]);
    for (let y = 540; y < 860; y += 16) line(g, dark, 4, [[462 - (y - 526) * 0.083, y], [538 + (y - 526) * 0.083, y]]);
    ground(g, '#5f8f3f', [[0, 860], [300, 850], [700, 860], [1000, 850]]);
    ground(g, '#c98a45', [[0, 930], [300, 910], [700, 940], [1000, 910]]);
    const agave = (x: number, y: number, s: number) => {
      for (let k = -4; k <= 4; k++) {
        const a = -Math.PI / 2 + k * 0.33;
        const [ex, ey] = [x + Math.cos(a) * 130 * s, y + Math.sin(a) * 130 * s];
        const n = 14 * s;
        shape(g, k % 2 ? '#3f8a7a' : '#2f7466', [[x - Math.sin(a) * n, y + Math.cos(a) * n], [ex, ey], [x + Math.sin(a) * n, y - Math.cos(a) * n]]);
      }
    };
    agave(130, 990, 1.2);
    agave(320, 1000, 0.8);
    agave(870, 990, 1.25);
    agave(690, 1000, 0.75);
    // Papel picado.
    const tones = ['#e8408a', '#f7c83a', '#3fb0c4', '#f2703a', '#7a4fb0', '#6fbf5a'];
    const at = (t: number) => [t * 1000, 236 + Math.sin(Math.PI * t) * 60] as const;
    line(g, '#5c4632', 4, Array.from({ length: 25 }, (_, i) => at(i / 24)));
    for (let i = 0; i < 9; i++) {
      const [x, y] = at((i + 0.5) / 9);
      const c = tones[i % 6];
      box(g, c, x - 43, y, 86, 66);
      for (let k = 0; k < 4; k++) shape(g, c, [[x - 43 + k * 21.5, y + 65], [x - 21.5 + k * 21.5, y + 65], [x - 32 + k * 21.5, y + 82]]);
      disc(g, '#fff6d6', x, y + 34, 12);
      for (const d of [-26, 26]) disc(g, '#fff6d6', x + d, y + 34, 6);
    }
  },
};

/** Havana: a big old car by the sea wall. */
const cuba: PlaceScene = {
  sky: ['#f0605a', '#f9a266', '#fde0a0'],
  trail: '#fffaf0',
  band: '#0f6f86',
  ink: '#ffe6a8',
  paint: (g) => {
    sun(g, '#fff3c4', 210, 470, 100);
    const tones = ['#4fb8b0', '#f7c85c', '#f28a9a', '#7ab8dc', '#f7e0b0'];
    tones.forEach((tone, i) => {
      const x = 250 + i * 156;
      const y = 470 - ((i * 53) % 90);
      box(g, tone, x, y, 152, 420);
      box(g, '#fff6e0', x - 4, y - 10, 160, 17);
      for (let r = 0; r < 3; r++) {
        box(g, '#fff6e0', x, y + 122 + r * 118, 152, 11);
        for (const d of [42, 110]) {
          arch(g, '#fff6e0', x + d, y + 112 + r * 118, 46, 88);
          arch(g, r === 2 ? '#7a3f3a' : '#2f6f7d', x + d, y + 112 + r * 118, 34, 78);
        }
        if (r < 2) for (let k = 0; k < 13; k++) line(g, '#5c3a3a', 3, [[x + 8 + k * 11.5, y + 98 + r * 118], [x + 8 + k * 11.5, y + 122 + r * 118]]);
      }
    });
    dome(g, '#fff1d0', 160, 690, 74, 1.2);
    box(g, '#fff1d0', 86, 688, 148, 130);
    for (let x = 100; x < 230; x += 27) arch(g, '#c9846a', x + 6, 800, 15, 80);
    line(g, '#fff1d0', 7, [[160, 560], [160, 604]]);
    ground(g, '#d9a87a', [[0, 816], [500, 812], [1000, 816]]);
    box(g, '#5c5668', 0, 850, 1000, 152);
    for (let x = 20; x < 1000; x += 150) box(g, '#f7e0b0', x, 962, 80, 9);
    // The car.
    path(g, '#e8408a', (p) => {
      p.moveTo(250, 900);
      p.quadraticCurveTo(240, 836, 300, 826);
      p.lineTo(410, 816);
      p.quadraticCurveTo(450, 756, 500, 752);
      p.lineTo(600, 752);
      p.quadraticCurveTo(650, 758, 680, 814);
      p.lineTo(780, 816);
      p.quadraticCurveTo(812, 800, 828, 806);
      p.quadraticCurveTo(816, 850, 820, 900);
    });
    path(g, '#cfeef0', (p) => {
      p.moveTo(434, 814);
      p.quadraticCurveTo(466, 772, 504, 770);
      p.lineTo(544, 770);
      p.lineTo(544, 814);
    });
    path(g, '#cfeef0', (p) => {
      p.moveTo(558, 770);
      p.lineTo(600, 770);
      p.quadraticCurveTo(634, 776, 654, 814);
      p.lineTo(558, 814);
    });
    path(g, '#fff6e0', (p) => {
      p.moveTo(250, 866);
      p.quadraticCurveTo(540, 836, 822, 850);
      p.lineTo(818, 864);
      p.quadraticCurveTo(540, 850, 248, 880);
    });
    box(g, '#d5dce3', 232, 892, 600, 13);
    disc(g, '#fff3b0', 272, 852, 17);
    for (const x of [350, 720]) {
      disc(g, '#22202b', x, 904, 45);
      disc(g, '#fff6e0', x, 904, 31);
      disc(g, '#b8c4cc', x, 904, 17);
    }
    palm(g, '#1f5a52', 80, 1002, 480, 0.1);
    palm(g, '#1f5a52', 940, 1002, 400, -0.12);
  },
};

/** Machu Picchu's terraces; the llama is on the region's poster already. */
const peru: PlaceScene = {
  sky: ['#3a7fa8', '#b0d8d0', '#fdeac0'],
  trail: '#fffaf0',
  band: '#a32a3a',
  ink: '#ffe3a8',
  paint: (g) => {
    sun(g, '#fff3cf', 230, 400, 80);
    peak(g, 150, 760, 560, 330, '#7fa59a', '#648a84');
    peak(g, 880, 760, 620, 400, '#7fa59a', '#648a84');
    // Huayna Picchu.
    path(g, '#4f8a5c', (p) => {
      p.moveTo(330, 800);
      p.bezierCurveTo(440, 680, 480, 360, 560, 290);
      p.bezierCurveTo(640, 320, 660, 640, 800, 800);
    });
    path(g, '#3a6f4c', (p) => {
      p.moveTo(560, 290);
      p.bezierCurveTo(640, 320, 660, 640, 800, 800);
      p.lineTo(600, 800);
      p.bezierCurveTo(620, 640, 560, 500, 560, 290);
    });
    path(g, '#4f8a5c', (p) => {
      p.moveTo(250, 800);
      p.bezierCurveTo(330, 700, 360, 560, 410, 540);
      p.bezierCurveTo(460, 580, 480, 700, 540, 800);
    });
    cloud(g, '#fff', 320, 640, 1.3);
    cloud(g, '#fff', 760, 580, 1.4);
    ground(g, '#6fa85a', [[0, 820], [240, 760], [600, 750], [1000, 800]]);
    // Walls and gables.
    const stone = '#c4b8a0';
    const dark = '#978b76';
    for (let i = 0; i < 9; i++) {
      const [x, y] = [220 + i * 74, 780 + ((i * 41) % 36)];
      box(g, stone, x, y, 60, 46);
      shape(g, stone, [[x, y + 2], [x + 30, y - 32], [x + 60, y + 2]]);
      box(g, dark, x + 44, y, 16, 46);
      shape(g, '#5c5446', [[x + 14, y + 44], [x + 17, y + 14], [x + 31, y + 14], [x + 34, y + 44]]);
    }
    for (let r = 0; r < 5; r++) {
      const y = 840 + r * 34;
      const bow = 24 + r * 8;
      path(g, r % 2 ? '#7fba62' : '#8fc76f', (p) => {
        p.moveTo(-10, y);
        p.quadraticCurveTo(500, y + bow, 1010, y);
        p.lineTo(1010, 1010);
        p.lineTo(-10, 1010);
      });
      g.strokeStyle = stone;
      g.lineWidth = 11;
      g.beginPath();
      g.moveTo(-10, y + 24);
      g.quadraticCurveTo(500, y + bow + 24, 1010, y + 24);
      g.stroke();
    }
    // A condor.
    path(g, '#22242c', (p) => {
      p.moveTo(790, 330);
      p.quadraticCurveTo(720, 280, 640, 300);
      p.quadraticCurveTo(700, 306, 740, 344);
      p.lineTo(776, 356);
      p.lineTo(790, 384);
      p.lineTo(806, 356);
      p.quadraticCurveTo(870, 320, 940, 330);
      p.quadraticCurveTo(870, 286, 790, 330);
    });
    disc(g, '#fff', 792, 336, 10);
  },
};

/** Rio at sunset: Sugarloaf, the statue and the cable car. */
const brazil: PlaceScene = {
  sky: ['#1f6f8a', '#f2a65a', '#fdd98a'],
  trail: '#fffaf0',
  band: '#1f7a4a',
  ink: '#ffe066',
  paint: (g) => {
    sun(g, '#fff0b8', 560, 560, 100);
    ground(g, '#7d9a8a', [[0, 690], [160, 600], [360, 690], [640, 640], [1000, 690]]);
    // Corcovado.
    path(g, '#2f6f55', (p) => {
      p.moveTo(-20, 790);
      p.bezierCurveTo(120, 640, 160, 420, 230, 400);
      p.bezierCurveTo(300, 420, 340, 640, 520, 790);
    });
    path(g, '#235a45', (p) => {
      p.moveTo(230, 400);
      p.bezierCurveTo(300, 420, 340, 640, 520, 790);
      p.lineTo(300, 790);
      p.bezierCurveTo(300, 640, 250, 520, 230, 400);
    });
    const white = '#fffaf0';
    box(g, white, 214, 372, 32, 32);
    shape(g, white, [[216, 374], [220, 290], [240, 290], [244, 374]]);
    shape(g, white, [[150, 292], [152, 282], [222, 276], [238, 276], [308, 282], [310, 292], [242, 306], [218, 306]]);
    disc(g, white, 230, 264, 11, 1.2);
    // Sugarloaf.
    path(g, '#6b5a5c', (p) => {
      p.moveTo(620, 790);
      p.bezierCurveTo(660, 620, 690, 420, 790, 410);
      p.bezierCurveTo(900, 420, 920, 640, 990, 790);
    });
    path(g, '#4f4248', (p) => {
      p.moveTo(790, 410);
      p.bezierCurveTo(900, 420, 920, 640, 990, 790);
      p.lineTo(850, 790);
      p.bezierCurveTo(850, 620, 800, 520, 790, 410);
    });
    path(g, '#3a7a5a', (p) => {
      p.moveTo(480, 790);
      p.quadraticCurveTo(560, 640, 660, 660);
      p.quadraticCurveTo(740, 700, 780, 790);
    });
    line(g, '#2a2a33', 3, [[600, 656], [790, 414]]);
    path(g, '#ffd23f', (p) => p.roundRect(672, 560, 46, 30, 9));
    box(g, '#2a4a55', 680, 566, 30, 12);
    box(g, '#1f8fa3', 0, 780, 1000, 222);
    glints(g, '#fdd98a', 560, 800, 5, 260);
    sail(g, '#c4342f', '#fff', 380, 850, 0.8);
    // Copacabana's waves in the pavement.
    ground(g, '#fbe3b0', [[0, 890], [400, 900], [1000, 870]]);
    path(g, '#fffaf0', (p) => p.rect(0, 930, 1000, 72));
    for (let r = 0; r < 3; r++) {
      path(g, '#2a2a33', (p) => {
        const y = 944 + r * 24;
        p.moveTo(0, y);
        for (let x = 0; x < 1000; x += 100) p.bezierCurveTo(x + 25, y - 15, x + 75, y + 15, x + 100, y);
        p.lineTo(1000, y + 11);
        for (let x = 1000; x > 0; x -= 100) p.bezierCurveTo(x - 25, y + 26, x - 75, y - 4, x - 100, y + 11);
      });
    }
    palm(g, '#174a3a', 60, 960, 330, 0.12);
    palm(g, '#174a3a', 930, 960, 400, -0.14);
    for (const [x, c] of [[330, '#e8408a'], [540, '#ffd23f'], [740, '#e8604c']] as const) {
      line(g, white, 5, [[x, 926], [x, 850]]);
      dome(g, c, x, 872, 52, 0.7);
      path(g, white, (p) => p.ellipse(x, 872, 17, 36, 0, Math.PI, 0));
    }
  },
};

/** Tango in a street of painted tin houses. */
const argentina: PlaceScene = {
  sky: ['#2f4a86', '#8a7ab0', '#f7b58f'],
  trail: '#fff',
  band: '#2f5f9a',
  ink: '#fff0cf',
  paint: (g) => {
    sun(g, '#ffe9bd', 500, 440, 90);
    const front = (x: number, y: number, w: number, tone: string, trim: string, door: string) => {
      box(g, tone, x, y, w, 900 - y);
      for (let k = x + 9; k < x + w; k += 17) line(g, 'rgba(0,0,0,.09)', 4, [[k, y + 4], [k, 896]]);
      box(g, trim, x - 5, y - 12, w + 10, 17);
      const mid = y + (900 - y) * 0.5;
      box(g, trim, x, mid, w, 11);
      for (const d of [0.27, 0.73]) {
        for (const top of [y + 40, mid + 40]) {
          box(g, door, x + w * d - 30, top, 60, 82);
          box(g, '#35405c', x + w * d - 14, top + 7, 28, 68);
        }
      }
      line(g, trim, 6, [[x + 10, mid - 24], [x + w - 10, mid - 24]]);
      for (let k = x + 14; k < x + w - 8; k += 15) line(g, trim, 3, [[k, mid - 24], [k, mid]]);
    };
    front(-20, 480, 200, '#f2b91f', '#2f6fb0', '#c4342f');
    front(180, 560, 170, '#2f8fc4', '#ffd84a', '#f2703a');
    front(650, 540, 170, '#d8402f', '#ffd84a', '#2f8f6b');
    front(820, 450, 200, '#3f9f6b', '#f7f0d0', '#f2b91f');
    ground(g, '#8f86a0', [[0, 896], [500, 850], [1000, 896]]);
    shape(g, '#a89fb5', [[350, 850], [650, 850], [900, 1002], [100, 1002]]);
    for (let r = 0; r < 5; r++) line(g, '#8f86a0', 4, [[340 - r * 48, 868 + r * 30], [660 + r * 48, 868 + r * 30]]);
    // String lights.
    for (const [y, sag] of [[470, 60], [540, 50]]) {
      const at = (t: number) => [180 + t * 640, y + Math.sin(Math.PI * t) * sag] as const;
      line(g, '#2a2440', 3, Array.from({ length: 21 }, (_, i) => at(i / 20)));
      for (let i = 1; i < 12; i++) {
        const [x, yy] = at(i / 12);
        disc(g, '#ffe28a', x, yy + 9, 9);
      }
    }
    // The dancers.
    const suit = '#1f1b2e';
    const skin = '#f0c09a';
    path(g, suit, (p) => {
      p.moveTo(440, 690);
      p.quadraticCurveTo(490, 670, 516, 700);
      p.lineTo(510, 810);
      p.lineTo(530, 950);
      p.lineTo(498, 950);
      p.lineTo(478, 830);
      p.lineTo(430, 950);
      p.lineTo(396, 944);
      p.lineTo(440, 800);
    });
    disc(g, skin, 490, 652, 25, 1.15);
    path(g, suit, (p) => p.ellipse(486, 634, 32, 15, -0.12, 0, Math.PI * 2));
    path(g, suit, (p) => p.ellipse(488, 620, 20, 15, -0.12, 0, Math.PI * 2));
    path(g, '#d8262f', (p) => {
      p.moveTo(540, 706);
      p.quadraticCurveTo(576, 690, 590, 720);
      p.quadraticCurveTo(570, 770, 596, 800);
      p.quadraticCurveTo(640, 860, 690, 900);
      p.quadraticCurveTo(620, 900, 570, 870);
      p.lineTo(536, 890);
      p.quadraticCurveTo(530, 800, 540, 706);
    });
    line(g, skin, 13, [[560, 880], [556, 946]]);
    line(g, skin, 13, [[600, 868], [640, 930], [676, 934]]);
    line(g, '#d8262f', 9, [[548, 950], [566, 950]]);
    disc(g, skin, 552, 664, 22, 1.15);
    disc(g, '#3a1f22', 562, 652, 23);
    disc(g, '#3a1f22', 584, 660, 12);
    disc(g, '#d8262f', 566, 634, 9);
    line(g, suit, 15, [[504, 712], [566, 756]]);
    line(g, skin, 12, [[550, 712], [470, 716]]);
    line(g, suit, 14, [[456, 706], [388, 740], [352, 690]]);
    disc(g, skin, 350, 682, 10);
  },
};

/** The towers of Paine, and a guanaco in the grass. */
const chile: PlaceScene = {
  sky: ['#4a3f86', '#e5776f', '#fcc58a'],
  trail: '#fff3e0',
  band: '#1f3f6b',
  ink: '#ffd9a8',
  paint: (g) => {
    sun(g, '#fff0c4', 220, 520, 80);
    peak(g, 150, 760, 520, 260, '#8a6f96', '#6f587f', '#fff');
    peak(g, 900, 760, 520, 300, '#8a6f96', '#6f587f', '#fff');
    // Three granite towers.
    const tower = (points: [number, number][], shade: [number, number][]) => {
      shape(g, '#d99a86', points);
      shape(g, '#a86f70', shade);
    };
    tower([[360, 760], [390, 420], [420, 370], [454, 400], [480, 760]], [[424, 372], [454, 400], [480, 760], [430, 760]]);
    tower([[470, 760], [510, 300], [548, 230], [590, 290], [620, 760]], [[552, 236], [590, 290], [620, 760], [556, 760]]);
    tower([[610, 760], [640, 390], [676, 330], [712, 380], [760, 760]], [[680, 336], [712, 380], [760, 760], [690, 760]]);
    path(g, '#fff', (p) => {
      p.moveTo(260, 770);
      for (const [x, y] of [[360, 660], [420, 700], [500, 640], [570, 700], [640, 650], [720, 700], [840, 770]]) p.lineTo(x, y);
    });
    box(g, '#2f8fa3', 0, 756, 1000, 246);
    glints(g, '#fcc58a', 300, 776, 4, 260);
    for (const [x, y, w] of [[620, 800, 120], [820, 824, 90], [470, 830, 70]]) {
      shape(g, '#eaf6fb', [[x - w / 2, y], [x - w * 0.3, y - w * 0.36], [x, y - w * 0.22], [x + w * 0.2, y - w * 0.48], [x + w / 2, y]]);
      shape(g, '#a9d8e6', [[x + w * 0.2, y - w * 0.48], [x + w / 2, y], [x + w * 0.1, y]]);
    }
    ground(g, '#c98f45', [[0, 880], [300, 850], [640, 900], [1000, 860]]);
    ground(g, '#a8702f', [[0, 950], [300, 930], [640, 960], [1000, 930]]);
    for (let i = 0; i < 40; i++) line(g, i % 2 ? '#e0ac5c' : '#8a5a26', 5, [[i * 26, 1002], [i * 26 + 8 - ((i * 7) % 15), 930 + ((i * 23) % 40)]]);
    const fur = '#b5653a';
    path(g, fur, (p) => {
      p.moveTo(640, 900);
      p.quadraticCurveTo(640, 836, 700, 836);
      p.quadraticCurveTo(760, 838, 790, 826);
      p.quadraticCurveTo(806, 760, 800, 700);
      p.lineTo(806, 676);
      p.lineTo(818, 696);
      p.quadraticCurveTo(856, 704, 856, 720);
      p.quadraticCurveTo(846, 734, 824, 730);
      p.quadraticCurveTo(836, 830, 812, 880);
      p.quadraticCurveTo(760, 910, 650, 904);
    });
    path(g, '#fff1dc', (p) => p.ellipse(724, 896, 64, 13, 0, 0, Math.PI * 2));
    for (const x of [656, 680, 780, 802]) line(g, fur, 11, [[x, 890], [x, 984]]);
    disc(g, '#2a1f22', 826, 710, 4);
  },
};

/** Sydney: the opera house, the bridge and the ferries. */
const australia: PlaceScene = {
  sky: ['#1f86c4', '#8fd6e6', '#fdf1d0'],
  trail: '#fff',
  band: '#143f6b',
  ink: '#ffd66b',
  paint: (g) => {
    sun(g, '#fff6cf', 230, 360, 84);
    cloud(g, '#fff', 480, 320, 1.1);
    ground(g, '#6f9f8a', [[0, 700], [300, 670], [700, 690], [1000, 660]]);
    // The bridge.
    const steel = '#4a5f70';
    for (const x of [90, 560]) {
      box(g, '#d9c49a', x - 30, 520, 60, 220);
      box(g, '#c0a87c', x + 8, 520, 22, 220);
      box(g, '#d9c49a', x - 36, 510, 72, 15);
    }
    g.strokeStyle = steel;
    g.lineWidth = 11;
    g.beginPath();
    g.moveTo(90, 640);
    g.quadraticCurveTo(325, 330, 560, 640);
    g.stroke();
    g.beginPath();
    g.moveTo(90, 580);
    g.quadraticCurveTo(325, 280, 560, 580);
    g.stroke();
    for (let i = 1; i < 16; i++) {
      const t = i / 16;
      const x = 90 + 470 * t;
      const arc = (a: number, b: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * a;
      line(g, steel, 4, [[x, arc(580, 280)], [x, arc(640, 330)]]);
      line(g, steel, 3, [[x, arc(640, 330)], [x, 648]]);
    }
    box(g, steel, 0, 642, 700, 19);
    box(g, '#1f7fa8', 0, 730, 1000, 272);
    // The sails.
    box(g, '#c9a07a', 430, 772, 560, 56);
    box(g, '#a8805c', 410, 812, 590, 34);
    const shell = (x: number, y: number, w: number, h: number) => {
      path(g, '#fffdf6', (p) => {
        p.moveTo(x, y);
        p.quadraticCurveTo(x + w * 0.02, y - h * 0.82, x + w, y - h);
        p.quadraticCurveTo(x + w * 0.72, y - h * 0.4, x + w * 0.8, y);
      });
      path(g, '#cddbe0', (p) => {
        p.moveTo(x + w, y - h);
        p.quadraticCurveTo(x + w * 0.72, y - h * 0.4, x + w * 0.8, y);
        p.lineTo(x + w * 0.5, y);
        p.quadraticCurveTo(x + w * 0.48, y - h * 0.5, x + w, y - h);
      });
    };
    shell(850, 774, 120, 130);
    shell(740, 774, 170, 220);
    shell(600, 774, 210, 310);
    shell(500, 774, 160, 200);
    shell(440, 774, 100, 100);
    glints(g, '#cfeef4', 240, 760, 4, 260);
    glints(g, '#cfeef4', 700, 872, 2, 420);
    // A green and yellow ferry.
    path(g, '#1f6b4a', (p) => {
      p.moveTo(90, 890);
      p.lineTo(420, 890);
      p.quadraticCurveTo(410, 940, 380, 944);
      p.lineTo(130, 944);
      p.quadraticCurveTo(100, 940, 90, 890);
    });
    box(g, '#ffe9a8', 130, 846, 250, 46);
    windows(g, '#1f4a5c', 142, 858, 8, 1, 30, 1, 20, 20);
    box(g, '#ffe9a8', 190, 816, 130, 32);
    windows(g, '#1f4a5c', 200, 824, 4, 1, 30, 1, 20, 15);
    box(g, '#1f6b4a', 240, 776, 26, 42);
    sail(g, '#c4342f', '#fff', 860, 940, 1);
    glints(g, '#cfeef4', 500, 968, 1, 700);
  },
};

/** Milford Sound, ferns and a kiwi. */
const newZealand: PlaceScene = {
  sky: ['#2a6f86', '#94ccc0', '#fbeec4'],
  trail: '#fff',
  band: '#1c4a40',
  ink: '#e8f2c0',
  paint: (g) => {
    sun(g, '#fff6d4', 330, 420, 80);
    peak(g, 200, 760, 560, 330, '#7fa8a0', '#648c88');
    peak(g, 620, 780, 620, 580, '#5f8a80', '#436c68', '#fff');
    peak(g, 950, 780, 520, 400, '#5f8a80', '#436c68', '#fff');
    cloud(g, '#f3f7e8', 440, 600, 1.4);
    cloud(g, '#f3f7e8', 860, 640, 1.2);
    box(g, '#2a7a86', 0, 760, 1000, 242);
    glints(g, '#fbeec4', 330, 784, 5, 250);
    shape(g, '#3f7a5c', [[0, 760], [0, 620], [110, 700], [220, 762]]);
    line(g, '#eaf6fb', 8, [[60, 680], [64, 764]]);
    ground(g, '#2f6b45', [[0, 900], [300, 870], [640, 920], [1000, 860]]);
    ground(g, '#22563a', [[0, 960], [300, 930], [640, 970], [1000, 930]]);
    // Tree ferns.
    const fern = (x: number, y: number, h: number) => {
      line(g, '#3a2f28', h * 0.05, [[x, y], [x + h * 0.03, y - h]]);
      for (let k = 0; k < 9; k++) {
        const a = Math.PI + (k * Math.PI) / 8;
        const [ex, ey] = [x + Math.cos(a) * h * 0.52, y - h + Math.sin(a) * h * 0.24 + h * 0.12];
        path(g, k % 2 ? '#2a6f45' : '#3f8a58', (p) => {
          p.moveTo(x + h * 0.03, y - h);
          p.quadraticCurveTo((x + ex) / 2, ey - h * 0.24, ex, ey);
          p.quadraticCurveTo((x + ex) / 2, ey - h * 0.1, x + h * 0.03, y - h + h * 0.03);
        });
      }
    };
    fern(120, 980, 380);
    fern(890, 980, 330);
    fern(240, 990, 210);
    // The kiwi.
    path(g, '#7a5236', (p) => {
      p.moveTo(470, 900);
      p.bezierCurveTo(470, 800, 610, 790, 640, 850);
      p.quadraticCurveTo(662, 818, 692, 824);
      p.quadraticCurveTo(722, 836, 712, 866);
      p.quadraticCurveTo(690, 890, 662, 884);
      p.quadraticCurveTo(630, 950, 550, 950);
      p.quadraticCurveTo(476, 950, 470, 900);
    });
    for (let k = 0; k < 6; k++) line(g, '#966a48', 5, [[500 + k * 22, 850 + ((k * 13) % 20)], [496 + k * 22, 890 + ((k * 13) % 20)]]);
    line(g, '#e8d5b0', 8, [[708, 856], [768, 930]]);
    disc(g, '#1f1a18', 692, 846, 5);
    for (const x of [540, 580]) line(g, '#e8d5b0', 9, [[x, 944], [x + 4, 984], [x + 24, 986]]);
    // A silver fern in the corner.
    line(g, '#eaf2d8', 6, [[1000, 330], [900, 270], [820, 180]]);
    for (let k = 0; k < 8; k++) {
      const [x, y] = [990 - k * 22, 322 - k * 17 - (k > 4 ? (k - 4) * 4 : 0)];
      const l = 66 - k * 6;
      line(g, '#eaf2d8', 9, [[x, y], [x - l * 0.95, y + l * 0.1]]);
      line(g, '#eaf2d8', 9, [[x, y], [x + l * 0.1, y - l]]);
    }
  },
};

/** Cartagena: balconies full of flowers, and a woman with fruit. */
const colombia: PlaceScene = {
  sky: ['#1f8fb0', '#8fd9d0', '#fdeeb0'],
  trail: '#fff',
  band: '#b3392a',
  ink: '#ffe28a',
  paint: (g) => {
    sun(g, '#fff6c4', 500, 360, 84);
    // The cathedral's tower.
    box(g, '#f2a65a', 440, 520, 120, 340);
    box(g, '#d9853c', 530, 520, 30, 340);
    arch(g, '#7a3a2a', 494, 610, 36, 66);
    box(g, '#fff1d0', 430, 510, 140, 14);
    dome(g, '#e8604c', 500, 512, 62, 1.25);
    for (const r of [36, 12]) {
      g.strokeStyle = '#fff1d0';
      g.lineWidth = 5;
      g.beginPath();
      g.ellipse(500, 512, r, 77, 0, Math.PI, 0);
      g.stroke();
    }
    line(g, '#fff1d0', 7, [[500, 390], [500, 436]]);
    const front = (x: number, y: number, w: number, tone: string, side: number) => {
      box(g, tone, x, y, w, 960 - y);
      shape(g, '#b0482f', [[x - 12, y + 6], [x + 10, y - 30], [x + w - 10, y - 30], [x + w + 12, y + 6]]);
      const by = y + 190;
      for (const d of [0.28, 0.72]) {
        box(g, '#fff6e0', x + w * d - 33, y + 50, 66, 142);
        box(g, '#2f6f7d', x + w * d - 25, y + 58, 50, 134);
        line(g, '#fff6e0', 4, [[x + w * d, y + 58], [x + w * d, y + 190]]);
      }
      box(g, '#6b3a26', x - 8, by, w + 16, 15);
      for (let k = x; k < x + w + 4; k += 15) box(g, '#6b3a26', k, by - 52, 5, 54);
      box(g, '#6b3a26', x - 8, by - 56, w + 16, 9);
      for (let k = 0; k < 10; k++) disc(g, ['#e8408a', '#f7609a', '#c42c74', '#4f9a5c'][k % 4], x + (k * w) / 9, by - 34 + ((k * 23) % 40), 21);
      arch(g, '#fff6e0', x + w * (side ? 0.35 : 0.65), 960, 88, 200);
      arch(g, side ? '#2f8f6b' : '#2f6fb0', x + w * (side ? 0.35 : 0.65), 960, 70, 186);
    };
    front(-20, 430, 220, '#ffd23f', 0);
    front(200, 510, 180, '#f2765c', 1);
    front(620, 500, 180, '#4fb0c4', 0);
    front(800, 420, 230, '#f7a0b4', 1);
    ground(g, '#d9b88a', [[0, 950], [500, 850], [1000, 950]]);
    shape(g, '#c9a270', [[430, 860], [570, 860], [760, 1002], [240, 1002]]);
    // The fruit cart.
    for (const x of [404, 606]) box(g, '#7a3a2a', x, 770, 10, 140);
    for (let i = 0; i < 6; i++) shape(g, i % 2 ? '#fff6e0' : '#d8372a', [[410 + i * 33, 730], [443 + i * 33, 730], [430 + (i + 1) * 42 - 42 + 2, 784], [388 + i * 42 + 2, 784]]);
    box(g, '#2f8f6b', 390, 870, 240, 60);
    box(g, '#ffd23f', 390, 870, 240, 10);
    [[412, '#f2703a'], [452, '#e8c83a'], [492, '#6fb04a'], [532, '#d8372a'], [572, '#f7a23a'], [608, '#e8c83a']].forEach(([x, c]) => {
      disc(g, c as string, x as number, 858, 21);
      disc(g, c as string, (x as number) + 18, 836, 15);
    });
    for (const x of [434, 586]) {
      disc(g, '#5c3426', x, 944, 32);
      disc(g, '#e8c79a', x, 944, 21);
      disc(g, '#5c3426', x, 944, 6);
    }
  },
};

export const WORLD_SCENES: Readonly<Record<string, PlaceScene>> = {
  MAR: morocco,
  KEN: kenya,
  TZA: tanzania,
  ZAF: southAfrica,
  TUN: tunisia,
  CAN: canada,
  MEX: mexico,
  CUB: cuba,
  PER: peru,
  BRA: brazil,
  ARG: argentina,
  CHL: chile,
  COL: colombia,
  AUS: australia,
  NZL: newZealand,
};
