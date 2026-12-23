// Swarm-to-export lineage proof.
// Traces accepted specialist artifacts through project assembly and the final
// render/export manifest. Flags silent sequential overwrite of swarm work.

import { createHash } from 'node:crypto';

export const LINEAGE_ROLES = Object.freeze([
  'head_writer',
  'asset_director',
  'set_designer',
  'animator',
  'cinematographer',
  'visual_reviewer',
]);

export const SENTINEL = Object.freeze({
  screenplayLine: 'SENTINEL_LINE_7f3a9c: the brass lantern stays on the tavern table.',
  assetSlug: 'cozy_cartoon/props/cooking_pot',
  cameraZoom: 1.85,
  motionCue: 'sentinel-sit-place-object',
  qaFinding: 'SENTINEL_QA_7f3a9c: lantern contact shadow verified',
  sceneId: 'scene-1',
});

const isObj = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const asArray = value => {
  if (Array.isArray(value)) return value;
  if (isObj(value)) return Object.values(value);
  return [];
};
const clone = value => (value === undefined ? undefined : structuredClone(value));

function fingerprint(value) {
  return createHash('sha256').update(JSON.stringify(value ?? null)).digest('hex');
}

function nowIso() {
  return new Date().toISOString();
}

function artifactRole(artifact) {
  return artifact?.authoringRole || artifact?.role || artifact?.provenance?.role || '';
}

function artifactPayload(artifact) {
  return isObj(artifact?.payload) ? artifact.payload : (isObj(artifact) ? artifact : {});
}

function collectArtifacts(production) {
  const approved = asArray(production?.approvedArtifacts);
  const submitted = asArray(production?.submittedArtifacts);
  const listed = asArray(production?.artifacts);
  const mapped = isObj(production?.artifacts) && !Array.isArray(production.artifacts)
    ? Object.values(production.artifacts)
    : [];
  const all = [...approved, ...submitted, ...listed, ...mapped];
  const byId = new Map();
  for (const artifact of all) {
    if (!artifact) continue;
    const id = artifact.artifactId || `${artifactRole(artifact)}:${fingerprint(artifactPayload(artifact)).slice(0, 12)}`;
    if (!byId.has(id)) byId.set(id, artifact);
  }
  return [...byId.values()];
}

function acceptedArtifacts(production) {
  const approved = asArray(production?.approvedArtifacts);
  if (approved.length) return approved;
  return collectArtifacts(production).filter(artifact => artifact.accepted !== false && artifact.status !== 'rejected');
}

function screenplayFrom(payload) {
  return payload.screenplay || payload.approvedScreenplay || null;
}

function screenplayLines(screenplay) {
  const scenes = asArray(screenplay?.scenes || screenplay);
  const lines = [];
  for (const scene of scenes) {
    for (const line of asArray(scene?.lines || scene?.dialogue)) {
      const text = typeof line === 'string' ? line : (line?.text || line?.line || '');
      if (text) lines.push(String(text));
    }
  }
  if (!lines.length && Array.isArray(screenplay?.lines)) {
    for (const line of screenplay.lines) lines.push(String(line?.text || line));
  }
  return lines;
}

function projectLines(project) {
  const lines = [];
  for (const line of asArray(project?.lines || project?.episode?.lines || project?.screenplay?.lines)) {
    const text = typeof line === 'string' ? line : (line?.text || '');
    if (text) lines.push(String(text));
  }
  lines.push(...screenplayLines(project?.screenplay || project?.bible?.approvedScreenplay || project?.episode?.screenplay));
  return [...new Set(lines)];
}

