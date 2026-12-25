import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NAV_REGISTRY, WORKSPACE_RAIL, DEFAULT_CONTEXT,
  normalizeContext, readContextFromUrl, buildContextUrl, buildContextQuery,
  navItemForPath, workspaceTarget, resolveProjectForContext,
  readStoredContext, writeStoredContext, createContextStore, restoreCursor,
  readLayoutPreference, writeLayoutPreference,
} from '../public/unification-context.mjs';

function memoryStorage() {
  const map = new Map();
  return {
    getItem: k => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: k => map.delete(k),
  };
}

test('navigation registry has required primary areas plus viewer and legacy routes', () => {
  const ids = NAV_REGISTRY.map(n => n.id);
  for (const id of ['home', 'create', 'library', 'universe', 'network', 'settings', 'watch']) assert.ok(ids.includes(id), id);
  assert.equal(navItemForPath('/library.html?episodeId=e1').id, 'library');
  assert.equal(navItemForPath('/').id, 'studio');
  assert.equal(navItemForPath('/unknown.html'), null);
  assert.equal(NAV_REGISTRY.filter(n => n.primary && n.id !== 'watch').length, 8);
  assert.ok(WORKSPACE_RAIL.some(w => w.id === 'publish'));
  assert.ok(WORKSPACE_RAIL.some(w => w.id === 'stage'));
});

test('URL context parsing preserves explicit identity without inventing defaults', () => {
  const { patch, explicit } = readContextFromUrl('?project=cp-1&episodeId=ep-9&world=Lantern-Bay&sceneId=s2&rangeStart=2&rangeEnd=5&t=3.5&workspace=stage&return=%2Fhome.html');
  assert.equal(patch.creativeProjectId, 'cp-1');
  assert.equal(patch.episodeId, 'ep-9');
  assert.equal(patch.universeWorld, 'lantern-bay');
  assert.equal(patch.conversationId, 'cp-1');
  assert.equal(patch.sceneId, 's2');
  assert.deepEqual(patch.timeRange, { start: 2, end: 5 });
  assert.equal(patch.playhead, 3.5);
  assert.equal(patch.returnTo, '/home.html');
  assert.ok(explicit.includes('creativeProjectId'));
  assert.ok(explicit.includes('episodeId'));
  const bare = readContextFromUrl('');
  assert.deepEqual(bare.patch, {});
  assert.deepEqual(bare.explicit, []);
});

test('normalizeContext validates fields and aliases', () => {
  const ctx = normalizeContext({
    projectId: '  cp-1 ', episodeId: ' ep-1 ', world: 'Neo_City', selectedActors: ['a', { id: 'b' }, 'a', ''],
    timeRange: { start: 5, end: 2 }, playhead: -4, unsaved: 1,
  });
  assert.equal(ctx.creativeProjectId, 'cp-1');
  assert.equal(ctx.conversationId, 'cp-1');
  assert.equal(ctx.episodeId, 'ep-1');
  assert.equal(ctx.universeWorld, 'neo_city');
  assert.deepEqual(ctx.selectedActors, ['a', 'b']);
  assert.equal(ctx.timeRange, null);
  assert.equal(ctx.playhead, 0);
  assert.equal(ctx.unsaved, true);
  assert.deepEqual(normalizeContext({}, DEFAULT_CONTEXT).episodeId, '');
});

