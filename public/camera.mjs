import { drawFrame } from './core/tv-frame.mjs';
import { drawSet, drawCast } from './core/tv-art.mjs';
import { drawStage } from './core/tv-stage.mjs';
import { ensureCast } from './core/tv-rigs.mjs';
import { syncStage, absorbStage } from '/lib/stage.mjs';
import { cameraAt, cameraKeys, framings, motions, easings, maxKeys } from './core/tv-camera.mjs';

function rzPref(key) {
  let explicit = '';
  try { explicit = new URLSearchParams(location.search).get(key) || ''; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ''; } catch { return ''; }
}
function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}

async function api(body) {
  const response = await fetch('/api/tv', body && {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Camera request failed');
  return data;
}

async function mount(root) {
  let network = await api();
  if (!network.episodes.length) throw new Error('Create an episode before directing shots.');
  root.innerHTML = `
    <div class="controls"><h1>Camera paths</h1><a data-stage href="/stage.html">Stage</a><a data-library href="/library.html">Library</a></div>
    <div class="controls"><label>Episode<select name="episode"></select></label>
      <label style="flex:1;min-width:12em">Line<select name="line" style="width:100%;min-width:0"></select></label></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;margin:18px 0">
      <div>Stage · drag to aim a keyframe
        <canvas width="1280" height="720" aria-label="Stage and camera path" style="display:block;width:100%;cursor:crosshair;touch-action:none"></canvas></div>
      <div>Program preview
        <canvas width="1280" height="720" aria-label="Program preview" style="display:block;width:100%"></canvas></div>
    </div>
    <div class="controls"><button name="play">Play</button>
      <input name="scrub" type="range" aria-label="Line progress" min="0" max="1" step="any" style="flex:1">
      <span style="font-variant-numeric:tabular-nums"></span></div>
    <p class="controls"><label>Framing<select name="framing"></select></label>
      <label>Motion<select name="motion"></select></label>
      <button name="preset">Apply preset</button><label>Easing<select name="easing"></select></label>
      <button name="reset">Restore scripted shot</button></p>
    <div class="controls"><label>Zoom<input name="zoom" type="range" min="1" max="4" step="0.01"></label>
      <strong></strong><button name="add">Add keyframe</button><button name="remove">Delete keyframe</button></div>
    <p><small>Scrub, then zoom or drag to set a key. At 1× the entire stage is visible. Applying a preset replaces the path.</small></p>
    <div class="controls" data-keys></div>
    <p><button name="save" style="background:#aaf4dd;color:#0e2420;font-weight:bold">Save episode cameras</button></p>
    <output role="status"></output>`;
  const control = name => root.querySelector(`[name="${name}"]`);
  const episodeSelect = control('episode'), lineSelect = control('line');
  const framing = control('framing'), motion = control('motion'), easing = control('easing');
  const play = control('play'), scrub = control('scrub'), zoom = control('zoom');
  const status = root.querySelector('output'), markers = root.querySelector('[data-keys]');
  const [stage, preview] = root.querySelectorAll('canvas');
  const ctx = stage.getContext('2d'), program = preview.getContext('2d');
  for (const [select, values] of [[framing, framings], [motion, motions], [easing, easings]]) {
    select.replaceChildren(...values.map(value => new Option(value, value)));
  }
  episodeSelect.replaceChildren(...network.episodes.map(ep => new Option(ep.title, ep.id)));
  const requested = rzPref('episodeId');
  if (network.episodes.some(ep => ep.id === requested)) episodeSelect.value = requested;
  let episode, line, station, start, animation, dirty = false, progress = 0;

  function pause() {
    cancelAnimationFrame(animation);
    animation = null;
    play.textContent = 'Play';
  }

  function paint() {
    const elapsed = progress * line.duration;
    // Stay on this line at its out point, including when there is a following cue.
    const time = start + Math.min(elapsed, line.duration - 1e-8);
    drawFrame(program, episode, station, time);
    ctx.save();
    if (episode.stage) {
      ensureCast(ctx, episode, paint);
      // Aim in untransformed stage coordinates, even when the program is zoomed.
      const wide = {...line, camera:{framing:'wide', motion:'static'}};
      drawStage(ctx, episode, {line:wide, progress, t:time});
    } else {
      drawSet(ctx, episode.kind, time);
      drawCast(ctx, episode.kind, line.speaker, time, episode.cast, line, progress);
    }
    ctx.restore();
    const { x, y, zoom: z } = line.camera ? cameraAt(line, progress) : { x: 640, y: 360, zoom: 1 };
    const keys = line.camera?.keyframes || [];
    if (line.camera) {
      ctx.beginPath();
      ctx.rect(0, 0, 1280, 720);
      ctx.rect(x - 640 / z, y - 360 / z, 1280 / z, 720 / z);
      ctx.fillStyle = '#071119a6';
      ctx.fill('evenodd');
      ctx.strokeStyle = '#aaf4dd';
      ctx.lineWidth = 5;
      ctx.strokeRect(x - 640 / z, y - 360 / z, 1280 / z, 720 / z);
      ctx.beginPath();
      for (const key of cameraKeys(line)) ctx.lineTo(key.x, key.y);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      for (const key of keys) ctx.fillRect(key.x - 7, key.y - 7, 14, 14);
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
    scrub.value = progress;
    zoom.value = z;
    root.querySelector('strong').textContent = `${z.toFixed(2)}×`;
    root.querySelector('span').textContent = `${elapsed.toFixed(2)} / ${line.duration.toFixed(2)} s`;
    const selected = keys.findIndex(k => k.at === progress);
    control('remove').disabled = selected < 0;
    control('add').disabled = selected >= 0 || keys.length >= maxKeys;
    Array.from(markers.children).forEach((button, i) => {
      button.style.borderColor = i === selected ? '#aaf4dd' : '';
      button.setAttribute('aria-pressed', String(i === selected));
    });
  }

  function seek(at) {
    pause();
    progress = at;
    paint();
  }

  function refresh() {
    const camera = line.camera;
    easing.value = camera?.easing || 'smooth';
    markers.replaceChildren();
    if (camera?.keyframes) {
      for (const key of camera.keyframes) {
        const button = document.createElement('button');
        button.textContent = `◆ ${(key.at * 100).toFixed(1)}% · ${key.zoom.toFixed(2)}×`;
        button.onclick = () => seek(key.at);
        markers.append(button);
      }
    } else {
      framing.value = camera?.framing || 'wide';
      motion.value = camera?.motion || 'static';
      markers.textContent = camera ? `Preset: ${framing.value} · ${motion.value}` : `Scripted shot: ${line.shot}`;
    }
    seek(progress);
  }

  function chooseLine() {
    const index = lineSelect.selectedIndex;
    line = episode.lines[index];
    start = episode.lines.slice(0, index).reduce((sum, l) => sum + l.duration, 0);
    progress = 0;
    refresh();
  }
  function chooseEpisode(report = false) {
    if (dirty && !confirm('Discard unsaved camera edits in this episode?')) {
      episodeSelect.value = episode.id;
      return;
    }
    dirty = false;
    status.textContent = '';
    episode = structuredClone(network.episodes.find(ep => ep.id === episodeSelect.value));
    syncStage(episode);
    const query = '?' + new URLSearchParams({episodeId:episode.id});
    root.querySelector('[data-stage]').href = '/stage.html' + query;
    root.querySelector('[data-library]').href = '/library.html' + query;
    station = network.stations.find(s => s.playlist.includes(episode.id)) || network.stations[0];
    lineSelect.replaceChildren(...episode.lines.map((l, i) => new Option(`${i + 1} · ${episode.cast[l.speaker] ?? 'No speaker'}: ${l.text}`, i)));
    chooseLine();
    if (report) rzSet({ episodeId: episode.id });
  }
  episodeSelect.onchange = () => chooseEpisode(true);
  lineSelect.onchange = chooseLine;
  window.addEventListener('rz:urlchange', event => {
    const wanted = event.detail?.context?.episodeId || '';
    if (!wanted || wanted === episodeSelect.value) return;
    if (![...episodeSelect.options].some(o => o.value === wanted)) return;
    episodeSelect.value = wanted;
    chooseEpisode();
  });
  scrub.oninput = () => seek(scrub.valueAsNumber);
  play.onclick = () => {
    if (animation) return pause();
    if (progress === 1) progress = 0;
    const then = performance.now() - progress * line.duration * 1000;
    play.textContent = 'Pause';
    function tick() {
      if (root.hidden) return pause();
      progress = Math.min(1, (performance.now() - then) / (line.duration * 1000));
      paint();
      if (progress === 1) pause();
      else animation = requestAnimationFrame(tick);
    }
    tick();
  };

  function change(camera) {
    if (camera) line.camera = camera;
    else delete line.camera;
    absorbStage(episode);
    dirty = true;
    status.textContent = 'Unsaved camera edits';
    refresh();
  }
  const preset = () => ({ framing: framing.value, motion: motion.value, easing: easing.value });
  control('preset').onclick = () => change(preset());
  control('reset').onclick = () => change();
  easing.onchange = () => change({ ...(line.camera || preset()), easing: easing.value });
  function setKey(values) {
    const source = line.camera ? line : { ...line, camera: preset() };
    const keyframes = cameraKeys(source).filter(key => key.at !== progress);
    if (keyframes.length >= maxKeys) {
      status.textContent = `Maximum ${maxKeys} keys. Select an existing key to edit it.`;
      return paint();
    }
    const existing = source.camera.keyframes?.find(key => key.at === progress);
    keyframes.push({ at: progress, ...(existing || cameraAt(source, progress)), ...values });
    keyframes.sort((a, b) => a.at - b.at);
    change({ easing: easing.value, keyframes });
  }
  control('add').onclick = () => setKey({});
  control('remove').onclick = () => {
    const keyframes = line.camera.keyframes.filter(k => k.at !== progress);
    change(keyframes.length ? { easing: easing.value, keyframes } : undefined);
  };
  zoom.oninput = () => setKey({ zoom: zoom.valueAsNumber });
  function aim(event) {
    const rect = stage.getBoundingClientRect();
    const x = Math.max(0, Math.min(1280, Math.round((event.clientX - rect.left) * 1280 / rect.width)));
    const y = Math.max(0, Math.min(720, Math.round((event.clientY - rect.top) * 720 / rect.height)));
    setKey({ x, y });
  }
  stage.onpointerdown = event => {
    stage.setPointerCapture(event.pointerId);
    aim(event);
  };
  stage.onpointermove = event => { if (stage.hasPointerCapture(event.pointerId)) aim(event); };
  control('save').onclick = async () => {
    pause();
    root.inert = true;
    status.textContent = 'Saving…';
    try {
      network = await api({ revision: network.revision, operations: [{ type: 'episode.save', episode }] });
      dirty = false;
      status.textContent = `Saved episode cameras · revision ${network.revision}`;
    } catch (error) {
      status.textContent = error.message;
    } finally {
      root.inert = false;
    }
  };
  chooseEpisode();
}

const root = document.querySelector('#camera');
if (root) mount(root).catch(error => { root.textContent = error.message; });
