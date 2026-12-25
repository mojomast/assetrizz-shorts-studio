// Pure episode time maths: where scenes and lines sit, and where the playhead
// should be after the episode changes underneath it.
export function indexEpisode(episode) {
  let t = 0; const scenes = [], lines = [];
  for (const [i, line] of (episode?.lines || []).entries()) {
    const duration = Math.max(.001, Number(line.duration) || 0);
    let scene = scenes.at(-1);
    if (!scene || scene.sceneId !== line.sceneId) scenes.push(scene = { sceneId: line.sceneId, start: t, end: t, lines: [] });
    const item = { index: i, local: scene.lines.length, sceneId: line.sceneId, lineId: line.lineId || null, text: line.text, start: t, end: t + duration };
    scene.lines.push(item); lines.push(item); t += duration; scene.end = t;
  }
  return { duration: t, scenes, lines };
}
export const lineAt = (index, t) => index.lines.find(l => t < l.end) || index.lines.at(-1) || null;

// Keep watching the same moment: same line if it survived, otherwise the same
// position in the scene. Never jumps to another scene unless the scene is gone.
export function remapPlayhead(before, after, t) {
  const from = lineAt(before, t);
  if (!from) return Math.min(t, after.duration);
  const scene = after.scenes.find(s => s.sceneId === from.sceneId);
  if (!scene) return Math.min(t, Math.max(0, after.duration - .01));
  const same = (from.lineId && scene.lines.find(l => l.lineId === from.lineId))
    || (scene.lines[from.local]?.text === from.text && scene.lines[from.local])
    || scene.lines.find(l => l.text === from.text)
    || scene.lines[Math.min(from.local, scene.lines.length - 1)];
  return same.start + Math.min(Math.max(0, t - from.start), same.end - same.start - .01);
}

// Follow mode: cut to the newest landing, but let the current picture breathe.
// `landings` are real scene updates: { sceneId, at }.
export function chooseCut({ landings, current, lastCutAt, now, playable, busiest, dwell = 5000 }) {
  if (now - lastCutAt < dwell) return null;
  const fresh = landings.filter(l => l.at > lastCutAt && playable.has(l.sceneId)).at(-1);
  if (fresh) return fresh.sceneId !== current ? fresh.sceneId : null;
  if (now - lastCutAt > dwell * 2.4 && busiest && busiest !== current && playable.has(busiest)) return busiest;
  return null;
}
export const clock = seconds => { const s = Math.floor(Math.max(0, seconds) + .02); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function spell(ms) {
  const s = Math.max(0, Math.round((ms || 0) / 1000));
  if (s < 60) return `${s} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${s % 60} s`;
  return `${Math.floor(s / 3600)} h ${Math.floor(s % 3600 / 60)} min`;
}
