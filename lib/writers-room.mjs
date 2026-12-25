// Writers' Room review, grounded findings, bounded revision, and regression guards.
// Reviewers judge a full screenplay; they never rubber-stamp and never rewrite
// the episode themselves. Head writer integration stays a separate, verified step.

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const clone = v => (v === undefined ? undefined : structuredClone(v));
const textOf = v => String(v ?? '').replace(/\s+/g, ' ').trim();

export const WRITERS_ROOM_ROLES = Object.freeze([
  'story_editor',
  'dialogue_editor',
  'character_continuity_editor',
  'comedy_writer',
  'genre_specialist',
  'pacing_editor',
  'audience_advocate',
]);

export const REVIEW_SEVERITIES = Object.freeze(['critical', 'major', 'minor']);

export const REVIEWER_CRITERIA = Object.freeze({
  story_editor: Object.freeze({
    title: 'Story Editor',
    focus: 'causality, scene objectives, stakes, and whether each beat earns the next',
    instructions: [
      'Read the entire screenplay and the prior creative decisions before judging any scene.',
      'Flag missing objectives, broken cause-and-effect, dropped setups, and endings that do not pay off the promise.',
      'Do not request a rewrite because a line could be prettier. Demand a repair only when the story logic fails.',
      'Every finding must cite the exact sceneId and turnId or beatId where the break occurs.',
      'If the story holds, return an empty findings list. Never invent a pass stamp.',
    ],
    rejectIf: 'vague notes such as "tighten the story" with no scene or turn reference',
  }),
  dialogue_editor: Object.freeze({
    title: 'Dialogue Editor',
    focus: 'speakable lines, distinct voices, subtext, and protected dialogue',
    instructions: [
      'Judge every spoken turn against the speaker\'s established voice and the scene objective.',
      'Flag on-the-nose exposition, interchangeable voices, echoed lines, and dialogue that narrates visible action.',
      'Never propose changing a line marked protected: true unless the finding is that the protected line was already corrupted.',
      'A wording preference is not a finding. Require a playable problem with audience impact.',
      'Cite sceneId and turnId for every line you challenge.',
    ],
    rejectIf: 'cosmetic synonym swaps or ungrounded "make the dialogue snappier"',
  }),
  character_continuity_editor: Object.freeze({
    title: 'Character Continuity Editor',
    focus: 'stable identity, relationships, knowledge, wardrobe, and props across scenes',
    instructions: [
      'Track what each character knows, wants, wears, and holds from the first scene through the last.',
      'Flag contradictions in name, role, relationship, appearance, or prop possession.',
      'Do not reopen a settled character choice unless the screenplay itself contradicts it.',
      'Cite the earlier establishing turn and the later contradicting turn.',
      'Protected character facts and protected dialogue stay intact.',
    ],
    rejectIf: 'generic "keep characters consistent" without the contradicting turns',
  }),
  comedy_writer: Object.freeze({
    title: 'Comedy Writer',
    focus: 'joke construction, comic premise, escalation, and earned punchlines',
    instructions: [
      'Identify the comic engine of each scene: who wants what, what gets in the way, and where the laugh lands.',
      'Flag explained jokes, repeated punchlines, cruelty without a target, and jokes that ignore the established tone.',
      'Do not demand more jokes in a sincere beat. Repair only jokes that fail to play.',
      'Propose a specific replacement turn, not "be funnier".',
      'Cite the setup turn and the failed punchline turn.',
    ],
    rejectIf: 'requests to add random jokes or rewrite a working button for taste',
  }),
  genre_specialist: Object.freeze({
    title: 'Genre Specialist',
    focus: 'genre promise, obligatory beats, and tonal contract with the brief',
    instructions: [
      'Hold the screenplay to the brief\'s genre and tone, using the actual scenes rather than a synopsis.',
      'Flag missing obligatory beats, tonal breaks, and genre moves that the episode never prepares.',
      'Do not convert the episode into a different genre. Repair the existing promise.',
      'Cite the scene that breaks the contract and the earlier scene that established it.',
      'Minor flavor differences are not findings.',
    ],
    rejectIf: 'genre lectures that never name a scene or turn',
  }),
  pacing_editor: Object.freeze({
    title: 'Pacing Editor',
    focus: 'runtime shape, scene length, late arrivals, and rushed payoffs',
    instructions: [
      'Read scene order, turn counts, and objectives against the target runtime.',
      'Flag scenes that stall, climaxes that arrive without preparation, and endings that dump information.',
      'Do not ask for cuts that remove a setup the later scenes need.',
      'A pacing finding must name the scene and the turn where the drag or rush is audible.',
      'If the episode already moves, return no findings.',
    ],
    rejectIf: 'global notes like "pacing-ok" or "speed it up" with no locus',
  }),
  audience_advocate: Object.freeze({
    title: 'Audience Advocate',
    focus: 'clarity, emotional access, and whether a first-time viewer can follow the episode',
    instructions: [
      'Watch the episode as a first-time viewer who only has the screenplay and prior decisions.',
      'Flag confusing pronouns, unexplained jumps, missing motivation, and payoffs the audience cannot see.',
      'Do not sand down distinctive voices to make them blandly clear.',
      'State the audience impact in concrete viewing terms: what the viewer misses, misreads, or stops caring about.',
      'Cite the exact scene and turn that loses the viewer.',
    ],
    rejectIf: 'taste notes or "the audience might not like it" without a viewing failure',
  }),
});

