/** Stock inks and paper for the cutouts. */
export const paper = {
  orange: '#e8531e', ink: '#111111', cream: '#f2ece1', dark: '#0a0a0a', deep: '#b83b10'
};

const { orange, ink, cream, dark, deep } = paper;
const type = { font: 'DejaVu Sans', weight: 800 };
const detail = { ...type, small: true, quiet: true };
const clamp = n => Math.max(0, Math.min(1, n));

/** Draw an offset, nicked rectangle cut from a sheet of paper. */
export function jaggedRect(k, x, y, w, h, fill) {
  const edge = Math.min(w, h, 48);
  k.poly([[x, y + edge * .09], [x + w * .29, y], [x + w * .33, y + edge * .11],
    [x + w - edge * .21, y + edge * .04], [x + w, y + h * .31],
    [x + w - edge * .08, y + h * .66], [x + w - edge * .17, y + h - edge * .08],
    [x + w * .63, y + h], [x + w * .61, y + h - edge * .08],
    [x + edge * .12, y + h], [x + edge * .04, y + h * .54]], fill);
}

/** Place a tapered strip of cut paper with its pivot at the center. */
export function cutPaperBar(k, x, y, w, h, fill, rot = 0) {
  k.layer({ x, y, rot }, () => k.poly([
    [-w / 2, -h * .4], [-w * .18, -h * .5], [-w * .14, -h * .43],
    [w * .27, -h * .53], [w / 2, -h * .45], [w * .47, h * .34],
    [w * .09, h * .49], [-w * .14, h * .43], [-w * .48, h * .53]
  ], fill));
}

/** Lay down a broad field with offset paper strips at its edges. */
export function paperBackdrop(k, fill = cream, trim = ink) {
  k.bg(fill);
  cutPaperBar(k, 1148, 660, 396, 32, trim, -14);
  cutPaperBar(k, 1180, 688, 276, 9, trim, -12);
  cutPaperBar(k, 19, 500, 152, 9, trim, -69);
}

function limb(k, a, b, w, fill) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  cutPaperBar(k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(dx, dy), w,
    fill, Math.atan2(dy, dx) * 180 / Math.PI);
}

/** Pose a loose articulated arm with a hinged cut-paper thumb. */
export function bassArm(k, shoulder, elbow, wrist, { fill = ink, cuff = orange, reach = 0, flip = false } = {}) {
  limb(k, shoulder, elbow, 55, fill);
  limb(k, elbow, wrist, 42, fill);
  const rot = Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]) * 180 / Math.PI;
  k.layer({ x: wrist[0], y: wrist[1], rot, sy: flip ? -1 : 1 }, () => {
    jaggedRect(k, -19, -21, 23, 43, cuff);
    k.poly([[7, -19], [35, -27], [65, -18], [77, -5], [60, 14], [34, 22], [9, 14]], fill);
    k.layer({ x: 31, y: 16, rot: 28 - reach * 43 }, () =>
      k.poly([[0, -7], [27, -8], [52, -4], [55, 7], [29, 13], [2, 8]], fill));
  });
}

