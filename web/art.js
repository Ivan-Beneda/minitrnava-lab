// An illustrated town, drawn as SVG from small original building components.
export const sites = [
  [159, 188],
  [181, 396],
  [474, 601],
  [775, 186],
  [818, 403],
  [538, 396],
  [462, 222],
  [159, 600],
];
const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const rect = (x, y, w, h, fill, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const oval = (x, y, rx, ry, f) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
const path = (d, c, s = 'none', w = 1) =>
  `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (d, s, w = 2) => path(d, 'none', s, w);
const group = (x, y, body, scale = 1, attr = '') =>
  `<g transform="translate(${x} ${y}) scale(${scale})" ${attr}>${body}</g>`;
const use = (id, x, y, s = 1) =>
  `<use href="#${id}" transform="translate(${x} ${y}) scale(${s})"/>`;
const navy = '#253d45',
  cream = '#fff2ca',
  red = '#cb4e3e',
  dark = '#78413e';
function tree(k) {
  const [a, b, c] = [
    ['#428558', '#66ad57', '#a5d568'],
    ['#397d68', '#52a874', '#8dcc65'],
    ['#718e3e', '#99b744', '#cfda61'],
  ][k];
  return (
    oval(7, 2, 23, 7, '#5684484f') +
    rect(-4, -30, 8, 30, '#8e5c37', 3) +
    (k === 1
      ? path('M0 -79Q8 -79 20 -38Q27 -13 0 -12Q-24 -14 -18 -37Q-8 -79 0 -79', a) +
        oval(-4, -48, 12, 24, b) +
        oval(-7, -57, 5, 12, c)
      : dot(5, -33, 22, a) +
        dot(-8, -33, 19, b) +
        dot(7, -48, 17, b) +
        dot(-5, -52, 14, b) +
        dot(-11, -51, 9, c) +
        dot(-20, -40, 4, c)) +
    line('M0 -3V-32M0 -14l11 -10M0 -19l-9 -10', '#77553e', 3)
  );
}
function windowPane(x, y) {
  return group(
    x,
    y,
    rect(-10, -16, 20, 31, '#fff2d6', 3) +
      rect(-7, -13, 14, 24, '#36566c', 3) +
      rect(-5, -10, 5, 9, '#73afb3', 1) +
      line('M-7 -2h14M0 -13v24', '#fff5dc', 2) +
      rect(-13, 12, 26, 4, '#af6746', 1)
  );
}
function awning(x, y, w, colour) {
  return group(
    x,
    y,
    rect(1, 3, w, 15, '#49362c46', 4) +
      many(10, (i) =>
        group(
          (i * w) / 10,
          0,
          path(
            'M0 0h' + w / 10 + 'v11q-' + w / 20 + ' 9 -' + w / 10 + ' 0Z',
            i % 2 ? cream : colour
          )
        )
      )
  );
}
function roof(w, base, shade, rise = 39) {
  const z = w / 2;
  return (
    path(`M${-z - 9} 0l32 -${rise}h${w - 43}l27 ${rise}Z`, base) +
    path(`M${z - 20} -${rise}l32 0 29 ${rise - 13} -34 13Z`, shade) +
    many(3, (i) =>
      line(`M${-z + 15 - i * 7} -${rise - 10 - i * 9}h${w - 33 + i * 14}`, shade, 1.9)
    ) +
    rect(-z - 10, -3, w + 19, 7, shade, 2) +
    rect(-z + 20, -rise - 2, w - 36, 4, base, 2)
  );
}
function sign(x, y, glyph, c) {
  const decoration = {
    garden:
      line('M0 11V-3', '#236451', 3) +
      path('M0 6Q-17 5 -14 -7Q-1 -8 0 6M0 1Q0 -13 15 -13Q16 0 0 1', '#369969'),
    paper:
      rect(-11, -12, 22, 25, '#fff2ca', 2) +
      rect(-8, -9, 16, 5, navy) +
      rect(-8, -2, 7, 7, '#6582c5') +
      line('M2 -1h5M2 3h5M-8 9H8', navy, 2),
    hammer: path('M-4 -9H4V14H-4Z', '#ffd28b') + path('M-13 -13H9L15 -6H4V-2H-13Z', cream),
    cap:
      path('M-17 -4L0 -12L17 -4L0 4Z M-9 2V9Q0 14 9 9V2L0 7Z', cream) + line('M14 -3V9', cream, 2),
    bun: oval(0, 0, 16, 10, '#ffc554') + line('M-9 -4l3 5M-2 -6l3 5M5 -6l3 5', cream, 3),
    coin:
      dot(0, 0, 14, '#ffd267') + dot(0, 0, 10, '#f4af38') + line('M-6 -5H6M0 -5V7', '#fff8d2', 4),
    film:
      rect(-13, -10, 26, 20, cream, 2) +
      path('M-4 -6L7 0L-4 6Z', red) +
      many(4, (i) => rect(-11 + i * 6, -8, 3, 2, navy)),
  }[glyph];
  return group(
    x,
    y,
    dot(1, 3, 23, '#322b3040') + dot(0, 0, 22, cream) + dot(0, 0, 18, c) + decoration
  );
}
function cottage(k) {
  const tone = [
    '#ffdda0',
    '#9cbadc',
    '#ffce84',
    '#e2c4ee',
    '#ffdc99',
    '#e9ede6',
    '#fff0b0',
    '#ff9c8b',
  ][k];
  const base = [
    '#419d7a',
    '#466999',
    '#e66c43',
    '#8a659f',
    '#e8943d',
    '#398591',
    '#e57540',
    '#b74859',
  ][k];
  const shade = [
    '#236c65',
    '#364975',
    '#a74739',
    '#5f4474',
    '#ad512f',
    '#265565',
    '#b24535',
    '#742c4c',
  ][k];
  const w = [126, 150, 152, 176, 146, 153, 153, 143][k],
    z = w / 2;
  let u =
    oval(5, -8, z + 47, 27, '#4974454f') +
    path(`M${-z - 12} -3l35 -18h${w + 42}l-47 25Z`, '#f7d893');
  if (k === 0) {
    u += group(
      -30,
      0,
      rect(-67, -62, 129, 56, '#9bdbb3') +
        path('M62 -61l25 -19v55l-25 19Z', '#55b39a') +
        many(
          5,
          (i) =>
            rect(-64 + i * 25, -56, 19, 43, '#5eac9d', 3) +
            line(`M${-62 + i * 25} -33l14 -17`, '#96d9ae', 3)
        ) +
        path('M-72 -61l33 -41H47l25 41Z', '#a0e2ba', '#318663', 4) +
        path('M47 -102h20l24 23l-19 18Z', '#5db499', '#318663', 3) +
        many(4, (i) => line(`M${-49 + i * 26} -60l${25 - i * 12} -41`, '#419577', 4)) +
        rect(-71, -63, 144, 6, '#246f5b', 2) +
        rect(-25, -46, 48, 41, '#245d54', 3) +
        rect(-21, -43, 18, 37, '#438778') +
        sign(-2, -66, 'garden', '#bef0ae')
    );
    for (let j = 0; j < 3; j++) {
      const x = 42 + j * 18,
        y = -9 - j * 14;
      u += group(
        x,
        y,
        path('M0 0l18 -18h33l-20 18Z', '#935332', '#f4bd6f', 3) +
          many(
            3,
            (i) =>
              dot(10 + i * 9, -9, 6, '#4e8d42') +
              dot(10 + i * 9, -14, 4, j % 2 ? '#f37154' : '#f8cb3c')
          )
      );
    }
    return (
      u +
      group(
        -91,
        -2,
        rect(-8, -14, 16, 13, '#c46143', 2) + dot(0, -20, 11, '#468346') + dot(0, -27, 6, '#ffb024')
      )
    );
  }
  u += path(`M${z} -70l34 -13v60l-34 17Z`, shade) + rect(-z, -72, w, 66, tone, 2);
  u += rect(-z, -14, w, 9, shade, 2) + rect(-z - 3, -75, w + 7, 10, '#c38d6180', 3);
  for (let j = 0; j < 2; j++)
    u += group(
      z + 9 + 14 * j,
      -43 - 5 * j,
      rect(-4, -13, 8, 24, navy, 2) + rect(-4, -11, 6, 9, '#7c9eac', 2)
    );
  for (const x of [-z + 24, z - 23]) u += windowPane(x, -36);
  u +=
    rect(-21, -53, 42, 49, '#fff1c8', 6) +
    rect(-17, -48, 34, 44, navy, 5) +
    rect(-13, -44, 11, 30, '#50878d', 2) +
    rect(2, -44, 11, 30, '#406378', 2) +
    dot(8, -21, 2, '#fbba4c');
  u += rect(-26, -6, 52, 5, '#c48155', 2) + rect(-30, -2, 60, 5, '#fff4d1', 2);
  if (k === 6) {
    u += group(0, -75, roof(w, base, shade, 30));
    u += rect(-24, -151, 48, 91, '#ffe89d', 2) + path('M24 -151l10 -6v88l-10 9Z', '#da8952');
    u += rect(-30, -147, 60, 7, '#af593a', 1) + rect(-30, -103, 60, 6, cream, 1);
    u += many(3, (i) => rect(-17 + i * 13, -95, 8, 19, '#713c37', 4));
    u +=
      dot(0, -122, 16, dark) + dot(0, -122, 13, cream) + line('M-6 -126L0 -122L5 -132', navy, 2.4);
    u +=
      path('M-32 -148Q-20 -158 -17 -163H17Q21 -155 32 -148Z', '#3f8578') +
      path('M-18 -163Q-19 -176 -6 -180L0 -197L6 -180Q19 -176 18 -163Z', '#24756c') +
      dot(0, -184, 4, '#fbc44b') +
      line('M0 -188V-206', navy, 2.6) +
      path('M0 -207L28 -202L0 -195Z', '#d74846');
    return u;
  }
  if (k === 5 || k === 3) {
    u += group(0, -75, roof(w, base, shade, 30));
    u += many(4, (i) =>
      group(
        [-z + 7, -28, 28, z - 7][i],
        -7,
        rect(-4, -60, 10, 57, cream) +
          rect(-7, -60, 16, 6, '#fffbe8') +
          rect(-8, -5, 18, 6, '#fffbe8')
      )
    );
    u +=
      path(`M${-z - 7} -66L0 -112L${z + 7} -66Z`, cream, shade, 4) +
      rect(-z - 8, -67, w + 16, 7, shade, 1) +
      sign(0, -85, k === 5 ? 'coin' : 'cap', base);
    return u;
  }
  if (k === 7) {
    u +=
      rect(-z - 5, -91, w + 10, 24, shade, 6) +
      rect(-z - 10, -82, w + 20, 36, '#bd3c50', 5) +
      rect(-z - 5, -78, w + 10, 27, '#ffda84', 4);
    u += many(
      15,
      (i) => dot(-z + 5 + i * 9.5, -81, 2.3, '#fffbe6') + dot(-z + 5 + i * 9.5, -49, 2.3, '#fffbe6')
    );
    u +=
      '<text x="0" y="-56" font-family="system-ui,sans-serif" fill="#973349" text-anchor="middle" font-weight="950" font-size="21" letter-spacing="5">KINO</text>' +
      sign(0, -103, 'film', shade);
    return u;
  }
  u += rect(27, -124, 17, 40, shade, 1) + rect(24, -128, 23, 8, base, 2);
  u += group(0, -70, roof(w, base, shade));
  if (k === 2) {
    u += group(
      73,
      -4,
      dot(0, -10, 15, '#ac593a') + dot(0, -10, 10, '#f2b559') + dot(0, -10, 5, navy)
    );
    u += sign(0, -77, 'hammer', base);
  } else {
    u += awning(-z + 4, -62, w - 8, k === 1 ? '#3d7499' : '#d85138');
    u += sign(0, -86, k === 1 ? 'paper' : 'bun', shade);
  }
  return u;
}

function person(x, y, c, skin = '#ffa975') {
  return group(
    x,
    y,
    oval(4, 2, 9, 4, '#40583044') +
      rect(-5, -9, 4, 10, navy) +
      rect(2, -9, 4, 10, navy) +
      rect(-7, -22, 14, 16, c, 5) +
      dot(0, -25, 7, skin) +
      path('M-8 -25q0 -13 14 -6l2 7l-4 -1l-4 -4q-3 5 -8 4', '#563945')
  );
}
function stream() {
  return (
    line('M1010 270Q932 322 968 433T840 585Q727 584 705 715', '#6ba762', 110) +
    line('M1010 270Q932 322 968 433T840 585Q727 584 705 715', '#efde9e', 98) +
    line('M1010 270Q932 322 968 433T840 585Q727 584 705 715', '#56bbb3', 88) +
    line('M1010 270Q932 322 968 433T840 585Q727 584 705 715', '#71d2c4', 67) +
    many(7, (i) =>
      line('M' + (942 + 9 * Math.sin(i)) + ' ' + (310 + i * 29) + 'q10 6 22 0', '#b3eee0', 3)
    ) +
    many(4, (i) => line('M' + (667 + i * 18) + ' ' + (710 - i * 25) + 'q10 6 22 0', '#b3eee0', 3))
  );
}
function blossom(x, y) {
  return group(
    x,
    y,
    dot(-10, -4, 4, '#7cb34c') +
      dot(5, -11, 5, '#fffae1') +
      dot(0, -1, 3, '#f8bc34') +
      dot(13, 0, 4, '#fff6dc')
  );
}
function bench(x, y) {
  return group(
    x,
    y,
    rect(-17, -6, 5, 11, navy) +
      rect(12, -6, 5, 11, navy) +
      rect(-22, -19, 44, 9, '#b0693d', 2) +
      rect(-23, -8, 46, 6, '#cb8148', 2)
  );
}
function fountain(x, y) {
  return group(
    x,
    y,
    oval(3, 10, 50, 24, '#80826544') +
      oval(0, 4, 47, 23, '#9b967d') +
      oval(0, -1, 48, 23, '#fff9de') +
      oval(0, -3, 40, 18, '#47a2ae') +
      oval(0, 0, 34, 13, '#6cd7c3') +
      rect(-5, -31, 10, 36, '#ffe9b6') +
      oval(0, -28, 20, 7, '#c7ac82') +
      oval(0, -32, 23, 7, cream) +
      oval(0, -33, 17, 5, '#51b5b2') +
      line('M-31 -5Q-39 -38 -3 -33Q-24 -64 0 -49Q21 -69 6 -33Q39 -40 32 -4', '#fbffec', 4)
  );
}
function bus() {
  return group(
    0,
    0,
    oval(5, 1, 44, 7, '#64724d44') +
      rect(-40, -31, 80, 31, '#be4d3a', 6) +
      rect(-39, -34, 78, 24, cream, 6) +
      many(6, (i) => rect(-35 + i * 12, -30, 10, 16, '#3e6775', 3)) +
      rect(-37, -36, 74, 5, '#f59146', 3) +
      dot(-22, -1, 7, navy) +
      dot(26, -1, 7, navy) +
      dot(-22, -1, 3, cream) +
      dot(26, -1, 3, cream),
    0.88
  );
}
function project(id) {
  if (id === 0)
    return use('tree1', 776, 519, 0.9) + use('tree0', 815, 516, 0.9) + use('tree0', 842, 524, 0.85);
  if (id === 1) return fountain(812, 518);
  if (id === 2)
    return group(
      815,
      518,
      bench(-27, 0) +
        rect(0, -45, 49, 46, '#98493d') +
        rect(4, -41, 41, 29, '#67393c') +
        many(6, (i) =>
          rect(6 + i * 6, -37, 4, 23 - (i % 3) * 3, [cream, '#f0754e', '#80ddcb'][i % 3])
        )
    );
  return blossom(829, 505);
}
export function landscape(funded) {
  const tracks = [
    'M-45 217Q254 327 489 272T1030 230',
    'M-40 485Q144 436 410 461T1037 514',
    'M245 -10Q334 127 306 247T335 513Q370 653 286 745',
    'M648 -30Q639 153 676 272T659 499Q614 632 563 735',
    'M-50 668Q247 689 454 676T999 663',
  ];
  const trees = [
    [20, 83, 1.3],
    [67, 66, 0.75],
    [215, 53, 0.8],
    [262, 125, 1.03],
    [8, 174, 1],
    [84, 232, 0.62],
    [260, 230, 1.25],
    [64, 361, 0.72],
    [23, 385, 1.3],
    [304, 411, 0.65],
    [343, 406, 0.85],
    [409, 383, 1.1],
    [430, 434, 0.75],
    [622, 343, 0.64],
    [694, 369, 0.84],
    [709, 394, 1.2],
    [892, 146, 1.2],
    [932, 149, 0.84],
    [988, 186, 1.1],
    [703, 80, 0.72],
    [842, 49, 0.7],
    [576, 176, 1.3],
    [543, 195, 0.8],
    [607, 92, 0.88],
    [370, 163, 0.9],
    [386, 186, 0.6],
    [264, 581, 0.88],
    [304, 603, 1.08],
    [416, 525, 0.6],
    [609, 569, 0.89],
    [572, 612, 0.7],
    [666, 575, 0.6],
    [24, 589, 1],
    [61, 647, 0.73],
    [915, 671, 1.65],
    [966, 613, 0.94],
    [855, 659, 1],
    [799, 698, 0.73],
    [65, 708, 1],
  ];
  const flowers = [
    [123, 68],
    [219, 208],
    [383, 196],
    [542, 221],
    [722, 93],
    [932, 180],
    [30, 330],
    [256, 432],
    [392, 408],
    [886, 403],
    [738, 435],
    [999, 552],
    [361, 560],
    [397, 614],
    [121, 645],
    [562, 651],
    [947, 667],
    [750, 521],
    [595, 49],
  ];
  let seed = 381;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return (
    '<svg class="town" viewBox="0 0 1000 710" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>' +
    many(3, (i) => '<g id="tree' + i + '">' + tree(i) + '</g>') +
    '</defs>' +
    rect(0, 0, 1000, 710, '#c8db88') +
    many(62, () =>
      oval(
        rand() * 1000,
        rand() * 710,
        19 + rand() * 99,
        14 + rand() * 46,
        ['#bbd97c', '#bedb87', '#d3e294', '#b1d87d'][Math.floor(rand() * 4)]
      )
    ) +
    many(420, () =>
      line(
        'M' + Math.floor(rand() * 1000) + ' ' + Math.floor(rand() * 710) + 'l3 2 5 -4',
        '#a3c462',
        1.8
      )
    ) +
    stream() +
    tracks
      .map((d) => line(d, '#d7c386', 44) + line(d, '#f6dda6', 40) + line(d, '#ffedbf', 32))
      .join('') +
    many(6, (i) =>
      group(625 + i * 9, 674 - i * 0.4, rect(0, -25, 9, 49, i % 2 ? '#b87944' : '#d99a5c', 2))
    ) +
    line('M618 650l70 -3M619 694l70 -3', '#875238', 5) +
    trees.map(([x, y, s], i) => use('tree' + (i % 3), x, y, s)).join('') +
    flowers.map(([x, y]) => blossom(x, y)).join('') +
    bench(391, 218) +
    bench(571, 226) +
    bench(37, 429) +
    bench(91, 421) +
    bench(922, 638) +
    bench(449, 526) +
    fountain(322, 292) +
    project(funded) +
    sites.map(([x, y], i) => group(x, y, cottage(i), 1, 'class="building b' + i + '"')).join('') +
    person(276, 328, red) +
    person(389, 281, '#548abc', '#ac7355') +
    person(363, 318, '#de7258') +
    person(666, 204, '#bd628c') +
    person(751, 252, '#75ae68') +
    person(67, 451, '#366ea6') +
    person(590, 483, '#548abc', '#ac7355') +
    person(335, 552, '#eb7643') +
    person(615, 608, '#ecbc2b') +
    person(853, 471, '#ba5578') +
    '<g class="townBus">' +
    bus() +
    '</g>' +
    '</svg>'
  );
}
export function fruit() {
  return (
    '<svg class="mark" viewBox="0 0 54 46" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    line('M21 25Q17 5 38 4M36 29Q39 11 29 7', navy, 3) +
    path('M28 11Q12 17 7 3Q19 -1 28 11', '#6ba94f', navy, 2.4) +
    dot(17, 29, 13, navy) +
    dot(36, 29, 13, navy) +
    dot(17, 28, 10.5, '#5e51bc') +
    dot(36, 28, 10.5, '#8468df') +
    dot(14, 24, 3, cream) +
    dot(33, 24, 3, cream) +
    '</svg>'
  );
}
export function avatar(id) {
  const colors = ['#ffc455', '#f68b60', '#83bc6f', '#aa92eb', '#be8f6c', '#ffb3cf'];
  const c = colors[id];
  return (
    '<svg viewBox="0 0 48 48" aria-hidden="true">' +
    (id % 2
      ? path('M8 22L5 2L22 12H27L43 2L41 25Z', c, navy, 2)
      : dot(15, 13, 8, c) + dot(33, 13, 8, c)) +
    path('M4 28Q4 10 24 10Q44 10 44 28Q44 43 24 43Q4 43 4 28', c, navy, 2) +
    dot(16, 25, 2.8, navy) +
    dot(32, 25, 2.8, navy) +
    (id === 0
      ? path('M19 30L29 30L24 35Z', '#ed7345', navy, 1.4)
      : line('M20 31q4 6 8 0', navy, 2)) +
    oval(11, 30, 3, 1.7, '#ed7759') +
    oval(37, 30, 3, 1.7, '#ed7759') +
    '</svg>'
  );
}