const VAGUE_PROBLEM = /^(needs work|make it better|improve|tighten|fix pacing|pacing-ok|looks good|lgtm|pass|ok|fine|rewrite|polish)\.?$/i;

export function screenplayScenes(screenplay) {
  if (Array.isArray(screenplay?.scenes)) return screenplay.scenes;
  if (Array.isArray(screenplay)) return screenplay;
  return [];
}

export function turnIdFor(scene, line, index) {
  if (line?.turnId) return String(line.turnId);
  if (line?.id) return String(line.id);
  const sceneId = scene?.id || 'scene';
  return `${sceneId}:turn-${String(index + 1).padStart(2, '0')}`;
}

export function indexScreenplay(screenplay) {
  const scenes = screenplayScenes(screenplay);
  const turns = [];
  for (const scene of scenes) {
    const lines = Array.isArray(scene.lines) ? scene.lines : [];
    lines.forEach((line, index) => {
      turns.push({
        sceneId: scene.id,
        turnId: turnIdFor(scene, line, index),
        beatId: line.beatId || scene.beats?.[index]?.id || null,
        index,
        speaker: line.speaker ?? line.speakerId ?? null,
        text: textOf(line.text ?? line.dialogue ?? ''),
        protected: line.protected === true,
        line,
        scene,
      });
    });
  }
  return {
    scenes,
    turns,
    sceneById: new Map(scenes.map(scene => [scene.id, scene])),
    turnById: new Map(turns.map(turn => [turn.turnId, turn])),
  };
}

function artifactRefOf(finding) {
  const ref = isObj(finding?.artifactRef) ? finding.artifactRef : {};
  return {
    sceneId: textOf(ref.sceneId || finding?.sceneId || ''),
    turnId: textOf(ref.turnId || finding?.turnId || ''),
    beatId: textOf(ref.beatId || finding?.beatId || ''),
  };
}

export function validateReviewFinding(finding, screenplay = null) {
  const errors = [];
  if (!isObj(finding)) {
    return { ok: false, errors: ['finding must be an object'], finding: null };
  }
  const findingId = textOf(finding.findingId || finding.id);
  const reviewerRole = textOf(finding.reviewerRole || finding.role);
  const problem = textOf(finding.problem || finding.message);
  const audienceImpact = textOf(finding.audienceImpact);
  const proposedCorrection = textOf(finding.proposedCorrection || finding.correction);
  const severity = textOf(finding.severity).toLowerCase();
  const confidence = Number(finding.confidence);
  const artifactRef = artifactRefOf(finding);

  if (!findingId) errors.push('missing findingId');
  if (!reviewerRole) errors.push('missing reviewerRole');
  if (!artifactRef.sceneId && !artifactRef.turnId && !artifactRef.beatId) {
    errors.push('artifactRef must include sceneId, turnId, or beatId');
  }
  if (!problem) errors.push('missing problem');
  if (problem && (problem.length < 12 || VAGUE_PROBLEM.test(problem))) {
    errors.push('problem is ungrounded or vague');
  }
  if (!audienceImpact || audienceImpact.length < 8) errors.push('missing audienceImpact');
  if (!proposedCorrection || proposedCorrection.length < 8) errors.push('missing proposedCorrection');
  if (!REVIEW_SEVERITIES.includes(severity)) errors.push('severity must be critical, major, or minor');
  if (!Number.isFinite(confidence) || confidence < 0 || confidence > 1) {
    errors.push('confidence must be a number from 0 to 1');
  }

  if (screenplay && (artifactRef.sceneId || artifactRef.turnId || artifactRef.beatId)) {
    const index = indexScreenplay(screenplay);
    if (artifactRef.sceneId && !index.sceneById.has(artifactRef.sceneId)) {
      errors.push(`artifactRef.sceneId ${artifactRef.sceneId} is not in the screenplay`);
    }
    if (artifactRef.turnId && !index.turnById.has(artifactRef.turnId)) {
      const scene = artifactRef.sceneId ? index.sceneById.get(artifactRef.sceneId) : null;
      const local = scene && (scene.lines || []).some((line, i) => turnIdFor(scene, line, i) === artifactRef.turnId);
      if (!local) errors.push(`artifactRef.turnId ${artifactRef.turnId} is not in the screenplay`);
    }
  }

  if (errors.length) return { ok: false, errors, finding: null };
  return {
    ok: true,
    errors: [],
    finding: {
      findingId,
      reviewerRole,
      artifactRef: {
        sceneId: artifactRef.sceneId || null,
        turnId: artifactRef.turnId || null,
        beatId: artifactRef.beatId || null,
      },
      problem,
      audienceImpact,
      proposedCorrection,
      severity,
      confidence,
    },
  };
}