function figure(k, x, y, options, kind) {
  const { scale = 1, fill = ink, accent = orange, flip = false, look = 1,
    tension = 0, hands = true } = options;
  const kyle = kind === 'kyle', matthew = kind === 'matthew', member = !kyle && !matthew;
  const tilt = (kyle ? -6 : matthew ? 6 : kind === 0 ? -13 : 11) - tension * 6;
  const eye = fill === cream ? ink : cream;
  k.layer({ x, y, scale, sx: flip ? -1 : 1 }, () => {
    if (hands) {
      bassArm(k, [63, -169], [135, -119 - tension * 42], [193, -181 - tension * 37],
        { fill, cuff: accent, reach: tension });
      bassArm(k, [-64, -159], [-122, -101], [-143, -42 - tension * 25], { fill, cuff: accent, flip: true });
    }
    k.poly([[-105, -156], [-57, -194], [-7, -198], [58, -189], [102, -151],
      [83, -18], [64, -1], [-82, -6], [-91, -57]], fill);
    k.poly([[-35, -193], [2, -159], [41, -192], [14, -122], [-13, -126]], accent);
    cutPaperBar(k, 43, -83, 35, 6, accent, -9);
    cutPaperBar(k, -7, -203, 28, 21, fill, -82);
    k.layer({ x: 2, y: -263 - tension * 8, rot: tilt }, () => {
      const heads = {
        kyle: [[-65, -44], [-41, -62], [44, -53], [62, -32], [57, -8], [76, 8],
          [51, 18], [39, 54], [-30, 56], [-63, 24]],
        matthew: [[-52, -53], [30, -60], [53, -45], [61, -16], [76, 4], [59, 13],
          [53, 47], [10, 63], [-39, 40], [-62, -4]],
        0: [[-55, -44], [-22, -65], [39, -47], [65, -8], [42, 40], [2, 57], [-55, 32]],
        1: [[-62, -32], [-51, -62], [30, -54], [65, -30], [69, 15], [42, 55], [-35, 49]]
      };
      k.poly(heads[kind], fill);
      if (kyle) k.poly([[-61, -30], [-72, -48], [-32, -72], [-4, -59], [35, -66], [57, -48], [12, -39]], accent);
      else if (matthew) cutPaperBar(k, -2, -49, 107, 17, accent, -11);
      else cutPaperBar(k, kind === 0 ? -36 : 15, -46, 64, 18, accent, kind === 0 ? -58 : 13);
      for (const [dx, dy] of [[-27, -11], [23, -9]]) {
        const h = (member ? 9 : 13) + tension * 8;
        k.poly([[dx - 14, dy], [dx + 11, dy - 3], [dx + 15, dy + h - 3], [dx - 11, dy + h]], eye);
        cutPaperBar(k, dx + 6 * look, dy + h * .39, 6, h, fill, -9);
      }
      cutPaperBar(k, 22, 33, kyle ? 27 : 19, 5, eye, kyle && tension ? -9 : 1);
    });
  });
}

/** Pose Kyle's broad silhouette and crooked paper quiff. */
export function bassKyle(k, x, y, options = {}) {
  figure(k, x, y, options, 'kyle');
}

/** Pose Matthew's angular profile and swept paper hair. */
export function bassMatthew(k, x, y, options = {}) {
  figure(k, x, y, options, 'matthew');
}

/** Pose either silent member, distinguished by head shape and cut. */
export function bassMember(k, x, y, variant, options = {}) {
  figure(k, x, y, options, variant);
}

/** Build a cut-paper handset with a quiet four-member chat header. */
export function bassPhone(k, x, y, { scale = 1, rot = 0, time = '', draft = '' } = {}) {
  k.layer({ x, y, scale, rot }, () => {
    jaggedRect(k, -153, -208, 333, 429, dark);
    jaggedRect(k, -167, -223, 333, 429, orange);
    jaggedRect(k, -148, -201, 295, 368, ink);
    cutPaperBar(k, 0, 187, 71, 8, ink, -2);
    if (time) k.text(time, -126, -170, { ...detail, align: 'left', size: 17, fill: cream });
    k.text('THE FOUR · 4 MEMBERS', -126, -133, { ...detail, align: 'left', size: 19, fill: cream });
    cutPaperBar(k, 0, -112, 257, 4, orange, -1);
    for (let i = 0; i < 4; i++) {
      const bx = -98 + 64 * i;
      k.poly([[bx - 7, -78], [bx + 8, -80], [bx + 12, -64], [bx - 6, -61]], i ? cream : orange);
      jaggedRect(k, bx - 17, -58, 36, 14, i ? cream : orange);
    }
    jaggedRect(k, -129, 95, 256, 50, cream);
    if (draft) k.text(draft, -115, 127, { ...detail, align: 'left', size: 20, fill: ink });
    k.poly([[99, 103], [120, 121], [99, 136], [102, 124], [93, 120]], orange);
  });
}

/** Set a message in a sharply cut speech bubble. */
export function bassBubble(k, text, x, y, { scale = 1, rot = 0, fill = orange, color = ink } = {}) {
  k.layer({ x, y, scale, rot }, () => {
    jaggedRect(k, -246, -60, 492, 120, fill);
    k.poly([[-162, 38], [-94, 51], [-177, 94]], fill);
    k.text(text, 0, 16, { ...type, size: 48, fill: color, max: 438 });
  });
}

