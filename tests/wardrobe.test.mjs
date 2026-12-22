import test from 'node:test';
import assert from 'node:assert/strict';
import { createCanvas } from '@napi-rs/canvas';
import { RigInstance } from '../public/core/rig.mjs';

function block(w, h, color) {
  const canvas = createCanvas(w, h), ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  return canvas;
}

const joints = {};
for (const [side,x] of [['left',35],['right',65]]) {
  ['shoulder','elbow','wrist','hip','knee','ankle'].forEach((name,i) => {
    joints[`${side}_${name}`] = [x, 55 + 25*i];
  });
}
const rig = {
  canvas: [100,200], joints,
  sockets: { head_top:[50,20], eyes:[50,30], neck_socket:[50,45], neck_acc:[50,47], waist_socket:[50,110] },
  parts: {
    head: {path:'head',pivot:[50,45],bounds:[35,15,65,45]},
    body: {path:'body',pivot:[50,75],bounds:[30,45,70,115]},
  },
};
const visor = block(80,80,'#f50691');
visor.getContext('2d').fillStyle = 'black';
visor.getContext('2d').fillRect(10,30,60,20);
const images = {
  head:block(30,30,'white'), body:block(40,70,'white'), jeans:block(75,190,'blue'),
  cap:block(60,40,'red'), beads:block(60,60,'lime'), visor,
};
const catalog = {
  clothing: [{id:'jeans',path:'jeans',slot:'bottom',bbox:[12,5,87,195]}],
  accessories: ['cap','beads','visor'].map(id => ({id,path:id})),
};
const io = {
  createCanvas,
  loadJson: path => path.endsWith('rig.json') ? rig : null,
  loadImage: path => images[path.split('/').pop()],
};

async function render(accessories, clothing, angle = 0) {
  const actor = new RigInstance({base:'fixture', accessories, clothing}, catalog, io);
  await actor.load();
  const ctx = createCanvas(100,200).getContext('2d');
  actor.draw(ctx, {x:50,y:200,scale:1,clip:'apose',poseDelta:{head_angle:angle}});
  return (x,y) => [...ctx.getImageData(x,y,1,1).data];
}

test('product plates fit the waist, crown and neck without covering the eyes', async () => {
  const pixel = await render({head_top:'cap',neck_acc:{id:'beads'}}, {bottom:'jeans'});
  assert.deepEqual(pixel(50,23), [255,0,0,255]);
  assert.deepEqual(pixel(50,30), [255,255,255,255]);
  assert.deepEqual(pixel(50,52), [0,255,0,255]);
  assert.deepEqual(pixel(50,90), [255,255,255,255]);
  assert.deepEqual(pixel(50,155), [0,0,255,255]);
  assert.equal(pixel(50,193)[3], 0);
});

test('the fitted cap rotates with the head and leaves the eye line clear', async () => {
  const pixel = await render({head_top:'cap'}, {}, 90);
  assert.deepEqual(pixel(65,45), [255,255,255,255]);
  assert.deepEqual(pixel(69,45), [255,0,0,255]);
});

test('explicit transforms keep catalog and socket coordinates, including zero offsets', async () => {
  const pixel = await render({head_top:{id:'cap',x:30,y:0,scale:0.5}}, {bottom:{id:'jeans',x:0}});
  assert.deepEqual(pixel(80,20), [255,0,0,255]);
  assert.equal(pixel(96,20)[3], 0);
  assert.deepEqual(pixel(50,90), [0,0,255,255]);
  assert.deepEqual(pixel(50,193), [0,0,255,255]);
});

test('magenta keying keeps authored geometry and the original IO image', async () => {
  const pixel = await render({eyes:{id:'visor',scale:1}});
  assert.deepEqual(pixel(50,30), [0,0,0,255]);
  assert.deepEqual(pixel(50,17), [255,255,255,255]);
  assert.deepEqual([...visor.getContext('2d').getImageData(0,0,1,1).data], [245,6,145,255]);
});