export function normalizeReviewFindings(rawFindings, { screenplay, reviewerRole } = {}) {
  const accepted = [];
  const rejected = [];
  for (const raw of Array.isArray(rawFindings) ? rawFindings : []) {
    const candidate = { ...raw, reviewerRole: raw.reviewerRole || reviewerRole };
    const result = validateReviewFinding(candidate, screenplay);
    if (result.ok) accepted.push(result.finding);
    else rejected.push({ raw, errors: result.errors });
  }
  return { accepted, rejected };
}

function fingerprintScreenplay(screenplay) {
  return JSON.stringify(screenplayScenes(screenplay).map(scene => ({
    id: scene.id,
    location: scene.location,
    characters: scene.characters,
    objective: scene.objective,
    lines: (scene.lines || []).map((line, i) => ({
      turnId: turnIdFor(scene, line, i),
      speaker: line.speaker ?? line.speakerId ?? null,
      text: textOf(line.text ?? ''),
      protected: line.protected === true,
    })),
  })));
}

export function diffScreenplays(original, revised) {
  const before = indexScreenplay(original);
  const after = indexScreenplay(revised);
  const changes = [];
  const sceneIds = new Set([...before.sceneById.keys(), ...after.sceneById.keys()]);
  for (const sceneId of sceneIds) {
    const a = before.sceneById.get(sceneId);
    const b = after.sceneById.get(sceneId);
    if (!a && b) {
      changes.push({ kind: 'scene-added', sceneId, after: b });
      continue;
    }
    if (a && !b) {
      changes.push({ kind: 'scene-removed', sceneId, before: a });
      continue;
    }
    if (textOf(a.objective) !== textOf(b.objective) || textOf(a.location) !== textOf(b.location)) {
      changes.push({
        kind: 'scene-meta',
        sceneId,
        before: { objective: a.objective, location: a.location },
        after: { objective: b.objective, location: b.location },
      });
    }
    const aLines = a.lines || [];
    const bLines = b.lines || [];
    const max = Math.max(aLines.length, bLines.length);
    for (let i = 0; i < max; i++) {
      const left = aLines[i];
      const right = bLines[i];
      const turnId = turnIdFor(a, left || right || {}, i);
      if (!left && right) {
        changes.push({ kind: 'turn-added', sceneId, turnId, after: right });
      } else if (left && !right) {
        changes.push({ kind: 'turn-removed', sceneId, turnId, before: left });
      } else if (
        textOf(left.text) !== textOf(right.text)
        || String(left.speaker ?? '') !== String(right.speaker ?? '')
        || Boolean(left.protected) !== Boolean(right.protected)
      ) {
        changes.push({
          kind: 'turn-changed',
          sceneId,
          turnId,
          before: { speaker: left.speaker, text: left.text, protected: left.protected === true },
          after: { speaker: right.speaker, text: right.text, protected: right.protected === true },
        });
      }
    }
  }
  return {
    changed: changes.length > 0,
    changeCount: changes.length,
    changes,
    originalFingerprint: fingerprintScreenplay(original),
    revisedFingerprint: fingerprintScreenplay(revised),
  };
}

function protectedLines(screenplay, extraProtected = []) {
  const found = [];
  for (const turn of indexScreenplay(screenplay).turns) {
    if (turn.protected) found.push(turn);
  }
  for (const item of extraProtected) {
    const needle = textOf(typeof item === 'string' ? item : item?.text);
    if (!needle) continue;
    const match = indexScreenplay(screenplay).turns.find(turn => turn.text === needle || turn.text.includes(needle));
    if (match) found.push({ ...match, protected: true });
    else found.push({ sceneId: item?.sceneId || null, turnId: item?.turnId || null, text: needle, protected: true });
  }
  return found;
}