test('buildContextUrl emits stable shareable deep links and keeps extra query/hash', () => {
  const ctx = normalizeContext({ project: 'cp-1', episodeId: 'ep-2', stationId: 'st-1', sceneId: 'sc-3', workspace: 'camera', playhead: 12, returnTo: '/home.html' });
  const url = buildContextUrl('/stage.html?tool=blocking', ctx, { hash: 'castHeading', extra: { mode: 'edit' } });
  const u = new URL(url, 'http://local');
  assert.equal(u.pathname, '/stage.html');
  assert.equal(u.searchParams.get('project'), 'cp-1');
  assert.equal(u.searchParams.get('episodeId'), 'ep-2');
  assert.equal(u.searchParams.get('stationId'), 'st-1');
  assert.equal(u.searchParams.get('sceneId'), 'sc-3');
  assert.equal(u.searchParams.get('workspace'), 'camera');
  assert.equal(u.searchParams.get('t'), '12');
  assert.equal(u.searchParams.get('return'), '/home.html');
  assert.equal(u.searchParams.get('tool'), 'blocking');
  assert.equal(u.searchParams.get('mode'), 'edit');
  assert.equal(u.hash, '#castHeading');
  const plain = buildContextUrl('/create.html', ctx, { keepReturn: false });
  assert.equal(new URL(plain, 'http://local').searchParams.has('return'), false);
  assert.equal(new URL(plain, 'http://local').searchParams.get('project'), 'cp-1');
  // Per-link extras override ambient context so cards can link to another project.
  const other = new URL(buildContextUrl('/publish.html', ctx, { extra: { project: 'cp-other', episodeId: 'ep-other' } }), 'http://local');
  assert.equal(other.searchParams.get('project'), 'cp-other');
  assert.equal(other.searchParams.get('episodeId'), 'ep-other');
  assert.equal(buildContextQuery(normalizeContext({}), {}), '');
});

test('workspace targets carry project/episode context and use real routes', () => {
  const ctx = normalizeContext({ project: 'cp-1', episodeId: 'ep-2', stationId: 'st-1', returnTo: '/create.html' });
  const stage = new URL(workspaceTarget('stage', ctx), 'http://local');
  assert.equal(stage.pathname, '/stage.html');
  assert.equal(stage.searchParams.get('project'), 'cp-1');
  assert.equal(stage.searchParams.get('episodeId'), 'ep-2');
  const timeline = new URL(workspaceTarget('timeline', ctx), 'http://local');
  assert.equal(timeline.pathname, '/timeline.html');
  assert.equal(timeline.searchParams.get('episodeId'), 'ep-2');
  const sound = new URL(workspaceTarget('sound', ctx), 'http://local');
  assert.equal(sound.pathname, '/control.html');
  assert.equal(sound.hash, '#sound');
  assert.equal(sound.searchParams.get('stationId'), 'st-1');
  const publish = new URL(workspaceTarget('publish', ctx), 'http://local');
  assert.equal(publish.pathname, '/publish.html');
  assert.equal(publish.searchParams.get('episodeId'), 'ep-2');
  const noEp = new URL(workspaceTarget('animate', normalizeContext({ project: 'cp-1' })), 'http://local');
  assert.equal(noEp.pathname, '/create.html');
});

test('project resolution maps creative project and episode explicitly, flagging missing ids', () => {
  const projects = [
    { id: 'cp-1', episodeId: 'ep-1', updatedAt: '2026-01-01' },
    { id: 'cp-2', episodeId: 'ep-2', updatedAt: '2026-01-02' },
  ];
  assert.equal(resolveProjectForContext(projects, { project: 'cp-2' }).project.id, 'cp-2');
  const byEp = resolveProjectForContext(projects, { episodeId: 'ep-1' });
  assert.equal(byEp.project.id, 'cp-1');
  assert.equal(byEp.matchedBy, 'episode');
  const missing = resolveProjectForContext(projects, { project: 'nope' });
  assert.equal(missing.project, null);
  assert.equal(missing.missing, true);
  assert.equal(resolveProjectForContext(projects, { project: 'cp-1', episodeId: 'ep-2' }).project.id, 'cp-1');
});

