// The film strip. Each frame develops as work lands: blank leader, pencil
// storyboard, grey staging, finished colour. Only frames whose scene changed and
// that are on screen are redrawn, one per idle slot.
import { drawFrame } from '/core/tv-frame.mjs';
import { LAYERS, LAYER_LABELS, pictureState } from './model.mjs';
import { clock, indexEpisode } from './playback.mjs';
import { attr, glyph, h, keyed, reducedMotion, show, text } from './dom.mjs';

const W = 320, H = 180;
const WORDS = { empty: 'Not written yet', sketch: 'Sketch: script only', staged: 'Staged: animation or camera still to come', finished: 'Finished picture' };
const STATE_WORDS = { none: 'not started', working: 'in progress', done: 'done', stale: 'being redone', locked: 'locked' };

function develop(source, target, state) {
  const out = target.getContext('2d', { willReadFrequently: false });
  if (state === 'finished') { out.drawImage(source, 0, 0); return; }
  const image = source.getContext('2d').getImageData(0, 0, W, H), d = image.data;
  const grey = new Float32Array(W * H);
  for (let i = 0; i < grey.length; i++) grey[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, r = x < W - 1 ? i + 1 : i, b = y < H - 1 ? i + W : i;
    const edge = Math.abs(grey[i] - grey[r]) + Math.abs(grey[i] - grey[b]);
    let v;
    if (state === 'sketch') v = 226 - Math.min(168, Math.max(0, edge - 5) * 5.2) - ((x + y) % 5 === 0 && grey[i] < 70 ? 26 : 0);
    else v = 42 + grey[i] * .62 - Math.min(40, edge * .8);
    d[i * 4] = v * (state === 'sketch' ? .97 : .94); d[i * 4 + 1] = v * (state === 'sketch' ? .985 : .98); d[i * 4 + 2] = v * 1.02;
  }
  out.putImageData(image, 0, 0);
}

export function createStrip(container, { onpick }) {
  const scratch = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const seen = new Map(), queue = new Set();
  let episode = null, station = null, index = indexEpisode(null), revs = {}, busy = false, painted = 0;
  const watch = new IntersectionObserver(entries => {
    for (const entry of entries) { const id = entry.target.dataset.sceneId; seen.set(id, entry.isIntersecting); if (entry.isIntersecting) want(id); }
  }, { root: null });

  function want(id) { queue.add(id); if (!busy) { busy = true; (window.requestIdleCallback || setTimeout)(paint, { timeout: 400 }); } }
  function paint() {
    busy = false;
    const id = [...queue].find(key => seen.get(key));
    if (!id || !episode || document.hidden) return;
    queue.delete(id);
    const node = container.__keyed?.get(id), found = index.scenes.find(s => s.sceneId === id);
    if (node && found) {
      const state = node.dataset.picture, mark = `${revs[id] ?? ''}|${state}`;
      if (state !== 'empty' && node.__mark !== mark) {
        const line = found.lines[Math.min(1, found.lines.length - 1)];
        try {
          drawFrame(scratch.getContext('2d', { willReadFrequently: true }), episode, station || {}, line.start + (line.end - line.start) * .55);
          const before = node.__canvas, after = h('canvas', { width: W, height: H, 'aria-hidden': 'true' });
          develop(scratch, after, state);
          painted++;
          node.__frame.append(after); node.__canvas = after;
          if (before && !reducedMotion.matches) { after.classList.add('is-developing'); after.addEventListener('animationend', () => { before.remove(); after.classList.remove('is-developing'); }, { once: true }); setTimeout(() => before.remove(), 1500); }
          else before?.remove();
          node.__mark = mark;
        } catch { /* the next cut of this scene tries again */ }
      }
    }
    if ([...queue].some(key => seen.get(key))) want([...queue].find(key => seen.get(key)));
  }
  function make(scene) {
    const canvasBox = h('span', { class: 'obs-frame-picture' }, h('span', { class: 'obs-frame-blank' }));
    const title = h('span', { class: 'obs-frame-title' }), time = h('span', { class: 'obs-frame-time rz-num' });
    const lock = glyph('lock', 13); lock.classList.add('obs-frame-lock');
    const layers = h('span', { class: 'obs-frame-layers', 'aria-hidden': 'true' }, LAYERS.map(l => h('i', { data: { layer: l } })));
    const button = h('button', { type: 'button', class: 'obs-frame-button', onclick: () => onpick(scene.sceneId) }, canvasBox, h('span', { class: 'obs-frame-line' }, title, lock, time), layers);
    const node = h('li', { class: 'obs-frame', data: { sceneId: scene.sceneId, picture: 'empty' } }, button);
    Object.assign(node, { __frame: canvasBox, __title: title, __time: time, __layers: [...layers.children], __lock: lock, __button: button });
    watch.observe(node);
    return node;
  }
  return {
    get painted() { return painted; },
    setEpisode(next, nextStation, sceneRevs) { episode = next; station = nextStation; index = indexEpisode(next); revs = sceneRevs || {}; for (const id of index.scenes.map(s => s.sceneId)) want(id); },
    clear() { episode = null; for (const node of container.__keyed?.values() || []) node.__mark = null; },
    render(view, { current, selected, working }) {
      keyed(container, view.scenes, s => s.sceneId, make, (node, scene, i) => {
        const picture = pictureState(scene);
        if (node.dataset.picture !== picture) { node.dataset.picture = picture; if (picture === 'empty') { node.__canvas?.remove(); node.__canvas = node.__mark = null; } want(scene.sceneId); }
        attr(node, 'data-status', scene.status); attr(node, 'data-working', working.has(scene.sceneId) ? 'yes' : null);
        attr(node.__button, 'aria-current', current === scene.sceneId ? 'true' : null);
        attr(node.__button, 'aria-pressed', String(selected === scene.sceneId));
        text(node.__title, `${i + 1}. ${scene.title || 'Unwritten'}`); text(node.__time, scene.durationSeconds ? clock(scene.durationSeconds) : '');
        show(node.__lock, scene.locked);
        for (const tick of node.__layers) attr(tick, 'data-state', scene.layers?.[tick.dataset.layer] || 'none');
        const states = LAYERS.map(l => `${LAYER_LABELS[l]} ${STATE_WORDS[scene.layers?.[l]] || 'not started'}`).join(', ');
        attr(node.__button, 'aria-label', `Scene ${i + 1}, ${scene.title || 'not written yet'}. ${WORDS[picture]}. ${scene.locked ? 'Locked. ' : ''}${states}`);
        attr(node.__button, 'title', states);
      });
    },
    reveal(sceneId) {
      const node = container.__keyed?.get(sceneId); if (!node) return;
      const left = node.offsetLeft - container.offsetLeft;
      if (left < container.scrollLeft || left + node.offsetWidth > container.scrollLeft + container.clientWidth) container.scrollTo({ left: left - 24, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    },
  };
}