function characterIds(screenplay) {
  const ids = new Set();
  for (const scene of screenplayScenes(screenplay)) {
    for (const id of scene.characters || []) ids.add(id);
    for (const line of scene.lines || []) {
      if (line.speaker) ids.add(line.speaker);
    }
  }
  return ids;
}

export function verifyRevisionImpact(original, revised, acceptedFindings = [], opts = {}) {
  const findings = (acceptedFindings || []).map(item => item.finding || item).filter(Boolean);
  const diff = diffScreenplays(original, revised);
  const regressions = [];
  const repaired = [];
  const unrepaired = [];

  if (!revised || !screenplayScenes(revised).length) {
    return {
      ok: false,
      accepted: false,
      reverted: true,
      screenplay: clone(original),
      diff,
      repaired,
      unrepaired: findings,
      regressions: ['revised screenplay is empty'],
    };
  }

  const beforeProtected = protectedLines(original, opts.protectedDialogue || []);
  const afterIndex = indexScreenplay(revised);
  for (const locked of beforeProtected) {
    const stillThere = afterIndex.turns.some(turn => turn.text === locked.text)
      || screenplayScenes(revised).some(scene => (scene.lines || []).some(line => textOf(line.text) === locked.text));
    if (!stillThere) {
      regressions.push(`protected dialogue corrupted or removed: ${locked.text}`);
    }
  }

  const beforeChars = characterIds(original);
  const afterChars = characterIds(revised);
  for (const id of beforeChars) {
    if (!afterChars.has(id)) regressions.push(`characterization lost speaker or cast id ${id}`);
  }

  const beforeScenes = indexScreenplay(original);
  for (const scene of beforeScenes.scenes) {
    const next = afterIndex.sceneById.get(scene.id);
    if (!next) {
      regressions.push(`continuity lost scene ${scene.id}`);
      continue;
    }
    if (scene.location && next.location && scene.location !== next.location && !findings.some(f => f.artifactRef?.sceneId === scene.id && /location|setting/i.test(f.problem))) {
      regressions.push(`continuity changed location of ${scene.id} without a matching finding`);
    }
    const beforeProps = new Set(scene.props || []);
    for (const prop of beforeProps) {
      if (!(next.props || []).includes(prop) && !findings.some(f => f.artifactRef?.sceneId === scene.id && String(f.problem).includes(prop))) {
        regressions.push(`continuity dropped prop ${prop} from ${scene.id}`);
      }
    }
  }

  for (const finding of findings) {
    const sceneId = finding.artifactRef?.sceneId;
    const turnId = finding.artifactRef?.turnId;
    const hit = diff.changes.some(change => {
      if (turnId && change.turnId === turnId) return true;
      if (sceneId && change.sceneId === sceneId) return true;
      return false;
    });
    if (hit) repaired.push(finding.findingId);
    else unrepaired.push(finding);
  }

  const material = findings.length === 0 ? diff.changed : repaired.length > 0;
  if (findings.length && !material) {
    regressions.push('revision did not materially change the turns or scenes named by accepted findings');
  }

  const ok = regressions.length === 0 && (findings.length === 0 || repaired.length > 0);
  return {
    ok,
    accepted: ok,
    reverted: !ok,
    screenplay: ok ? clone(revised) : clone(original),
    diff,
    repaired,
    unrepaired: unrepaired.map(item => item.findingId || item),
    regressions,
  };
}

export class RevisionBudgetController {
  constructor(opts = {}) {
    this.maxRounds = Math.max(1, Number(opts.maxRounds ?? 3));
    this.minImprovement = Number(opts.minImprovement ?? 0.15);
    this.round = 0;
    this.history = [];
    this.stopped = false;
    this.reason = null;
  }

  remaining() {
    return Math.max(0, this.maxRounds - this.round);
  }

  score(findings = []) {
    let critical = 0;
    let major = 0;
    let minor = 0;
    for (const finding of findings) {
      const severity = String(finding.severity || '').toLowerCase();
      if (severity === 'critical') critical += 1;
      else if (severity === 'major') major += 1;
      else if (severity === 'minor') minor += 1;
    }
    return {
      critical,
      major,
      minor,
      blocking: critical + major,
      weighted: critical * 3 + major * 2 + minor,
    };
  }

  canRevise(findings = []) {
    if (this.stopped) return false;
    if (this.round >= this.maxRounds) {
      this.stopped = true;
      this.reason = 'max_rounds';
      return false;
    }
    const current = this.score(findings);
    if (current.blocking === 0) {
      this.stopped = true;
      this.reason = 'no_blocking_findings';
      return false;
    }
    return true;
  }

