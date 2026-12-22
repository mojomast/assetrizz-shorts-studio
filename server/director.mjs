// Stateful Director service: persists proposals, renders optional before/after
// frame previews, commits checked applies and reverses them through undo tokens.
// All planning logic stays pure in lib/director.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  planDirector, modesPayload, capabilitiesMatrix, DIRECTOR_VERSION, normalizeMode, modeInfo,
  episodeLocks, trackValue, changedTracks,
} from '../lib/director.mjs';
import { episode as validateEpisode } from '../lib/network.mjs';
import { localReviewer } from './director-local.mjs';

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = v => v === undefined ? undefined : structuredClone(v);
function httpError(status, message, code) {
  return Object.assign(new Error(message), { status }, code ? { code } : {});
}
const STORE_VERSION = 1;
const MAX_PROPOSALS = 40;
const MAX_UNDO = 40;

export function createDirector(dataDir, getNetwork, change, deps = {}) {
  const review = localReviewer(deps.localModel ?? process.env.DIRECTOR_LOCAL_MODEL, deps.localFetch);
  const file = path.join(dataDir, 'director.json');
  let store;
  if (fs.existsSync(file)) {
    store = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (store?.version !== STORE_VERSION || !Array.isArray(store.proposals) || !Array.isArray(store.undo)) {
      throw new Error('Unsupported or unreadable Director store (data/director.json). Restore a backup rather than overwriting it.');
    }
  } else {
    store = { version: STORE_VERSION, proposals: [], undo: [] };
  }
  function persist() {
    fs.writeFileSync(file + '.tmp', JSON.stringify(store), { mode: 0o600, flush: true });
    fs.renameSync(file + '.tmp', file);
  }
  const getLocks = () => typeof deps.getLocks === 'function' ? (deps.getLocks() || []) : [];
  function librarySnapshot() {
    if (typeof deps.library !== 'function') return null;
    const snap = deps.library(new URLSearchParams('status=all&limit=500'));
    return { items: snap.items, revision: snap.revision };
  }
  function proposalSummary(p) {
    return {
      id: p.id, proposalId: p.id, mode: p.mode, modeLabel: p.modeLabel, intent: p.intent?.id, intentLabel: p.intent?.label,
      summary: p.summary, target: p.target, revision: p.revision, libraryRevision: p.libraryRevision ?? null,
      status: p.status, createdAt: p.createdAt, createdBy: p.createdBy, appliedAt: p.appliedAt ?? null,
      appliedRevision: p.appliedRevision ?? null, undoToken: p.undoToken ?? null,
      applyAllowed: p.applyAllowed, validationOk: p.validation?.ok ?? false,
      changes: p.changes?.length ?? 0, operations: (p.operations || []).map(o => o.type),
    };
  }
  function stashProposal(plan, actor) {
    if (!plan || !plan.requiresApply || !plan.validation?.ok || !(plan.operations || []).length) return;
    const entry = { ...clone(plan), status: 'planned', createdAt: Date.now(), createdBy: actor };
    store.proposals = [entry, ...store.proposals.filter(p => p.id !== plan.id)].slice(0, MAX_PROPOSALS);
    persist();
  }
  function stashUndo(record) {
    store.undo = [record, ...store.undo.filter(u => u.undoToken !== record.undoToken)].slice(0, MAX_UNDO);
    persist();
  }
  function lineStart(episode, index) {
    let t = 0;
    for (let i = 0; i < index && i < episode.lines.length; i++) t += episode.lines[i].duration;
    return t;
  }

  // Optional PNG frame preview of the proposed change (before vs after) without writing anything.
  async function attachFrames(plan, network) {
    const preview = plan.preview || (plan.preview = {});
    preview.frames = preview.frames || [];
    if (typeof deps.renderFrame !== 'function') return;
    const save = (plan.operations || []).find(o => o.type === 'episode.save');
    if (!save?.episode) return;
    const after = save.episode;
    const before = network.episodes.find(e => e.id === after.id) || null;
    let indexes = Array.isArray(preview.lineIndexes) && preview.lineIndexes.length
      ? preview.lineIndexes
      : [...new Set((plan.changes || []).map(c => /^lines\[(\d+)\]/.exec(c.path || '')?.[1]).filter(Boolean).map(Number))];
    if (!indexes.length && plan.changes?.length) indexes = [0];
    if (!indexes.length) return;
    const index = Math.max(0, Math.min(after.lines.length - 1, indexes[0]));
    const stations = network.stations || [];
    const station = stations.find(s => s.playlist?.includes(after.id)) || stations.find(s => s.enabled) || stations[0];
    if (!station) { preview.frameError = 'No station available to brand frame previews.'; return; }
    const maxFrames = Math.max(1, Math.min(2, Number(plan.preview?.frameCount) || 1));
    const picks = [index, ...indexes.filter(i => i !== index)].slice(0, maxFrames);
    const frames = [];
    for (const idx of picks) {
      const line = after.lines[idx];
      if (!line) continue;
      const afterAt = lineStart(after, idx) + Math.min(line.duration / 2, Math.max(0.05, line.duration - 0.05));
      const frame = { line: idx + 1, label: `Line ${idx + 1} · ${after.cast?.[line.speaker] ?? 'No speaker'}`, atBefore: null, atAfter: +afterAt.toFixed(3), before: null, after: null };
      try {
        if (before?.lines?.[idx]) {
          const beforeAt = lineStart(before, idx) + Math.min(before.lines[idx].duration / 2, Math.max(0.05, before.lines[idx].duration - 0.05));
          frame.atBefore = +beforeAt.toFixed(3);
          frame.before = 'data:image/png;base64,' + Buffer.from(await deps.renderFrame(before, station, beforeAt, {})).toString('base64');
        }
        frame.after = 'data:image/png;base64,' + Buffer.from(await deps.renderFrame(after, station, afterAt, {})).toString('base64');
        frames.push(frame);
      } catch (error) {
        preview.frameError = `Frame preview unavailable: ${error.message}`;
        plan.validation?.warnings?.push(preview.frameError);
        break;
      }
    }
    preview.frames = frames;
  }

  async function plan(body, auth) {
    const mode = normalizeMode(body.mode ?? 'suggest');
    const network = getNetwork();
    let library = null, libraryError = null;
    try { library = librarySnapshot(); } catch (error) { libraryError = error; }
    const request = {
      mode, text: body.text ?? body.command ?? '', guide: body.guide, page: body.page,
      episodeId: body.episodeId, scope: body.scope ?? body.selection?.scope, selection: body.selection,
      network, revision: network.revision, locks: getLocks(),
      libraryItems: library?.items ?? null, libraryRevision: library?.revision ?? null,
      scopes: auth.scopes, agent: auth.agent, options: body.options,
    };
    let result;
    try { result = planDirector(request); }
    catch (error) {
      if ((error.code === 'library_unavailable' || error.code === 'library_revision_required') && libraryError) {
        throw httpError(503, `Creative library unavailable: ${libraryError.message}`, 'library_unavailable');
      }
      throw error;
    }
    if (body.options?.localReview === true && result.intent?.id === 'suggest.analysis' && auth.operator && !auth.agent) {
      result.localReview = await review(result);
    }
    const wantsFrames = body.frames === true || (body.frames !== false && mode === 'preview' && result.validation?.ok && result.operations?.some(o => o.type === 'episode.save'));
    if (wantsFrames && result.validation?.ok) await attachFrames(result, network);
    stashProposal(result, auth.actor);
    return result;
  }

  function requiredScopesFor(ops, network) {
    const required = new Set();
    for (const op of ops) {
      if (op.type === 'episode.save') {
        required.add('edit');
        let valid;
        try { valid = validateEpisode(clone(op.episode)); }
        catch (error) { throw httpError(400, `Invalid episode in proposal: ${error.message}`, 'invalid_plan'); }
        const previous = network.episodes.find(e => e.id === valid.id);
        if ((previous?.editorial) !== (valid.editorial)) required.add('editorial');
      } else if (op.type === 'episode.remove') {
        if (typeof op.episodeId !== 'string' || !/^[a-zA-Z0-9_-]{1,96}$/.test(op.episodeId)) throw httpError(400, 'Invalid episode.remove operation.', 'invalid_plan');
        required.add('edit');
      } else if (op.type === 'library.import') {
        required.add('edit');
      } else if (op.type === 'showrunner.start') {
        required.add('edit');
      } else if (op.type === 'factory.queue' || op.type === 'autopilot.start') {
        required.add('edit'); required.add('render'); required.add('schedule');
      } else {
        throw httpError(400, `Unsupported operation in proposal: ${op.type}`, 'invalid_plan');
      }
    }
    return [...required];
  }

  function sanitizeShowrunnerPolicy(policy) {
    if (!isObj(policy)) throw httpError(400, 'Missing showrunner policy.', 'invalid_plan');
    const clonePolicy = clone(policy);
    // The Director handoff is mock-only and never schedules on a station or spends money.
    // showrunner saves the episode only when schedule is true; removing stationId keeps it unscheduled.
    clonePolicy.provider = { kind: 'mock' };
    clonePolicy.schedule = true;
    delete clonePolicy.stationId;
    clonePolicy.continuity = 'none';
    clonePolicy.harvest = false;
    clonePolicy.budgets = { ...(clonePolicy.budgets || {}), maxCostUsd: 0, maxProviderCalls: Math.max(1, Math.min(500, Number(clonePolicy.budgets?.maxProviderCalls) || 30)) };
    delete clonePolicy.authorizeRealProvider;
    return clonePolicy;
  }

  async function apply(body, auth) {
    const current = getNetwork();
    let plan, stored = null;
    const proposalId = body.proposalId ?? body.planId ?? body.id;
    if (proposalId) {
      stored = store.proposals.find(p => p.id === proposalId);
      if (!stored) throw httpError(404, 'Unknown proposal. Plan again.', 'unknown_proposal');
      plan = stored;
    } else if (isObj(body.plan)) {
      plan = body.plan;
    } else throw httpError(400, 'Supply proposalId or plan.', 'proposal_required');
    if (!plan || typeof plan.id !== 'string' || !isObj(plan.intent) || !Array.isArray(plan.operations)) throw httpError(400, 'Malformed proposal.', 'invalid_plan');
    let planMode;
    try { planMode = modeInfo(plan.mode); } catch { throw httpError(400, 'Unknown proposal mode.', 'invalid_plan'); }
    if (body.mode !== undefined && normalizeMode(body.mode) !== planMode.id) throw httpError(400, `Proposal mode ${planMode.id} does not match requested mode ${body.mode}.`, 'mode_mismatch');
    if (!planMode.apply) throw httpError(403, `${planMode.label} mode is read-only. Re-plan in Preview to apply.`, 'mode_read_only');
    if (!plan.validation?.ok) throw httpError(409, `Proposal is not valid: ${plan.validation?.errors?.[0] || 'validation failed'}`, 'invalid_proposal');
    if (stored?.status === 'applied') throw httpError(409, 'Proposal was already applied. Plan again for another change.', 'already_applied');
    // Expected revision check (freshness of both the request and the proposal).
    const expected = body.expectedRevision ?? body.revision;
    if (expected !== undefined && expected !== plan.revision) throw httpError(409, `Expected revision ${expected} does not match the proposal revision ${plan.revision}. Reload and plan again.`, 'stale_revision');
    if (current.revision !== plan.revision) throw httpError(409, `Network changed (revision ${current.revision}; proposal expects ${plan.revision}). Reload and plan again.`, 'stale_revision');
    if (expected !== undefined && current.revision !== expected) throw httpError(409, `Network changed (revision ${current.revision}; expected ${expected}).`, 'stale_revision');
    // Allowed permission scopes and allowed revision tracks supplied by the caller.
    let effective = auth.scopes;
    if (body.allowedScopes !== undefined) {
      if (!Array.isArray(body.allowedScopes)) throw httpError(400, 'allowedScopes must be an array of permission scopes.', 'invalid_allowed_scopes');
      effective = effective.filter(s => body.allowedScopes.includes(s));
    }
    let allowedTracks = null;
    if (body.allowedTracks !== undefined) {
      if (!Array.isArray(body.allowedTracks)) throw httpError(400, 'allowedTracks must be an array.', 'invalid_allowed_tracks');
      allowedTracks = body.allowedTracks.map(String);
    }
    if (planMode.id === 'autopilot') {
      const op = plan.operations[0];
      if (!op || !['showrunner.start', 'factory.queue', 'autopilot.start'].includes(op.type)) throw httpError(400, 'Autopilot proposals must contain one handoff operation.', 'invalid_plan');
      if (!plan.handoff || plan.handoff.engine !== { 'showrunner.start': 'showrunner', 'factory.queue': 'factory', 'autopilot.start': 'autopilot' }[op.type]) throw httpError(400, 'Handoff label does not match the operation.', 'invalid_plan');
    }
    const required = requiredScopesFor(plan.operations, current);
    const missing = required.filter(s => !effective.includes(s));
    if (missing.length) throw httpError(403, `Requires ${missing.join(', ')} permission.`, 'insufficient_scope');
    const ops = plan.operations;
    // Revision-track permission check (allowedTracks narrows what may be committed).
    if (allowedTracks && !allowedTracks.includes('all')) {
      for (const ch of plan.changes || []) {
        if (ch.track === 'library') continue;
        if (!allowedTracks.includes(ch.track)) throw httpError(403, `Track “${ch.track}” is not allowed by allowedTracks.`, 'track_not_allowed');
      }
    }

    // ---- Library-only proposal -------------------------------------------------
    if (ops.every(o => o.type === 'library.import')) {
      if (ops.length !== 1) throw httpError(400, 'Library proposals must contain one import operation.', 'invalid_plan');
      if (typeof deps.library !== 'function') throw httpError(503, 'Creative library unavailable.', 'library_unavailable');
      const before = librarySnapshot();
      const expectedLib = body.expectedLibraryRevision ?? body.libraryRevision ?? plan.libraryRevision;
      if (expectedLib !== undefined && expectedLib !== plan.libraryRevision) throw httpError(409, `Expected library revision ${expectedLib} does not match the proposal library revision ${plan.libraryRevision}.`, 'stale_library_revision');
      if (before.revision !== plan.libraryRevision) throw httpError(409, `Library changed (revision ${before.revision}; proposal expects ${plan.libraryRevision}). Re-plan the template.`, 'stale_library_revision');
      const op = ops[0];
      if (!Array.isArray(op.items) || !op.items.length || op.items.length > 500) throw httpError(400, 'Library import requires 1–500 items.', 'invalid_plan');
      const beforeKeys = new Set(before.items.map(i => `${i.id}@${i.version}`));
      const result = deps.library(new URLSearchParams('status=all'), { revision: before.revision, action: 'import', items: clone(op.items) }, effective);
      const added = op.items.filter(i => !beforeKeys.has(`${i.id}@${i.version}`)).map(i => ({ id: i.id, version: i.version, type: i.type, name: i.name }));
      const undoToken = randomUUID();
      stashUndo({
        undoToken, planId: plan.id, mode: plan.mode, intent: plan.intent?.id ?? null, label: plan.summary || 'Library template',
        actor: auth.actor, createdAt: Date.now(), consumed: false, kind: 'library',
        libraryRevisionBefore: before.revision, libraryRevisionAfter: result.revision, items: added,
      });
      const revision = getNetwork().revision;
      if (stored) { stored.status = 'applied'; stored.appliedAt = Date.now(); stored.appliedRevision = revision; stored.undoToken = undoToken; persist(); }
      return {
        applied: true, kind: 'library', proposalId: plan.id, planId: plan.id, mode: plan.mode, intent: plan.intent?.id ?? null,
        revision, libraryRevision: result.revision, undoToken,
        undo: { token: undoToken, available: true, strategy: 'delete-library-drafts', libraryRevision: result.revision },
        result: { imported: added, count: added.length, libraryRevision: result.revision },
        message: `Saved ${added.length} draft librar${added.length === 1 ? 'y item' : 'y items'} at library revision ${result.revision}. Revision ${revision} of the network is unchanged.`,
      };
    }

    // ---- Network proposal ------------------------------------------------------
    if (ops.every(o => o.type === 'episode.save' || o.type === 'episode.remove')) {
      if (!ops.length || ops.length > 100) throw httpError(400, 'A proposal needs 1–100 operations.', 'invalid_plan');
      const beforeState = new Map();
      for (const op of ops) {
        const id = op.type === 'episode.save' ? op.episode.id : op.episodeId;
        if (!beforeState.has(id)) beforeState.set(id, current.episodes.find(e => e.id === id) ? clone(current.episodes.find(e => e.id === id)) : null);
      }
      // Explicit lock pre-check with the Director's stricter track view (includes line.direction/soundCues).
      const locks = getLocks().filter(l => l.kind === 'episode');
      for (const op of ops) {
        if (op.type !== 'episode.save') continue;
        const id = op.episode.id, prev = current.episodes.find(e => e.id === id);
        if (!prev) continue;
        for (const lock of locks.filter(l => l.id === id)) {
          const keys = lock.track === 'all' ? ['cast', 'dialogue', 'camera', 'acting', 'sound', 'graphics', 'timing', 'set'] : [lock.track];
          for (const key of keys) {
            const changed = JSON.stringify(trackValue(prev, key)) !== JSON.stringify(trackValue(op.episode, key));
            if (changed) throw httpError(409, `${prev.title || prev.id}: ${lock.track} locked`, 'locked');
          }
        }
      }
      const txOps = ops.map(op => op.type === 'episode.save' ? { type: 'episode.save', episode: clone(op.episode) } : { type: 'episode.remove', episodeId: op.episodeId });
      const next = change({ revision: current.revision, operations: txOps }, effective, auth.actor);
      const undoToken = randomUUID();
      const episodes = [...beforeState.entries()].map(([id, previous]) => ({ id, created: previous === null, previous }));
      const touched = ops.map(op => op.type === 'episode.save' ? op.episode.id : op.episodeId);
      stashUndo({
        undoToken, planId: plan.id, mode: plan.mode, intent: plan.intent?.id ?? null, label: plan.summary || 'Director edit',
        actor: auth.actor, createdAt: Date.now(), consumed: false, kind: 'network',
        networkRevisionBefore: current.revision, networkRevisionAfter: next.revision,
        episodes: episodes.filter(e => touched.includes(e.id)),
      });
      if (stored) { stored.status = 'applied'; stored.appliedAt = Date.now(); stored.appliedRevision = next.revision; stored.undoToken = undoToken; persist(); }
      const created = episodes.filter(e => e.created).map(e => e.id);
      const updated = episodes.filter(e => !e.created).map(e => e.id);
      return {
        applied: true, kind: 'network', proposalId: plan.id, planId: plan.id, mode: plan.mode, intent: plan.intent?.id ?? null,
        revision: next.revision, libraryRevision: plan.libraryRevision ?? librarySnapshot()?.revision ?? null, undoToken,
        undo: { token: undoToken, available: true, strategy: created.length ? 'remove-created-episode' : 'restore-episode-snapshot', revision: next.revision },
        result: { created, updated, changes: plan.changes?.length ?? 0 },
        message: created.length
          ? `Created episode ${created.join(', ')} at revision ${next.revision}. Undo removes it.`
          : `Applied ${plan.changes?.length ?? 0} change${(plan.changes?.length ?? 0) === 1 ? '' : 's'} at revision ${next.revision}. Undo restores the previous episode snapshot.`,
      };
    }

    // ---- Autopilot handoff -----------------------------------------------------
    if (planMode.id === 'autopilot' && ops.length === 1) {
      const op = ops[0];
      const networkBefore = getNetwork();
      if (op.type === 'showrunner.start') {
        if (typeof deps.runShowrunner !== 'function') throw httpError(503, 'Showrunner engine is unavailable.', 'engine_unavailable');
        if (isObj(op.policy?.provider) && op.policy.provider.kind && op.policy.provider.kind !== 'mock') throw httpError(403, 'Director autopilot handoffs only run the deterministic mock showrunner; real providers are never authorized here.', 'paid_provider_blocked');
        const policy = sanitizeShowrunnerPolicy(op.policy);
        let prod;
        try { prod = await deps.runShowrunner({ brief: String(op.brief || ''), policy }); }
        catch (error) {
          throw Object.assign(error, { status: error.status || (error.code === 'approval_required' ? 409 : error.code === 'budget_exhausted' ? 409 : 502) });
        }
        const networkAfter = getNetwork();
        const createdId = prod?.episode?.id;
        const existedBefore = createdId ? networkBefore.episodes.some(e => e.id === createdId) : false;
        const changed = networkAfter.revision !== networkBefore.revision && createdId && networkAfter.episodes.some(e => e.id === createdId);
        const undoToken = randomUUID();
        if (changed) {
          stashUndo({
            undoToken, planId: plan.id, mode: plan.mode, intent: 'autopilot.handoff', label: plan.summary || 'Showrunner handoff',
            actor: auth.actor, createdAt: Date.now(), consumed: false, kind: 'network',
            networkRevisionBefore: networkBefore.revision, networkRevisionAfter: networkAfter.revision,
            episodes: [{ id: createdId, created: !existedBefore, previous: existedBefore ? clone(networkBefore.episodes.find(e => e.id === createdId)) : null }],
          });
        } else {
          stashUndo({ undoToken, planId: plan.id, mode: plan.mode, intent: 'autopilot.handoff', label: plan.summary || 'Showrunner handoff', actor: auth.actor, createdAt: Date.now(), consumed: false, kind: 'handoff', reason: 'The showrunner did not change the network; nothing to undo.' });
        }
        if (stored) { stored.status = 'applied'; stored.appliedAt = Date.now(); stored.appliedRevision = networkAfter.revision; stored.undoToken = undoToken; persist(); }
        return {
          applied: true, kind: 'handoff', engine: 'showrunner', proposalId: plan.id, planId: plan.id, mode: plan.mode, intent: 'autopilot.handoff',
          revision: networkAfter.revision, libraryRevision: plan.libraryRevision ?? librarySnapshot()?.revision ?? null, undoToken,
          undo: { token: undoToken, available: !!changed, strategy: changed ? 'remove-created-episode' : 'none', revision: networkAfter.revision },
          result: {
            productionId: prod.id, status: prod.status, episodeId: createdId ?? null, episodeTitle: prod.episode?.title ?? null,
            stages: (prod.stages || []).map(s => ({ id: s.id, status: s.status })), usage: prod.usage,
            provider: prod.policy?.provider?.kind || 'mock',
            saved: !!prod.artifacts?.['publish.schedule']?.episode?.saved,
            scheduled: !!prod.artifacts?.['publish.schedule']?.station?.scheduled,
          },
          message: `Showrunner handoff finished (${prod.status}) at revision ${networkAfter.revision}: episode ${createdId ?? '(none)'} created with the mock provider, $0 cost. Undo removes the new episode.`,
        };
      }
      if (op.type === 'factory.queue') {
        if (typeof deps.queueFactory !== 'function') throw httpError(503, 'Factory is unavailable.', 'engine_unavailable');
        const job = deps.queueFactory(op.stationId, op.episodeId);
        const undoToken = randomUUID();
        stashUndo({ undoToken, planId: plan.id, mode: plan.mode, intent: 'autopilot.handoff', label: plan.summary || 'Factory handoff', actor: auth.actor, createdAt: Date.now(), consumed: false, kind: 'handoff', reason: 'Factory jobs are asynchronous. Cancel the job in Control → Automation instead of undoing.' });
        if (stored) { stored.status = 'applied'; stored.appliedAt = Date.now(); stored.appliedRevision = current.revision; stored.undoToken = undoToken; persist(); }
        return {
          applied: true, kind: 'handoff', engine: 'factory', proposalId: plan.id, planId: plan.id, mode: plan.mode, intent: 'autopilot.handoff',
          revision: current.revision, undoToken, undo: { token: undoToken, available: false, strategy: 'none', reason: 'Asynchronous Factory job; cancel in Control.' },
          result: { job: { id: job.id, stationId: job.stationId, episodeId: job.episodeId, status: job.status } },
          message: `Factory job ${job.id} queued for episode ${job.episodeId}. Rendering continues asynchronously; cancel it in Control → Automation.`,
        };
      }
      if (op.type === 'autopilot.start') {
        if (typeof deps.autopilotStart !== 'function') throw httpError(503, 'Season autopilot is unavailable.', 'engine_unavailable');
        const request = { ...clone(op.request), revision: current.revision };
        if (request.templateId && request.stationId) {
          const template = current.episodes.find(e => e.id === request.templateId);
          const station = current.stations.find(s => s.id === request.stationId && s.enabled);
          if (!template || !station) {
            const stationExists = !!(station ?? current.stations.find(s => s.id === request.stationId && s.enabled));
            throw httpError(409, !stationExists ? 'No enabled station is available for this season handoff.' : !template ? `Unknown template episode: ${request.templateId}` : 'Station unavailable', 'stale_handoff');
          }
        }
        const response = await deps.autopilotStart(request);
        if (!response || response.status >= 400) throw httpError(response?.status || 502, response?.data?.error || 'Season autopilot could not start.', 'handoff_failed');
        const undoToken = randomUUID();
        stashUndo({ undoToken, planId: plan.id, mode: plan.mode, intent: 'autopilot.handoff', label: plan.summary || 'Season autopilot handoff', actor: auth.actor, createdAt: Date.now(), consumed: false, kind: 'handoff', reason: 'Season autopilot runs asynchronously. Cancel the season in Control → Autopilot instead of undoing.' });
        if (stored) { stored.status = 'applied'; stored.appliedAt = Date.now(); stored.appliedRevision = current.revision; stored.undoToken = undoToken; persist(); }
        const run = response.data;
        return {
          applied: true, kind: 'handoff', engine: 'autopilot', proposalId: plan.id, planId: plan.id, mode: plan.mode, intent: 'autopilot.handoff',
          revision: getNetwork().revision, undoToken, undo: { token: undoToken, available: false, strategy: 'none', reason: 'Asynchronous season autopilot; cancel in Control → Autopilot.' },
          result: { runId: run.id ?? null, status: run.status ?? null, plan: run.plan ?? null, stationId: run.stationId ?? null, items: (run.items || []).length, maxAttempts: run.maxAttempts ?? null },
          message: `Season autopilot started (${run.id ?? 'run'}): ${(run.items || []).length} episode(s) queued. Rendering continues asynchronously; cancel it in Control → Autopilot.`,
        };
      }
    }
    throw httpError(400, 'Proposal mixes operations that cannot be committed together. Plan again.', 'mixed_operations');
  }

  async function undo(body, auth) {
    const token = body.undoToken ?? body.token;
    if (!token || typeof token !== 'string') throw httpError(400, 'Supply undoToken.', 'undo_token_required');
    const record = store.undo.find(u => u.undoToken === token);
    if (!record) throw httpError(404, 'Unknown undo token.', 'unknown_undo');
    if (record.consumed) throw httpError(409, 'This undo token was already used.', 'already_undone');
    const current = getNetwork();
    let effective = auth.scopes;
    if (body.allowedScopes !== undefined) {
      if (!Array.isArray(body.allowedScopes)) throw httpError(400, 'allowedScopes must be an array.', 'invalid_allowed_scopes');
      effective = effective.filter(s => body.allowedScopes.includes(s));
    }
    if (record.kind === 'network') {
      if (!effective.includes('edit')) throw httpError(403, 'Requires edit permission.', 'insufficient_scope');
      const expected = body.expectedRevision ?? body.revision;
      if (expected !== undefined && expected !== record.networkRevisionAfter) throw httpError(409, `Expected revision ${expected} does not match the applied revision ${record.networkRevisionAfter}.`, 'stale_revision');
      if (current.revision !== record.networkRevisionAfter) throw httpError(409, `Network changed since this proposal was applied (now revision ${current.revision}; applied revision ${record.networkRevisionAfter}). Reconcile before undo.`, 'stale_revision');
      const ops = [], restored = [], removed = [];
      for (const entry of record.episodes) {
        if (entry.created) {
          if (!current.episodes.some(e => e.id === entry.id)) throw httpError(409, `Episode ${entry.id} was already removed.`, 'stale_undo');
          ops.push({ type: 'episode.remove', episodeId: entry.id });
          removed.push(entry.id);
        } else {
          const cur = current.episodes.find(e => e.id === entry.id);
          if (!cur) throw httpError(409, `Episode ${entry.id} no longer exists; its previous snapshot cannot be restored over a missing episode.`, 'conflict');
          if (!isObj(entry.previous)) throw httpError(409, 'Missing snapshot for undo.', 'stale_undo');
          if (JSON.stringify(cur.editorial) !== JSON.stringify(entry.previous.editorial) && !effective.includes('editorial')) throw httpError(403, 'Requires editorial permission to restore editorial policy.', 'insufficient_scope');
          ops.push({ type: 'episode.save', episode: clone(entry.previous) });
          restored.push(entry.id);
        }
      }
      if (!ops.length) throw httpError(409, 'Nothing to undo.', 'stale_undo');
      const next = change({ revision: current.revision, operations: ops }, effective, auth.actor);
      record.consumed = true; record.undoneAt = Date.now(); record.undoRevision = next.revision; persist();
      return {
        undone: true, kind: 'network', undoToken: token, proposalId: record.planId, revision: next.revision, restored, removed,
        networkRevision: next.revision, message: `Undone at revision ${next.revision}${removed.length ? ` (removed ${removed.join(', ')})` : ''}${restored.length ? ` (restored ${restored.join(', ')})` : ''}.`,
      };
    }
    if (record.kind === 'library') {
      if (!effective.includes('edit')) throw httpError(403, 'Requires edit permission.', 'insufficient_scope');
      if (typeof deps.library !== 'function') throw httpError(503, 'Creative library unavailable.', 'library_unavailable');
      const snap = deps.library(new URLSearchParams('status=all&limit=1'));
      const expectedLib = body.expectedLibraryRevision ?? body.libraryRevision;
      if (expectedLib !== undefined && expectedLib !== record.libraryRevisionAfter) throw httpError(409, `Expected library revision ${expectedLib} does not match the applied library revision ${record.libraryRevisionAfter}.`, 'stale_library_revision');
      if (snap.revision !== record.libraryRevisionAfter) throw httpError(409, `Library changed since this proposal was applied (now revision ${snap.revision}; applied ${record.libraryRevisionAfter}). Reconcile before undo.`, 'stale_library_revision');
      const deleted = [], deprecated = [], skipped = [];
      for (const ref of record.items) {
        const currentLib = deps.library(new URLSearchParams({ id: ref.id, version: ref.version, status: 'all' }));
        const row = currentLib.items.find(i => i.id === ref.id && i.version === ref.version);
        if (!row) { skipped.push({ ...ref, reason: 'missing' }); continue; }
        const latest = deps.library(new URLSearchParams('status=all&limit=1')).revision;
        if (['draft', 'review'].includes(row.status)) {
          deps.library(new URLSearchParams('status=all&limit=1'), { revision: latest, action: 'delete', id: ref.id, version: ref.version }, effective);
          deleted.push(ref);
        } else if (row.status === 'published') {
          deps.library(new URLSearchParams('status=all&limit=1'), { revision: latest, action: 'deprecate', id: ref.id, version: ref.version }, effective);
          deprecated.push({ ...ref, note: 'Published items are immutable, so undo deprecated this version instead of deleting it.' });
        } else skipped.push({ ...ref, reason: `already ${row.status}` });
      }
      const after = deps.library(new URLSearchParams('status=all&limit=1'));
      record.consumed = true; record.undoneAt = Date.now(); record.undoRevision = after.revision; persist();
      return {
        undone: true, kind: 'library', undoToken: token, proposalId: record.planId, revision: current.revision, libraryRevision: after.revision,
        deleted, deprecated, skipped,
        message: `Library undo complete at library revision ${after.revision}: deleted ${deleted.length} draft(s)${deprecated.length ? `, deprecated ${deprecated.length} published item(s)` : ''}${skipped.length ? `, skipped ${skipped.length}` : ''}.`,
      };
    }
    throw httpError(409, record.reason || 'This handoff cannot be undone. Cancel asynchronous work in Control.', 'not_reversible');
  }

  async function handler(req, res, url, body, context = {}) {
    const reply = (data, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      res.end(JSON.stringify(data));
      return true;
    };
    try {
      if (context.viewer) return reply({ error: 'Director routes are not available on the viewer listener.' }, 403);
      const p = url.pathname, method = req.method;
      const auth = {
        actor: context.agent ? 'agent' : 'operator',
        operator: !!context.operator,
        agent: !!context.agent,
        scopes: Array.isArray(context.scopes) ? context.scopes : [],
      };
      if (method === 'GET') {
        if (p === '/api/director/modes') return reply(modesPayload());
        if (p === '/api/director/capabilities') return reply(capabilitiesMatrix());
        if (p === '/api/director/proposals') return reply({ revision: getNetwork().revision, proposals: store.proposals.map(proposalSummary), undo: store.undo.map(({ episodes, ...u }) => ({ undoToken: u.undoToken, planId: u.planId, kind: u.kind, mode: u.mode, intent: u.intent, label: u.label, consumed: u.consumed, createdAt: u.createdAt, networkRevisionAfter: u.networkRevisionAfter ?? null, libraryRevisionAfter: u.libraryRevisionAfter ?? null })) });
        return reply({ error: 'Unknown director route' }, 404);
      }
      if (method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
      if (!isObj(body)) return reply({ error: 'Expected JSON object', code: 'bad_request' }, 400);
      if (p === '/api/director/plan') return reply(await plan(body, auth));
      if (p === '/api/director/apply') return reply(await apply(body, auth));
      if (p === '/api/director/undo') return reply(await undo(body, auth));
      return reply({ error: 'Unknown director route' }, 404);
    } catch (error) {
      const payload = { error: String(error.message || error), code: error.code ?? null };
      if (error.plan) payload.plan = error.plan;
      return reply(payload, error.status || 400);
    }
  }
  handler.plan = plan;
  handler.apply = apply;
  handler.undo = undo;
  handler.reset = () => { store = { version: STORE_VERSION, proposals: [], undo: [] }; persist(); };
  handler.summary = () => ({ proposals: store.proposals.map(proposalSummary), undo: store.undo.map(u => ({ undoToken: u.undoToken, planId: u.planId, kind: u.kind, consumed: u.consumed })) });
  handler.close = () => {};
  return handler;
}
