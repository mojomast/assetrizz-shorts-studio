import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const ink = '#241839', mint = '#36ffbc', coral = '#ff653e', gold = '#ffc338';

// Draw a little radio host in the canonical 887 x 1774 joint space.
export async function makeRigLibrary(dir) {
  const { createCanvas } = await import('@napi-rs/canvas');
  const character = join(dir, 'assets/characters/fixture');
  const animations = join(dir, 'assets/shared/animations');
  const data = join(dir, 'data');
  for (const folder of [character, animations, data]) await mkdir(folder, { recursive: true });
  const json = (folder, name, value) => writeFile(join(folder, `${name}.json`), JSON.stringify(value));
  await json(data, 'catalog', {
    characters: [{ id: 'fixture', name: 'Dial', group: 'Robots' }], accessories: [], clothing: [],
    animations: [{ id: 'idle' }, { id: 'wave' }],
  });

  const parts = {}, joints = { mouth: [444, 421] };
  async function part(name, pivot, dx, dy, w, h, draw) {
    const x = pivot[0] - dx, y = pivot[1] - dy;
    const path = `${name}.png`;
    parts[name] = { path, pivot, bounds: [x, y, x + w, y + h] };
    const image = createCanvas(w, h);
    const ctx = image.getContext('2d');
    draw((color, x, y, width, height, radius = 0) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(x, y, width, height, radius);
      ctx.fill();
    });
    await writeFile(join(character, path), await image.encode('png'));
    if (name === 'head') await writeFile(join(character, 'thumb.webp'), await image.encode('webp'));
  }

  await part('head', [444, 530], 330, 530, 660, 550, box => {
    box(ink, 310, 50, 40, 110);
    box(coral, 280, 0, 100, 100, 50);
    box(gold, 0, 240, 660, 170, 60);
    box(ink, 42, 130, 576, 420, 120);
    box(mint, 62, 150, 536, 380, 100);
    box(ink, 100, 212, 460, 268, 85);
    for (const x of [195, 397]) box(mint, x, 255, 68, 115, 34);
    box('#fff', 258, 400, 144, 42, 21);
  });
  await part('body', [444, 780], 220, 310, 440, 620, box => {
    box(ink, 0, 0, 440, 620, 110);
    box(coral, 20, 20, 400, 580, 90);
    box(gold, 95, 180, 250, 250, 125);
    for (const y of [235, 290, 345]) box(ink, 145, y, 150, 30, 15);
  });

  for (const side of ['left', 'right']) {
    const right = side === 'right', x = right ? 652 : 234, leg = right ? 535 : 354;
    const shoulder = joints[`${side}_shoulder`] = [x, 600];
    const elbow = joints[`${side}_elbow`] = [x, 740];
    const wrist = joints[`${side}_wrist`] = [x, 895];
    const hip = joints[`${side}_hip`] = [leg, 1040];
    const knee = joints[`${side}_knee`] = [leg, 1320];
    const ankle = joints[`${side}_ankle`] = [leg, 1590];
    const limb = (name, pivot, h) => part(`${side}_${name}`, pivot, 55, 0, 110, h, box => {
      box(ink, 0, 0, 110, h);
      for (let y = 10; y < h; y += 55) box('#7558cc', 6, y, 98, 34, 10);
    });
    await limb('sleeve', shoulder, 295);
    await limb('upper_arm', shoulder, 140);
    await limb('forearm', elbow, 155);
    await limb('thigh', hip, 280);
    await limb('shin', knee, 270);
    await part(`${side}_shoulder_cap`, shoulder, 64, 64, 128, 128, box => box(gold, 0, 0, 128, 128, 64));
    await part(`${side}_hand`, wrist, 82, 45, 164, 180, box => {
      const glove = right ? '#ff18dd' : gold;
      box(glove, 14, 0, 136, 180, 65);
      box(glove, right ? 0 : 104, 30, 60, 90, 30);
    });
    await part(`${side}_foot`, ankle, right ? 75 : 125, 16, 200, 200, box => {
      box(ink, 0, 0, 200, 200, 54);
      box(coral, 10, 10, 180, 140, 44);
    });
  }
  await json(character, 'rig', {
    canvas: [887, 1774], parts, joints, sockets: { head_top: [444, 0], eyes: [444, 310] },
    arm_deformation: { left_texture: 'left_sleeve.png', right_texture: 'right_sleeve.png' },
  });

  for (const clip of ['idle', 'wave']) {
    const poses = clip === 'wave' ? [[905, 480, -12], [766, 356, 10], [905, 480, -12]] : [[652, 895, 0]];
    const samples = poses.map(([x, y, head_angle]) => ({ state: {
      left_wrist: joints.left_wrist, right_wrist: [x, y], left_ankle: joints.left_ankle,
      right_ankle: joints.right_ankle, head_angle, head_variant: 'neutral',
    } }));
    await json(animations, clip, { fps: 2, duration_ms: 1000, loop: true, samples });
  }
}