  recordRound({ findingsBefore = [], findingsAfter = [], accepted = true } = {}) {
    this.round += 1;
    const before = this.score(findingsBefore);
    const after = this.score(findingsAfter);
    const delta = before.weighted === 0 ? 0 : (before.weighted - after.weighted) / before.weighted;
    const row = {
      round: this.round,
      accepted,
      before,
      after,
      delta,
    };
    this.history.push(row);
    if (after.blocking === 0) {
      this.stopped = true;
      this.reason = 'no_blocking_findings';
    } else if (this.round >= this.maxRounds) {
      this.stopped = true;
      this.reason = 'max_rounds';
    } else if (delta < this.minImprovement) {
      this.stopped = true;
      this.reason = 'diminishing_returns';
    }
    return row;
  }

  snapshot() {
    return {
      maxRounds: this.maxRounds,
      minImprovement: this.minImprovement,
      round: this.round,
      remaining: this.remaining(),
      stopped: this.stopped,
      reason: this.reason,
      history: this.history.slice(),
    };
  }
}

function fixtureMode(opts = {}) {
  const provider = opts.provider;
  return opts.mode === 'fixture'
    || opts.providerMode === 'fixture'
    || provider?.kind === 'fixture'
    || provider?.kind === 'mock'
    || provider?.live === false;
}

function liveFailure(role, error) {
  return {
    status: 'failed',
    liveFailure: true,
    role,
    error: String(error?.message || error || 'live writers room failure'),
    findings: [],
  };
}

function groundedFixtureFindings(role, screenplay, bible = {}) {
  const index = indexScreenplay(screenplay);
  const findings = [];
  const first = index.turns[0];
  const last = index.turns[index.turns.length - 1];
  if (!first) return findings;

  const push = (partial) => {
    const finding = {
      findingId: `${role}-${partial.turnId || partial.sceneId}-${findings.length + 1}`,
      reviewerRole: role,
      confidence: 0.72,
      ...partial,
    };
    const checked = validateReviewFinding(finding, screenplay);
    if (checked.ok) findings.push(checked.finding);
  };

  if (role === 'story_editor') {
    const weak = index.scenes.find(scene => !textOf(scene.objective));
    if (weak) {
      const turn = index.turns.find(item => item.sceneId === weak.id) || first;
      push({
        artifactRef: { sceneId: weak.id, turnId: turn.turnId, beatId: turn.beatId },
        problem: `Scene ${weak.id} has no playable objective, so the episode promise never turns.`,
        audienceImpact: 'The viewer cannot tell what changes in this scene or why it exists.',
        proposedCorrection: `Give ${weak.id} a concrete objective and rewrite ${turn.turnId} so a character pursues it.`,
        severity: 'major',
      });
    }
  }

  if (role === 'dialogue_editor') {
    const echoed = index.turns.find((turn, i) => i > 0 && turn.text && turn.text === index.turns[i - 1].text);
    const target = echoed || index.turns.find(turn => /we still have the/i.test(turn.text)) || null;
    if (target && !target.protected) {
      push({
        artifactRef: { sceneId: target.sceneId, turnId: target.turnId, beatId: target.beatId },
        problem: `Turn ${target.turnId} repeats a generic status line that does not reveal character or advance the scene.`,
        audienceImpact: 'The audience hears placeholder dialogue and loses interest in the speakers.',
        proposedCorrection: `Replace ${target.turnId} with a line that pursues the scene objective in ${target.speaker || 'the speaker'}'s voice.`,
        severity: 'minor',
      });
    }
  }

  if (role === 'character_continuity_editor') {
    const names = new Set((bible.characters || []).map(c => c.id));
    const stray = index.turns.find(turn => turn.speaker && names.size && !names.has(turn.speaker));
    if (stray) {
      push({
        artifactRef: { sceneId: stray.sceneId, turnId: stray.turnId, beatId: stray.beatId },
        problem: `Turn ${stray.turnId} is spoken by ${stray.speaker}, who is not in the approved cast.`,
        audienceImpact: 'The viewer cannot place the speaker and continuity of identity breaks.',
        proposedCorrection: `Reassign ${stray.turnId} to an approved character or add the missing cast member deliberately.`,
        severity: 'critical',
      });
    }
  }

  if (role === 'comedy_writer' && last && /tries a last joke|last joke about/i.test(last.text) && !last.protected) {
    push({
      artifactRef: { sceneId: last.sceneId, turnId: last.turnId, beatId: last.beatId },
      problem: `Turn ${last.turnId} announces a joke instead of playing a specific comic reversal.`,
      audienceImpact: 'The ending explains that a joke happened, so the laugh never lands.',
      proposedCorrection: `Rewrite ${last.turnId} as a playable punchline with a concrete reversal, not a label.`,
      severity: 'minor',
    });
  }

  if (role === 'genre_specialist') {
    const genre = textOf(bible.genre || '');
    if (genre && index.scenes.length && !index.turns.some(turn => turn.text.length > 24)) {
      push({
        artifactRef: { sceneId: first.sceneId, turnId: first.turnId, beatId: first.beatId },
        problem: `The ${genre} promise is not established in ${first.turnId}; every turn stays generic.`,
        audienceImpact: 'A viewer cannot tell what kind of episode they are watching.',
        proposedCorrection: `Use ${first.turnId} to plant a ${genre} question the later scenes must answer.`,
        severity: 'minor',
      });
    }
  }

  if (role === 'pacing_editor') {
    const long = index.scenes.find(scene => (scene.lines || []).length > 12);
    if (long) {
      const turn = index.turns.find(item => item.sceneId === long.id);
      push({
        artifactRef: { sceneId: long.id, turnId: turn?.turnId, beatId: turn?.beatId },
        problem: `Scene ${long.id} runs ${(long.lines || []).length} turns without a new objective, so the episode stalls.`,
        audienceImpact: 'The viewer feels the runtime inflate without a change in pressure.',
        proposedCorrection: `Cut or combine turns in ${long.id} after ${turn?.turnId} so the scene turns once and exits.`,
        severity: 'major',
      });
    }
  }

  if (role === 'audience_advocate') {
    const mute = index.turns.find(turn => !turn.text && !turn.line?.silent);
    if (mute) {
      push({
        artifactRef: { sceneId: mute.sceneId, turnId: mute.turnId, beatId: mute.beatId },
        problem: `Turn ${mute.turnId} has no spoken text and no silent action, so the viewer receives a blank beat.`,
        audienceImpact: 'The audience loses the thread because a turn appears to be missing.',
        proposedCorrection: `Write a playable line or a visible silent action for ${mute.turnId}.`,
        severity: 'major',
      });
    }
  }

  return findings;
}

