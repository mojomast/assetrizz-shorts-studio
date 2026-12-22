// Browser-local progress for Director teach-me walkthroughs. Stored only in
// localStorage; no server writes. Shared by the Director page and coach overlay.
const KEY = 'rizz.director.guides.v1';

function storage() {
  try { return globalThis.localStorage || null; } catch { return null; }
}
export function loadProgress() {
  const store = storage();
  if (!store) return {};
  try {
    const raw = JSON.parse(store.getItem(KEY) || '{}');
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  } catch { return {}; }
}
export function saveProgress(progress) {
  const store = storage();
  if (!store) return;
  try { store.setItem(KEY, JSON.stringify(progress)); } catch { /* storage may be unavailable */ }
}
export function guideProgress(guideId, guide) {
  const all = loadProgress();
  const entry = all[guideId] && typeof all[guideId] === 'object' ? all[guideId] : {};
  const total = guide?.steps?.length || 0;
  const done = Array.isArray(entry.done) ? entry.done.filter(i => Number.isInteger(i) && i >= 0 && i < total) : [];
  const step = Math.max(0, Math.min(Math.max(0, total - 1), Number.isInteger(entry.step) ? entry.step : 0));
  return { step, done: [...new Set(done)].sort((a, b) => a - b), dismissed: !!entry.dismissed, completed: total > 0 && done.length >= total, total };
}
export function setGuideProgress(guideId, patch) {
  const all = loadProgress();
  const current = all[guideId] && typeof all[guideId] === 'object' ? all[guideId] : {};
  all[guideId] = { ...current, ...patch };
  saveProgress(all);
  return all[guideId];
}
export function restartGuide(guideId) {
  return setGuideProgress(guideId, { step: 0, done: [], dismissed: false, restartedAt: Date.now() });
}
export function markStep(guideId, index) {
  const all = loadProgress();
  const entry = all[guideId] && typeof all[guideId] === 'object' ? all[guideId] : {};
  const done = [...new Set([...(Array.isArray(entry.done) ? entry.done : []), index])].sort((a, b) => a - b);
  all[guideId] = { ...entry, done, step: index, dismissed: false };
  saveProgress(all);
  return all[guideId];
}
export function dismissGuide(guideId, step = 0) {
  return setGuideProgress(guideId, { dismissed: true, step });
}
export function goToStep(guideId, index) {
  return setGuideProgress(guideId, { step: index, dismissed: false });
}