/** Bounce three ragged typing dots with stepped, staggered attacks. */
export function bassTypingDots(k, x, y, { start, beat = .84, scale = 1, fill = orange, exit = Infinity } = {}) {
  if (k.t < start || k.t >= exit) return;
  for (let i = 0; i < 3; i++) {
    const age = k.t - start - i * beat / 3;
    if (age < 0) continue;
    const inScale = .25 + .75 * clamp(age / .16);
    const phase = (Math.floor(age * 15) / 15 % beat) / beat;
    const rise = Math.max(0, 1 - Math.abs(phase - .23) * 4.3);
    const out = clamp((exit - k.t) / .14);
    k.layer({ x: x + (i - 1) * 144 * scale, y: y - 45 * rise * scale,
      scale: scale * inScale * out, rot: (i - 1) * 13 + rise * 14 }, () => {
      k.poly([[-46, -12], [-33, -40], [4, -48], [34, -35], [48, -8], [39, 28],
        [11, 44], [-21, 39], [-44, 18]], fill);
    });
  }
}

/** Draw a clock face with clockwise angles measured from twelve. */
export function bassClock(k, x, y, { scale = 1, hour = 60, minute = 0, fill = ink, face = cream } = {}) {
  k.layer({ x, y, scale }, () => {
    k.poly(Array.from({ length: 24 }, (_, i) => {
      const a = i * Math.PI / 12, r = 108 + [0, 3, -4, 4][i % 4];
      return [Math.sin(a) * r, -Math.cos(a) * r];
    }), face);
    k.arc(0, 0, 99, 294, 408, { stroke: orange, width: 7 });
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      cutPaperBar(k, 83 * Math.sin(a), -83 * Math.cos(a), i % 3 ? 8 : 15, 4, fill, i * 30 - 90);
    }
    for (const [a, r, w, c] of [[hour, 49, 12, fill], [minute, 72, 7, deep]]) {
      const rad = a * Math.PI / 180;
      cutPaperBar(k, r * Math.sin(rad) / 2, -r * Math.cos(rad) / 2, r + 10, w, c, a - 90);
    }
    jaggedRect(k, -7, -7, 14, 14, orange);
  });
}

/** Draw the SEND key or the separately hinged thumb, or both. */
export function bassThumbAboveSend(k, x, y, { press = 0, part = 'both', scale = 1 } = {}) {
  k.layer({ x, y, scale }, () => {
    if (part !== 'thumb') {
      jaggedRect(k, -338, 109, 701, 124, dark);
      jaggedRect(k, -314, 118, 646, 99, deep);
      jaggedRect(k, -128, 49 + press * 12, 270, 91, orange);
      cutPaperBar(k, 7, 56 + press * 12, 254, 7, cream, 1);
      k.text('SEND', 9, 112 + press * 12, { ...type, size: 49, fill: ink });
      k.poly([[-171, 77], [-145, 88], [-171, 92]], orange);
      k.poly([[163, 82], [207, 67], [191, 87]], orange);
    }
    if (part !== 'key') {
      k.poly([[-411, -76], [-375, -180], [-253, -164], [-138, -114], [-114, -57],
        [-209, -49], [-291, -24], [-385, -29]], ink);
      cutPaperBar(k, -295, -98, 139, 32, orange, 74);
      k.poly([[-172, -104], [-122, -143], [-15, -136], [34, -114], [91, -99], [94, -62],
        [54, -25], [-41, -13], [-149, -54]], ink);
      k.layer({ x: 31, y: -72 + press * 18, rot: press * 9 }, () => {
        k.poly([[-48, -19], [-5, -29], [43, -14], [66, 11], [78, 63], [57, 111],
          [13, 109], [-5, 88], [5, 50], [-32, 16]], ink);
        k.poly([[39, 77], [68, 69], [61, 94], [50, 104], [25, 102]], orange);
      });
    }
  });
}

/** Cut a bold thumbs-up silhouette without an emoji or a rig. */
export function bassThumbsUp(k, x, y, { scale = 1, fill = orange, edge = ink, rot = 0 } = {}) {
  k.layer({ x, y, scale, rot }, () => {
    const shape = [[-125, -21], [-74, -26], [-38, -54], [-11, -94], [-5, -142],
      [24, -158], [51, -144], [59, -106], [44, -57], [117, -54], [139, -36],
      [131, 18], [108, 87], [34, 106], [-29, 96], [-73, 72], [-121, 78]];
    k.poly(shape.map(([px, py]) => [px + 9, py + 10]), edge);
    k.poly(shape, fill);
    cutPaperBar(k, -77, 24, 104, 12, edge, 88);
    cutPaperBar(k, 87, -6, 62, 7, edge, -2);
    cutPaperBar(k, 84, 26, 55, 6, edge, -6);
    cutPaperBar(k, 74, 56, 48, 6, edge, -8);
  });
}