// The conversation adapter returns { value }; swarm providers return { json, text }.
function structuredResult(result) {
  if (isObj(result?.value) || Array.isArray(result?.value)) return result.value;
  if (isObj(result?.json)) return result.json;
  if (typeof result?.text === 'string') return JSON.parse(result.text || '{}');
  return isObj(result) ? result : {};
}

// Reviewers must cite a turnId, so every line they read has to carry one.
export function withTurnIds(screenplay) {
  const next = Array.isArray(screenplay) ? { scenes: clone(screenplay) } : clone(screenplay) || {};
  for (const scene of screenplayScenes(next)) {
    (scene.lines || []).forEach((line, index) => { if (isObj(line)) line.turnId = turnIdFor(scene, line, index); });
  }
  return next;
}

// A model that echoes only the fields it changed must not erase timing or acting.
function overlayRevision(original, revised) {
  const index = indexScreenplay(original);
  const next = clone(revised);
  for (const scene of screenplayScenes(next)) {
    const before = index.sceneById.get(scene.id);
    if (!before) continue;
    const lines = (scene.lines || []).map((line, i) => {
      const prev = index.turnById.get(turnIdFor(scene, line, i));
      return prev && prev.sceneId === scene.id ? { ...clone(prev.line), ...line } : line;
    });
    Object.assign(scene, { ...clone(before), ...scene, lines });
  }
  return next;
}

const FINDINGS_SCHEMA = Object.freeze({
  type: 'object', required: ['reviewFindings'], properties: {
    reviewFindings: { type: 'array', items: {
      type: 'object',
      required: ['findingId', 'artifactRef', 'problem', 'audienceImpact', 'proposedCorrection', 'severity', 'confidence'],
      properties: {
        findingId: { type: 'string' },
        artifactRef: { type: 'object', properties: { sceneId: { type: 'string' }, turnId: { type: 'string' } } },
        problem: { type: 'string' }, audienceImpact: { type: 'string' }, proposedCorrection: { type: 'string' },
        severity: { type: 'string', enum: [...REVIEW_SEVERITIES] },
        confidence: { type: 'number', minimum: 0, maximum: 1 },
      },
    } },
  },
});
const REVISION_SCHEMA = Object.freeze({
  type: 'object', required: ['screenplay'], properties: {
    screenplay: { type: 'object', required: ['scenes'], properties: {
      title: { type: 'string' },
      scenes: { type: 'array', items: { type: 'object', required: ['id', 'lines'], properties: {
        id: { type: 'string' },
        lines: { type: 'array', items: { type: 'object', properties: {
          turnId: { type: 'string' }, speaker: { anyOf: [{ type: 'string' }, { type: 'null' }] }, text: { type: 'string' },
          duration: { type: 'number' }, silent: { type: 'boolean' }, action: { type: 'string' },
        } } },
      } } },
    } },
  },
});