test('context store locks explicit URL selections, persists convenience state, and supports forced page updates', () => {
  const storage = memoryStorage();
  const changes = [];
  const store = createContextStore({
    initial: normalizeContext({ project: 'cp-1', episodeId: 'ep-1' }),
    explicit: ['creativeProjectId', 'episodeId'],
    storage,
    onChange: (ctx, detail) => changes.push({ ctx, detail }),
  });
  // A late page default must not overwrite an explicit requested episode.
  store.setPage({ episodeId: 'ep-last-used', stationId: 'st-1' });
  assert.equal(store.get().episodeId, 'ep-1');
  assert.equal(store.get().stationId, 'st-1');
  assert.deepEqual(store.lockedKeys().sort(), ['creativeProjectId', 'episodeId']);
  // A real user selection can force and releases the lock.
  store.setFromPage({ creativeProjectId: 'cp-2', episodeId: 'ep-2' });
  assert.equal(store.get().creativeProjectId, 'cp-2');
  assert.equal(store.get().episodeId, 'ep-2');
  assert.equal(store.get().conversationId, 'cp-2');
  assert.equal(store.lockedKeys().includes('episodeId'), false);
  // Stored convenience state never contains sensitive fields.
  const stored = readStoredContext(storage);
  assert.equal(stored.creativeProjectId, 'cp-2');
  assert.equal(stored.version, 1);
  const link = store.link('/publish.html', { extra: { from: 'create' } });
  assert.match(link, /project=cp-2/);
  assert.match(link, /episodeId=ep-2/);
  assert.ok(changes.length >= 2);
  let fired = 0;
  const off = store.subscribe(() => fired++);
  store.update({ stationId: 'st-9' }, { force: true });
  off();
  assert.equal(fired, 1);
  assert.equal(store.get().stationId, 'st-9');
  // Returning from URL locks again and rejects page default changes.
  store.setUrl({ episodeId: 'ep-9' });
  store.setPage({ episodeId: 'ep-default' });
  assert.equal(store.get().episodeId, 'ep-9');
  writeStoredContext(null, store.get());
  assert.deepEqual(readStoredContext(null), {});
});

test('editor cursor follows its production across reloads and cannot target a different draft', () => {
  const storage = memoryStorage();
  const store = createContextStore({storage, initial:{project:'p1', episodeId:'e1'}});
  const selection = { selectedActors:['hero'], selectedProps:['hat'], selectedTracks:['cues'], sceneId:'scene', playhead:4, timeRange:{start:3,end:6}, motionId:'wave' };
  store.setFromPage({...selection, revision:11, unsaved:true});
  const url = new URL(store.link('/motion.html',{extra:{episodeId:'e2'}}),'http://localhost');
  assert.equal(url.search,'?episodeId=e2');
  store.setFromPage({episodeId:'e2'});
  assert.equal(store.get().creativeProjectId,'');
  assert.deepEqual(store.get().selectedActors,[]);
  assert.equal(store.get().revision,null);
  assert.deepEqual(restoreCursor(storage,{project:'p1',episodeId:'e1'}),selection);
  assert.deepEqual(restoreCursor(storage,{project:'p2',episodeId:'e1'}).selectedActors,[]);
  store.setFromPage({project:'p1',episodeId:'e1'});
  assert.equal(store.get().motionId,'wave');
  assert.equal(store.get().unsaved,false);
});

test('layout preferences are recoverable and tolerate corrupt storage', () => {
  const storage = memoryStorage();
  assert.deepEqual(readLayoutPreference(storage, { left: 280, bottom: 240 }), { left: 280, bottom: 240 });
  writeLayoutPreference(storage, { left: 320, collapsed: true });
  assert.deepEqual(readLayoutPreference(storage, { left: 280, bottom: 240 }), { left: 280, bottom: 240, left: 320, collapsed: true });
  storage.setItem('rizztv.unification.layout', '{bad json');
  assert.deepEqual(readLayoutPreference(storage, { left: 280 }), { left: 280 });
  storage.setItem('rizztv.unification.context', '{bad json');
  assert.deepEqual(readStoredContext(storage), {});
});
