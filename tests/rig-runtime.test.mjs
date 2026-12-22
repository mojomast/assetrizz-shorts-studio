import test from "node:test";
import assert from "node:assert/strict";
import { RigInstance } from "../public/core/rig.mjs";

function fixture() {
  const joints = {};
  for (const [side, x] of [["left", 30], ["right", 70]]) {
    ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"].forEach((name, i) => {
      joints[`${side}_${name}`] = [x, 60 + i * 25];
    });
  }
  return { canvas: [100, 200], joints, sockets: { head_top: [50, 0] }, parts: {
    head: { path: "head", pivot: [50, 40], bounds: [30, 0, 70, 40] },
    body: { path: "body", pivot: [50, 80], bounds: [20, 40, 80, 140] },
    right_hand: { path: "hand", pivot: joints.right_wrist, bounds: [60, 100, 80, 120] },
  }, head_deltas: { grin: { path: "patch", box: [0, 0] } } };
}

function makeIO() {
  return {
    rig: fixture(),
    loadJson(rel) { return rel.endsWith("rig.json") ? this.rig : null; },
    loadImage(rel) { return rel.endsWith("webp") ? null : { rel, width: 40, height: 40 }; },
    createCanvas() { return { patched: true, width: 40, height: 40, getContext: () => ({ drawImage() {} }) }; },
  };
}

test("concurrent rigs await shared wave and custom expression; pose offsets precede IK", async () => {
  const io = makeIO();
  let waves = 0, patches = 0;
  const nextTurn = () => new Promise(resolve => setImmediate(resolve));
  io.loadJson = async rel => {
    if (rel.endsWith("rig.json")) return io.rig;
    if (rel.endsWith("wave.json")) {
      waves++;
      await nextTurn();
      return { samples: [{ state: { head_angle: 45, head_variant: "grin" } }] };
    }
  };
  const image = io.loadImage;
  io.loadImage = async rel => {
    if (rel.endsWith("patch")) { patches++; await nextTurn(); }
    return image(rel);
  };
  await Promise.all([1, 2].map(async () => {
    const instance = new RigInstance({ base: "actor" }, {}, io);
    await instance.load();
    const drawn = [], angles = [];
    let position;
    const ctx = { save() {}, restore() {}, translate(...p) { position = p; },
      rotate(a) { angles.push(a); }, drawImage(img) { drawn.push({ img, position }); } };
    const opts = { x: 0, y: 0, scale: 1, clip: "wave" };
    instance.draw(ctx, opts);
    assert.equal(drawn[1].img.patched, true);
    assert.equal(angles[0], Math.PI / 4);
    angles.length = 0;
    instance.draw(ctx, { ...opts, clipData: { samples: [{ state: { head_angle: 10, right_wrist: [652, 885] } }] },
      poseDelta: { right_wrist: [0, -5], head_angle: 20, head_variant: "grin" } });
    assert.equal(angles[0], Math.PI / 6);
    assert.equal(drawn.at(-2).img.patched, true);
    assert.deepEqual(drawn.at(-1).position, [20, 95]);
  }));
  assert.equal(waves, 1);
  assert.equal(patches, 1);
});

test("head framing follows neck alignment and caches are local to IO", async () => {
  for (const x of [50, 65]) {
    const io = makeIO();
    io.rig.sockets.neck_socket = [x, 45];
    const json = io.loadJson.bind(io);
    io.loadJson = rel => rel.endsWith("face/rig.json") ? fixture() : json(rel);
    const instance = new RigInstance({ base: "actor", parts: { head: "face" } }, {}, io);
    await instance.load();
    assert.deepEqual(instance.headFrame(), { x: x - 50, y: -175, height: 40 });
  }
});

test("missing rig, head or body leaves an inert instance", async () => {
  for (const missing of ["rig", "head", "body"]) {
    const io = makeIO();
    if (missing === "rig") io.loadJson = () => { throw new Error("missing"); };
    else delete io.rig.parts[missing];
    const instance = new RigInstance({ base: "actor" }, {}, io);
    assert.equal(await instance.load(), null);
    assert.equal(instance.headFrame(), null);
    assert.equal(instance.draw({}, {}), null);
  }
});