async function invokeReviewer(role, ctx) {
  const criteria = REVIEWER_CRITERIA[role];
  if (!criteria) throw new Error(`Unknown writers room role: ${role}`);
  const screenplay = ctx.screenplay;
  const provider = ctx.provider;
  if (typeof ctx.reviewerFns?.[role] === 'function') {
    return ctx.reviewerFns[role]({ role, screenplay, bible: ctx.bible, priorDecisions: ctx.priorDecisions, criteria });
  }
  if (provider && typeof provider.complete === 'function' && !fixtureMode(ctx)) {
    const prompt = JSON.stringify({
      role,
      criteria,
      screenplay: withTurnIds(screenplay),
      // The screenplay is already above; do not pay for a second copy.
      priorDecisions: { ...(ctx.priorDecisions || {}), approvedScreenplay: undefined },
      targetDurationSeconds: ctx.bible?.targetDurationSeconds ?? null,
      characters: ctx.bible?.characters || [],
      protectedDialogue: ctx.bible?.protectedDialogue || [],
      brief: ctx.bible?.brief || '',
      genre: ctx.bible?.genre || '',
      tone: ctx.bible?.tone || '',
    });
    const result = await provider.complete({
      task: 'script.review',
      role,
      schema: FINDINGS_SCHEMA,
      temperature: 0.3,
      prompt,
      system: `${criteria.title}. ${criteria.instructions.join(' ')} Return JSON { "reviewFindings": ReviewFinding[] }. Never rubber-stamp.`,
      screenplay,
      bible: ctx.bible,
      signal: ctx.signal,
    });
    const json = structuredResult(result);
    return json.reviewFindings || json.findings || [];
  }
  if (fixtureMode(ctx) || !provider) {
    return groundedFixtureFindings(role, screenplay, ctx.bible || {});
  }
  throw Object.assign(new Error(`No live reviewer provider for ${role}`), { liveFailure: true, role });
}

export async function runWritersRoomReview(opts = {}) {
  const screenplay = opts.screenplay;
  if (!screenplayScenes(screenplay).length) {
    if (!fixtureMode(opts) && opts.provider) {
      return liveFailure('writers_room', 'Writers room review requires the full screenplay');
    }
    return { status: 'failed', error: 'Writers room review requires the full screenplay', findings: [], rejected: [] };
  }
  const roles = (opts.roles || opts.reviewers || WRITERS_ROOM_ROLES).filter(role => REVIEWER_CRITERIA[role] || WRITERS_ROOM_ROLES.includes(role));
  const priorDecisions = opts.priorDecisions || {
    brief: opts.bible?.brief,
    genre: opts.bible?.genre,
    tone: opts.bible?.tone,
    characters: opts.bible?.characters,
    narrative: opts.bible?.narrative,
    protectedDialogue: opts.bible?.protectedDialogue,
    approvedScreenplay: screenplay,
  };

  const settled = await Promise.all(roles.map(async role => {
    try {
      const raw = await invokeReviewer(role, { ...opts, screenplay, priorDecisions });
      if (raw?.liveFailure || raw?.status === 'failed') {
        return { role, failure: raw, accepted: [], rejected: [] };
      }
      const normalized = normalizeReviewFindings(raw, { screenplay, reviewerRole: role });
      return { role, accepted: normalized.accepted, rejected: normalized.rejected, failure: null };
    } catch (error) {
      if (!fixtureMode(opts)) return { role, failure: liveFailure(role, error), accepted: [], rejected: [] };
      throw error;
    }
  }));

  const failures = settled.filter(row => row.failure);
  if (failures.length && !fixtureMode(opts)) {
    return {
      status: 'failed',
      liveFailure: true,
      role: failures[0].role,
      error: failures.map(row => `${row.role}: ${row.failure.error}`).join('; '),
      findings: [],
      rejected: settled.flatMap(row => row.rejected),
      reviewers: settled,
    };
  }

  const findings = settled.flatMap(row => row.accepted);
  return {
    status: 'completed',
    findings,
    rejected: settled.flatMap(row => row.rejected),
    reviewers: settled.map(row => ({ role: row.role, findingCount: row.accepted.length })),
    screenplay,
    priorDecisions,
  };
}