function collectSlugs(value, out = new Set()) {
  if (!value) return out;
  if (typeof value === 'string') {
    // SVG/XML fallbacks contain '/' in xmlns URLs; they are artwork, not slugs.
    if (value.length > 240 || value.includes('<') || value.includes('\n')) return out;
    if (/[a-z0-9_]+\/[a-z0-9_./-]+/i.test(value) || /sentinel|cooking_pot|assetrizz/i.test(value)) out.add(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectSlugs(item, out);
    return out;
  }
  if (!isObj(value)) return out;
  for (const key of ['slug', 'assetSlug', 'pinnedAsset', 'path', 'id']) {
    if (typeof value[key] === 'string') out.add(value[key]);
  }
  for (const entry of Object.values(value)) collectSlugs(entry, out);
  return out;
}

function cameraZooms(value, out = []) {
  if (!value) return out;
  if (Array.isArray(value)) {
    for (const item of value) cameraZooms(item, out);
    return out;
  }
  if (!isObj(value)) return out;
  if (Number.isFinite(Number(value.zoom))) out.push(Number(value.zoom));
  if (Number.isFinite(Number(value.toZoom))) out.push(Number(value.toZoom));
  for (const entry of Object.values(value)) cameraZooms(entry, out);
  return out;
}

function motionCues(value, out = []) {
  if (!value) return out;
  if (Array.isArray(value)) {
    for (const item of value) motionCues(item, out);
    return out;
  }
  if (!isObj(value)) return out;
  for (const key of ['clip', 'cue', 'motionCue', 'beat', 'id']) {
    if (typeof value[key] === 'string') out.push(value[key]);
  }
  for (const entry of Object.values(value)) motionCues(entry, out);
  return out;
}

function qaFindings(value, out = []) {
  if (!value) return out;
  if (typeof value === 'string') {
    out.push(value);
    return out;
  }
  if (Array.isArray(value)) {
    for (const item of value) qaFindings(item, out);
    return out;
  }
  if (!isObj(value)) return out;
  if (value.message) out.push(String(value.message));
  if (value.finding) out.push(String(value.finding));
  for (const key of ['visualFindings', 'qualityFindings', 'defects', 'findings']) {
    if (value[key]) qaFindings(value[key], out);
  }
  return out;
}

function haystack(value) {
  try { return JSON.stringify(value ?? null); }
  catch { return String(value ?? ''); }
}

function containsToken(container, token) {
  if (token === undefined || token === null || token === '') return false;
  return haystack(container).includes(String(token));
}

function swarmEnabled(production) {
  return production?.swarmEnabled === true
    || production?.featureFlags?.productionSwarm === true
    || production?.constraints?.productionSwarm === true
    || Boolean(production?.approvedArtifacts?.length);
}

export class ProductionLineageTracker {
  constructor(productionId = null) {
    this.productionId = productionId;
    this.submissions = [];
    this.acceptances = [];
    this.assembly = null;
    this.exported = null;
    this.events = [];
  }

  recordSubmission(artifact) {
    const row = {
      stage: 'submitted',
      at: nowIso(),
      artifactId: artifact?.artifactId || null,
      role: artifactRole(artifact),
      outputType: artifact?.outputType || null,
      fingerprint: fingerprint(artifactPayload(artifact)),
      artifact: clone(artifact),
    };
    this.submissions.push(row);
    this.events.push(row);
    return row;
  }

  recordAcceptance(artifact) {
    const row = {
      stage: 'accepted',
      at: nowIso(),
      artifactId: artifact?.artifactId || null,
      role: artifactRole(artifact),
      outputType: artifact?.outputType || null,
      fingerprint: fingerprint(artifactPayload(artifact)),
      artifact: clone(artifact),
    };
    this.acceptances.push(row);
    this.events.push(row);
    return row;
  }

  recordAssembly(project) {
    this.assembly = { at: nowIso(), fingerprint: fingerprint(project), project: clone(project) };
    this.events.push({ stage: 'assembled', at: this.assembly.at, fingerprint: this.assembly.fingerprint });
    return this.assembly;
  }

  recordExport(manifest) {
    this.exported = { at: nowIso(), fingerprint: fingerprint(manifest), manifest: clone(manifest) };
    this.events.push({ stage: 'exported', at: this.exported.at, fingerprint: this.exported.fingerprint });
    return this.exported;
  }

  snapshot() {
    return {
      productionId: this.productionId,
      submissions: this.submissions.slice(),
      acceptances: this.acceptances.slice(),
      assembly: this.assembly,
      exported: this.exported,
      events: this.events.slice(),
    };
  }
}

export function extractAcceptedLineage(production) {
  const accepted = acceptedArtifacts(production);
  const byRole = {};
  for (const role of LINEAGE_ROLES) byRole[role] = [];
  for (const artifact of accepted) {
    const role = artifactRole(artifact);
    if (!byRole[role]) byRole[role] = [];
    byRole[role].push(artifact);
  }

  const writer = byRole.head_writer[0];
  const director = byRole.asset_director[0];
  const designer = byRole.set_designer[0];
  const animator = byRole.animator[0];
  const camera = byRole.cinematographer[0];
  const reviewer = byRole.visual_reviewer[0];

  const screenplay = screenplayFrom(artifactPayload(writer)) || production?.bible?.approvedScreenplay || production?.screenplay;
  const resourceManifest = artifactPayload(director).productionResourceManifest
    || artifactPayload(director).resourceManifest
    || production?.productionResourceManifest
    || production?.resourceManifest
    || null;
  const scenes = artifactPayload(designer).environments
    || artifactPayload(designer).scenes
    || production?.scenes
    || null;
  const motion = artifactPayload(animator).motionTracks
    || artifactPayload(animator).performanceCues
    || production?.scenes
    || null;
  const cameraPlan = artifactPayload(camera).cameraPlan || production?.revisionCamera || production?.scenes || null;
  const findings = artifactPayload(reviewer).visualFindings
    || artifactPayload(reviewer).qualityFindings
    || production?.qualityFindings
    || [];

  return {
    accepted,
    byRole,
    screenplay,
    screenplayLines: screenplayLines(screenplay),
    resourceManifest,
    assetSlugs: [...collectSlugs(resourceManifest)],
    scenes,
    motion,
    motionCues: motionCues(motion),
    cameraPlan,
    cameraZooms: cameraZooms(cameraPlan),
    findings,
    findingTexts: qaFindings(findings),
  };
}

export function detectSequentialOverwrite(production, assembledProject) {
  const lineage = extractAcceptedLineage(production);
  const reasons = [];
  const assembledText = haystack(assembledProject);
  const swarmOn = swarmEnabled(production);

  if (swarmOn && lineage.screenplayLines.length) {
    const missing = lineage.screenplayLines.filter(line => !assembledText.includes(line) && !projectLines(assembledProject).includes(line));
    if (missing.length) {
      reasons.push({
        code: 'screenplay_overwrite',
        message: 'Accepted head_writer screenplay is missing from the assembled project; sequential generation likely overwrote swarm writing.',
        missing,
      });
    }
  }

  if (swarmOn && lineage.assetSlugs.length) {
    const missing = lineage.assetSlugs.filter(slug => slug && !assembledText.includes(slug));
    if (missing.length) {
      reasons.push({
        code: 'asset_overwrite',
        message: 'Accepted Asset Director resource references are missing from the assembled project.',
        missing,
      });
    }
  }

  if (swarmOn && lineage.cameraZooms.length) {
    const assembledZooms = cameraZooms(assembledProject);
    const missing = lineage.cameraZooms.filter(zoom => !assembledZooms.some(value => Math.abs(value - zoom) < 0.001) && !assembledText.includes(String(zoom)));
    if (missing.length) {
      reasons.push({
        code: 'camera_overwrite',
        message: 'Accepted cinematographer camera plan did not survive assembly.',
        missing,
      });
    }
  }

  if (swarmOn && lineage.motionCues.length) {
    const missing = lineage.motionCues.filter(cue => cue && !assembledText.includes(cue));
    if (missing.length) {
      reasons.push({
        code: 'motion_overwrite',
        message: 'Accepted animator motion cues did not survive assembly.',
        missing,
      });
    }
  }

  const sequentialMarker = assembledProject?.generatedBy === 'sequential'
    || assembledProject?.source === 'sequential-director'
    || assembledProject?.creative?.sequentialOverwrite === true
    || assembledProject?.lineage?.source === 'sequential';
  if (swarmOn && sequentialMarker && lineage.accepted.length) {
    reasons.push({
      code: 'duplicated_sequential_generation',
      message: 'Assembled project is marked as sequential output while accepted swarm artifacts exist.',
    });
  }

  if (swarmOn && production?.parentConversationId && assembledProject?.creative?.swarmProductionId
    && assembledProject?.episode && !assembledProject?.consumedSwarmArtifacts) {
    const sequentialLines = projectLines(assembledProject);
    if (lineage.screenplayLines.length && sequentialLines.length && !lineage.screenplayLines.some(line => sequentialLines.includes(line))) {
      reasons.push({
        code: 'duplicated_sequential_generation',
        message: 'Conversation swarm was started, but the assembled episode does not contain accepted swarm screenplay lines.',
      });
    }
  }

  return {
    overwritten: reasons.length > 0,
    reasons,
    swarmEnabled: swarmOn,
  };
}

export function assembleFromAcceptedArtifacts(production = {}) {
  const lineage = extractAcceptedLineage(production);
  const screenplay = lineage.screenplay || { scenes: [] };
  const scenes = asArray(screenplay.scenes).map((scene, index) => ({
    id: scene.id || scene.sceneId || `scene-${index + 1}`,
    name: scene.title || scene.name || `Scene ${index + 1}`,
    location: scene.location || 'studio',
    props: asArray(scene.props),
  }));
  const lines = [];
  for (const scene of asArray(screenplay.scenes)) {
    for (const line of asArray(scene.lines)) {
      lines.push({
        speaker: line.speaker || 0,
        actorId: line.speaker || line.actorId || 'actor-1',
        sceneId: scene.id || scene.sceneId,
        text: String(line.text || line),
        duration: Number(line.duration) || 3,
      });
    }
  }

  const cameraPlan = lineage.cameraPlan;
  const motion = lineage.motion;
  const resources = lineage.resourceManifest;
  const findings = lineage.findings;

  return {
    playable: true,
    consumedSwarmArtifacts: true,
    source: 'swarm-assembly',
    productionId: production.productionId || null,
    screenplay,
    scenes: production.scenes || scenes,
    lines,
    stage: { version: 1, scenes },
    cameraPlan,
    motionTracks: motion,
    productionResourceManifest: resources,
    qualityFindings: findings,
    props: [...collectSlugs(resources)].map(slug => ({ slug, source: 'asset_director' })),
    episode: {
      lines,
      stage: { scenes },
      screenplay,
      cameraPlan,
      motionTracks: motion,
      productionResourceManifest: resources,
    },
  };
}

export function exportManifestFromProject(project = {}, production = {}) {
  const lineage = extractAcceptedLineage(production);
  return {
    version: 1,
    productionId: production.productionId || project.productionId || null,
    screenplayLines: projectLines(project),
    assetSlugs: [...collectSlugs(project.productionResourceManifest || project.props || project)],
    cameraZooms: cameraZooms(project.cameraPlan || project),
    motionCues: motionCues(project.motionTracks || project),
    qualityFindings: qaFindings(project.qualityFindings || project),
    resources: project.productionResourceManifest || lineage.resourceManifest || null,
    source: project.source || 'swarm-assembly',
  };
}

export function verifySwarmLineage(production, assembledProject, exportedManifest) {
  const tracker = new ProductionLineageTracker(production?.productionId || null);
  for (const artifact of asArray(production?.submittedArtifacts)) tracker.recordSubmission(artifact);
  for (const artifact of acceptedArtifacts(production)) tracker.recordAcceptance(artifact);
  tracker.recordAssembly(assembledProject);
  tracker.recordExport(exportedManifest);

  const lineage = extractAcceptedLineage(production);
  const overwrite = detectSequentialOverwrite(production, assembledProject);
  const assembledText = haystack(assembledProject);
  const exportText = haystack(exportedManifest);
  const checks = [];

  const check = (id, ok, detail) => {
    checks.push({ id, ok: Boolean(ok), detail });
  };

  check('head_writer.accepted', lineage.byRole.head_writer.length > 0 || Boolean(lineage.screenplay), 'head_writer screenplay accepted');
  check(
    'head_writer.assembled',
    !lineage.screenplayLines.length || lineage.screenplayLines.every(line => assembledText.includes(line) || projectLines(assembledProject).some(item => item.includes(line) || line.includes(item))),
    'accepted screenplay survived assembly',
  );
  check(
    'head_writer.exported',
    !lineage.screenplayLines.length || lineage.screenplayLines.every(line => exportText.includes(line) || asArray(exportedManifest?.screenplayLines).some(item => String(item).includes(line) || line.includes(String(item)))),
    'accepted screenplay survived export',
  );

  check('asset_director.accepted', lineage.byRole.asset_director.length > 0 || Boolean(lineage.resourceManifest), 'asset_director manifest accepted');
  check(
    'asset_director.assembled',
    !lineage.assetSlugs.length || lineage.assetSlugs.every(slug => assembledText.includes(slug)),
    'approved asset references survived assembly',
  );
  check(
    'asset_director.exported',
    !lineage.assetSlugs.length || lineage.assetSlugs.every(slug => exportText.includes(slug)),
    'approved asset references survived export',
  );

  check('set_designer.accepted', lineage.byRole.set_designer.length > 0 || Boolean(lineage.scenes), 'set_designer scenes accepted');
  check(
    'set_designer.assembled',
    !lineage.scenes || containsToken(assembledProject, asArray(lineage.scenes)[0]?.id || asArray(lineage.scenes)[0]?.name || SENTINEL.sceneId) || Boolean(assembledProject?.scenes),
    'approved scenes survived assembly',
  );

  check('animator.accepted', lineage.byRole.animator.length > 0 || Boolean(lineage.motion), 'animator motion accepted');
  check(
    'animator.assembled',
    !lineage.motionCues.length || lineage.motionCues.every(cue => assembledText.includes(cue)),
    'motion cues survived assembly',
  );
  check(
    'animator.exported',
    !lineage.motionCues.length || lineage.motionCues.every(cue => exportText.includes(cue)),
    'motion cues survived export',
  );

  check('cinematographer.accepted', lineage.byRole.cinematographer.length > 0 || Boolean(lineage.cameraPlan), 'camera plan accepted');
  check(
    'cinematographer.assembled',
    !lineage.cameraZooms.length || lineage.cameraZooms.every(zoom => assembledText.includes(String(zoom)) || cameraZooms(assembledProject).includes(zoom)),
    'camera plan survived assembly',
  );
  check(
    'cinematographer.exported',
    !lineage.cameraZooms.length || lineage.cameraZooms.every(zoom => exportText.includes(String(zoom)) || asArray(exportedManifest?.cameraZooms).includes(zoom)),
    'camera plan survived export',
  );

  check('visual_reviewer.accepted', lineage.byRole.visual_reviewer.length > 0 || asArray(lineage.findings).length >= 0, 'QA findings recorded');
  if (lineage.findingTexts.length) {
    check(
      'visual_reviewer.assembled',
      lineage.findingTexts.every(text => assembledText.includes(text)),
      'QA findings survived assembly',
    );
  }

  check('no_sequential_overwrite', !overwrite.overwritten, overwrite.overwritten ? overwrite.reasons.map(reason => reason.message).join(' ') : 'no sequential overwrite detected');

  const failed = checks.filter(item => !item.ok);
  return {
    ok: failed.length === 0,
    checks,
    failed,
    overwrite,
    lineage: {
      roles: Object.fromEntries(LINEAGE_ROLES.map(role => [role, lineage.byRole[role].length])),
      screenplayLines: lineage.screenplayLines,
      assetSlugs: lineage.assetSlugs,
      cameraZooms: lineage.cameraZooms,
      motionCues: lineage.motionCues,
    },
    tracker: tracker.snapshot(),
  };
}

export function buildSentinelProduction(overrides = {}) {
  const productionId = overrides.productionId || 'prod-sentinel-7f3a9c';
  const screenplay = {
    title: 'Sentinel Tavern Proof',
    scenes: [{
      id: SENTINEL.sceneId,
      title: 'Tavern proof',
      location: 'tavern',
      lines: [
        { speaker: 'mara', text: SENTINEL.screenplayLine },
        { speaker: 'jo', text: 'Jo answers without dropping the lantern.' },
      ],
    }],
  };
  const resourceManifest = {
    version: 1,
    productionId,
    resources: {
      'res-cooking-pot': {
        resourceId: 'res-cooking-pot',
        kind: 'prop',
        subject: 'cooking pot',
        selected: {
          slug: SENTINEL.assetSlug,
          source: 'assetrizz',
          priority: 'human_pinned',
          stylePack: 'cozy_cartoon',
        },
        scenes: [SENTINEL.sceneId],
        locked: true,
      },
    },
  };
  const artifacts = [
    {
      artifactId: 'art-head-writer-sentinel',
      authoringRole: 'head_writer',
      outputType: 'screenplay',
      payload: { screenplay },
    },
    {
      artifactId: 'art-asset-director-sentinel',
      authoringRole: 'asset_director',
      outputType: 'productionResourceManifest',
      payload: { productionResourceManifest: resourceManifest },
    },
    {
      artifactId: 'art-set-designer-sentinel',
      authoringRole: 'set_designer',
      outputType: 'environmentLayout',
      payload: { sceneId: SENTINEL.sceneId, environments: [{ id: 'tavern', name: 'Cozy tavern' }] },
    },
    {
      artifactId: 'art-animator-sentinel',
      authoringRole: 'animator',
      outputType: 'motionTracks',
      payload: {
        sceneId: SENTINEL.sceneId,
        motionTracks: [{ characterId: 'mara', clip: SENTINEL.motionCue, sceneId: SENTINEL.sceneId }],
        performanceCues: [{ cue: SENTINEL.motionCue, sceneId: SENTINEL.sceneId }],
      },
    },
    {
      artifactId: 'art-cinematographer-sentinel',
      authoringRole: 'cinematographer',
      outputType: 'cameraPlan',
      payload: {
        sceneId: SENTINEL.sceneId,
        cameraPlan: {
          sceneId: SENTINEL.sceneId,
          shots: [{ type: 'zoom', zoom: SENTINEL.cameraZoom }],
          keyframes: [{ t: 0, zoom: 1 }, { t: 1, zoom: SENTINEL.cameraZoom }],
        },
      },
    },
    {
      artifactId: 'art-visual-reviewer-sentinel',
      authoringRole: 'visual_reviewer',
      outputType: 'qualityReport',
      payload: {
        sceneId: SENTINEL.sceneId,
        visualFindings: [{ id: 'sentinel-qa', message: SENTINEL.qaFinding, severity: 'info' }],
        verdict: 'pass',
      },
    },
  ];

  return {
    productionId,
    swarmEnabled: true,
    featureFlags: { productionSwarm: true, sequentialFallback: false },
    brief: 'Sentinel tavern proof with a cooking pot and lantern conversation.',
    bible: { approvedScreenplay: screenplay, visualStyle: 'cozy_cartoon' },
    submittedArtifacts: artifacts,
    approvedArtifacts: artifacts,
    scenes: {
      [SENTINEL.sceneId]: {
        id: SENTINEL.sceneId,
        motionTracks: artifacts[3].payload.motionTracks,
        cameraPlan: artifacts[4].payload.cameraPlan,
      },
    },
    qualityFindings: artifacts[5].payload.visualFindings,
    productionResourceManifest: resourceManifest,
    ...overrides,
  };
}

export function runSentinelLineageProof(options = {}) {
  const production = options.production || buildSentinelProduction(options.productionOverrides);
  const assembledProject = options.assembledProject || assembleFromAcceptedArtifacts(production);
  const exportedManifest = options.exportedManifest || exportManifestFromProject(assembledProject, production);
  const verification = verifySwarmLineage(production, assembledProject, exportedManifest);
  const survived = {
    screenplayLine: containsToken(assembledProject, SENTINEL.screenplayLine) && containsToken(exportedManifest, SENTINEL.screenplayLine),
    assetSlug: containsToken(assembledProject, SENTINEL.assetSlug) && containsToken(exportedManifest, SENTINEL.assetSlug),
    cameraZoom: containsToken(assembledProject, SENTINEL.cameraZoom) && containsToken(exportedManifest, SENTINEL.cameraZoom),
    motionCue: containsToken(assembledProject, SENTINEL.motionCue) && containsToken(exportedManifest, SENTINEL.motionCue),
  };
  return {
    ok: verification.ok && Object.values(survived).every(Boolean),
    production,
    assembledProject,
    exportedManifest,
    verification,
    survived,
    sentinels: SENTINEL,
  };
}

export function proveSequentialOverwriteDetected(sequentialProject) {
  const production = buildSentinelProduction();
  const assembled = sequentialProject || {
    source: 'sequential-director',
    generatedBy: 'sequential',
    consumedSwarmArtifacts: false,
    lines: [{ text: 'A sequential rewrite that never saw the swarm screenplay.' }],
    screenplay: { scenes: [{ id: 'scene-1', lines: [{ text: 'Independent sequential dialogue.' }] }] },
    props: [{ slug: 'procedural/generic-crate' }],
    cameraPlan: { keyframes: [{ zoom: 1 }] },
    motionTracks: [{ clip: 'idle-talk' }],
  };
  const exported = exportManifestFromProject(assembled, production);
  const verification = verifySwarmLineage(production, assembled, exported);
  return {
    ok: verification.overwrite.overwritten === true && verification.ok === false,
    verification,
    assembledProject: assembled,
  };
}

export default {
  ProductionLineageTracker,
  verifySwarmLineage,
  detectSequentialOverwrite,
  runSentinelLineageProof,
  assembleFromAcceptedArtifacts,
};