function applyFindingLocally(screenplay, finding) {
  const next = clone(screenplay);
  const scenes = screenplayScenes(next);
  const scene = scenes.find(item => item.id === finding.artifactRef?.sceneId) || scenes[0];
  if (!scene) return next;
  const lines = scene.lines || [];
  const index = lines.findIndex((line, i) => turnIdFor(scene, line, i) === finding.artifactRef?.turnId);
  const target = index >= 0 ? lines[index] : lines[lines.length - 1];
  if (!target || target.protected === true) return next;
  const correction = textOf(finding.proposedCorrection);
  if (!correction) return next;
  target.text = `${textOf(target.text)} ${correction}`.trim();
  if (finding.artifactRef?.turnId && !target.turnId) target.turnId = finding.artifactRef.turnId;
  return next;
}

export async function integrateRevisions(opts = {}) {
  const original = opts.screenplay || opts.original;
  const accepted = (opts.acceptedFindings || opts.findings || [])
    .map(item => validateReviewFinding(item, original))
    .filter(item => item.ok)
    .map(item => item.finding);
  if (!accepted.length) {
    return { screenplay: clone(original), acceptedFindings: [], revised: false };
  }

  let revised = clone(original);
  if (typeof opts.revise === 'function') {
    revised = await opts.revise({
      screenplay: clone(original),
      findings: accepted,
      bible: opts.bible,
      priorDecisions: opts.priorDecisions,
    });
    if (revised?.screenplay) revised = revised.screenplay;
  } else if (opts.provider && typeof opts.provider.complete === 'function' && !fixtureMode(opts)) {
    const result = await opts.provider.complete({
      task: 'scene.revise',
      role: 'head_writer',
      schema: REVISION_SCHEMA,
      prompt: JSON.stringify({
        assignment: 'integrate-writers-room-revisions',
        screenplay: withTurnIds(original),
        acceptedFindings: accepted,
        priorDecisions: opts.priorDecisions || {},
        protectedDialogue: opts.bible?.protectedDialogue || [],
        instruction: 'Revise only the cited turns. Return every scene and every line, keeping each turnId. Preserve one authorial voice, characterization, continuity, and protected dialogue.',
      }),
      system: 'You are the Head Writer. Integrate accepted Writers Room findings into one coherent revised screenplay. Return JSON { "screenplay": { "title", "scenes" } }.',
      signal: opts.signal,
    });
    const json = structuredResult(result);
    if (!json.screenplay) {
      const err = Object.assign(new Error('Head writer revision returned no screenplay'), {
        status: 'failed', liveFailure: true, role: 'head_writer',
      });
      throw err;
    }
    revised = overlayRevision(original, json.screenplay);
  } else if (fixtureMode(opts) || !opts.provider) {
    for (const finding of accepted) revised = applyFindingLocally(revised, finding);
  } else {
    throw Object.assign(new Error('Live head writer revision requires a provider'), {
      status: 'failed', liveFailure: true, role: 'head_writer',
    });
  }

  const verdict = verifyRevisionImpact(original, revised, accepted, {
    protectedDialogue: opts.bible?.protectedDialogue || opts.protectedDialogue || [],
  });
  return {
    screenplay: verdict.screenplay,
    acceptedFindings: accepted,
    revised: verdict.ok,
    verification: verdict,
  };
}

export function blockingFindings(findings = []) {
  return (findings || []).filter(finding => finding.severity === 'critical' || finding.severity === 'major');
}

// Only reviewers whose notes were acted on have anything new to judge.
export function reviewersToRepeat(findings = [], repairedIds = []) {
  const done = new Set(repairedIds);
  return WRITERS_ROOM_ROLES.filter(role => findings.some(f => f.reviewerRole === role && done.has(f.findingId)));
}

// The same reviewers, before and after. A revision stays unless they now have
// more serious notes than they started with.
export function compareReviews(before = [], after = []) {
  const meter = new RevisionBudgetController();
  const was = meter.score(before), now = meter.score(after);
  return { before: was, after: now, keepRevision: now.weighted <= was.weighted && now.critical <= was.critical };
}

export function selectReviewers(profile = {}) {
  const review = typeof profile === 'string' ? profile : (profile.review || 'standard');
  if (review === 'minimal') return ['story_editor', 'pacing_editor'];
  if (review === 'thorough') return [...WRITERS_ROOM_ROLES];
  return ['story_editor', 'dialogue_editor', 'character_continuity_editor', 'pacing_editor', 'audience_advocate'];
}
