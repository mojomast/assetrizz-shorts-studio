import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { episode, seed, transact } from "../lib/network.mjs";
import { expandSeason } from "../lib/season.mjs";
import { decisionOffsetMs, episodeDurationMs, resolveDecisionOutcome } from "../lib/branching.mjs";
import { current, schedule, xmltv } from "../lib/schedule.mjs";
import { createAudience } from "../server/audience.mjs";
import { createNetwork } from "../server/network.mjs";

const T0 = 1_000_000;

const makeEpisode = (id, seconds = [2, 3], extra = {}) => ({
  id, title: id, kind: "talk", cast: ["May", "Jo"],
  lines: seconds.map((duration, i) => ({ speaker: i % 2, text: `${id} line ${i + 1}`, duration, shot: "auto" })),
  ...extra
});

// Valid decision for a two-line parent: line 1 starts at 2s and lasts 3s.
const validDecision = (extra = {}) => ({
  id: "bridge", title: "  Cross the bridge?  ", detail: " Pick a path. ", at: { line: 1, offset: 0.5 }, openSeconds: 15,
  options: [{ id: "cross", label: " Cross ", episodeId: "branch-a" }, { id: "stay", label: "Stay", episodeId: "branch-b" }],
  default: "stay", ...extra
});

// Decision for lifecycle fixtures. Parent lines [2, 4, 4]: line 1 starts at 2s, play lasts 10s.
const pick = (extra = {}) => ({
  id: "d1", title: "Which way?", detail: "Pick a branch.", at: { line: 1 }, openSeconds: 3, default: "x",
  options: [{ id: "x", label: "Path X", episodeId: "bx" }, { id: "y", label: "Path Y", episodeId: "by" }], ...extra
});
const lifecycle = (extra = {}) => {
  const parent = episode(makeEpisode("parent", [2, 4, 4], { title: "Crossroads", decisions: [pick(extra)] }));
  const bx = episode(makeEpisode("bx", [4], { title: "Branch X" }));
  const by = episode(makeEpisode("by", [5], { title: "Branch Y" }));
  // Anchor the station at the current (possibly mocked) clock so each harness starts a fresh play.
  return { parent, bx, by, episodes: [parent, bx, by], stations: [{ id: "one", enabled: true, start: Date.now(), playlist: ["parent"] }] };
};

function useClock(t) {
  t.mock.timers.enable({ apis: ["Date", "setTimeout"] });
  t.mock.timers.setTime(T0);
}

function branchingHarness(t, { episodes, stations, commitDecision, commitWinner }) {
  const dir = mkdtempSync(join(tmpdir(), "branching-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const network = { version: 1, revision: 0, episodes: structuredClone(episodes), stations: structuredClone(stations), branches: [] };
  const commits = [], manual = [];
  let route;
  const commit = commitDecision ?? (outcome => {
    commits.push(outcome);
    const branch = {
      stationId: outcome.stationId, pollId: outcome.pollId, decisionId: outcome.decisionId,
      parentEpisodeId: outcome.parentEpisodeId, optionId: outcome.optionId, label: outcome.label,
      episodeId: outcome.episodeId, start: outcome.start, end: outcome.end,
      branch: { episodeId: outcome.episodeId, start: outcome.start, end: outcome.end }
    };
    network.branches = [...network.branches.filter(b => b.pollId !== outcome.pollId), { ...branch, branch: undefined }];
    network.revision++;
    return branch;
  });
  const open = () => createAudience(dir, () => network, (stationId, episodeId, pollId) => {
    manual.push([stationId, episodeId, pollId]);
    commitWinner?.(stationId, episodeId, pollId);
  }, { commitDecision: commit });
  route = open();
  async function call(action, body, cookie = "", operator = false, expected = 200) {
    let result, issued, code;
    const res = {
      setHeader(key, value) { if (key === "Set-Cookie") issued = value.split(";")[0]; },
      writeHead(status) { code = status; },
      end(data) { result = JSON.parse(data); }
    };
    const req = { method: body !== undefined ? "POST" : "GET", headers: { cookie } };
    const payload = body === undefined ? undefined : { stationId: "one", ...body };
    assert.equal(await route(req, res, new URL(action, "http://local/api/audience/"), payload, operator), true);
    assert.equal(code, expected, `${action}: ${JSON.stringify(result)}`);
    return { ...result, cookie: issued };
  }
  const admin = (action, body, expected) => call(action, body, "", true, expected);
  return {
    dir, network, commits, manual, call, admin,
    stop: () => route.close(),
    start: () => { route = open(); },
    restart: () => { route.close(); route = open(); }
  };
}

test("episode decisions schema normalizes editable choices and rejects invalid shapes", () => {
  const clean = episode(makeEpisode("parent", [2, 3], { decisions: [validDecision()] }));
  assert.deepEqual(clean.decisions, [{
    id: "bridge", title: "Cross the bridge?", detail: "Pick a path.", at: { line: 1, offset: 0.5 }, openSeconds: 15,
    options: [{ id: "cross", label: "Cross", episodeId: "branch-a" }, { id: "stay", label: "Stay", episodeId: "branch-b" }],
    default: "stay"
  }]);
  assert.equal(clean.title, "parent");
  assert.equal(clean.cast[0], "May");
  assert.equal(clean.lines[1].duration, 3);
  // Absent or empty decisions leave existing episodes untouched.
  assert.equal("decisions" in episode(makeEpisode("parent")), false);
  assert.equal("decisions" in episode(makeEpisode("parent", [2, 3], { decisions: [] })), false);
  // Zero offsets are omitted; optional copy and default may be absent; four options are allowed.
  const four = validDecision({
    at: { line: 0, offset: 0 }, title: "  ", detail: "", default: undefined,
    options: ["a", "b", "c", "d"].map((id, i) => ({ id, label: `Option ${id}`, episodeId: `branch-${i}` }))
  });
  const normalized = episode(makeEpisode("parent", [2, 3], { decisions: [four] })).decisions[0];
  assert.deepEqual(normalized.at, { line: 0 });
  assert.equal("title" in normalized, false);
  assert.equal("detail" in normalized, false);
  assert.equal("default" in normalized, false);
  assert.equal(normalized.options.length, 4);

  const base = () => makeEpisode("parent", [2, 3]);
  const invalid = [
    [{ decisions: {} }, /decisions array/],
    [{ decisions: null }, /decisions array/],
    [{ decisions: Array.from({ length: 9 }, (_, i) => validDecision({ id: `d${i}` })) }, /up to 8 decisions/],
    [{ decisions: [validDecision({ id: "bad id" })] }, /invalid id/],
    [{ decisions: [validDecision(), validDecision({ options: [{ id: "a", label: "A", episodeId: "x" }, { id: "b", label: "B", episodeId: "y" }] })] }, /duplicate id/],
    [{ decisions: [validDecision({ at: { line: 2 } })] }, /line must be within/],
    [{ decisions: [validDecision({ at: { line: -1 } })] }, /line must be within/],
    [{ decisions: [validDecision({ at: { line: 1.5 } })] }, /line must be within/],
    [{ decisions: [validDecision({ at: { line: 1, offset: -0.1 } })] }, /offset must be a non-negative/],
    [{ decisions: [validDecision({ at: { line: 1, offset: 3 } })] }, /offset must be inside/],
    [{ decisions: [validDecision({ at: { line: 1, offset: 3.5 } })] }, /offset must be inside/],
    [{ decisions: [validDecision({ at: null })] }, /expected at/],
    ...[0, -1, 1.5, 86401, "15", undefined].map(openSeconds => [{ decisions: [validDecision({ openSeconds })] }, /openSeconds/]),
    [{ decisions: [validDecision({ options: [{ id: "a", label: "A", episodeId: "x" }] })] }, /expected 2–4 options/],
    [{ decisions: [validDecision({ options: Array.from({ length: 5 }, (_, i) => ({ id: `o${i}`, label: "L", episodeId: `e${i}` })) })] }, /expected 2–4 options/],
    [{ decisions: [validDecision({ options: [{ id: "a", label: "A", episodeId: "x" }, { id: "a", label: "B", episodeId: "y" }] })] }, /duplicate id/],
    [{ decisions: [validDecision({ options: [{ id: "a", label: "A", episodeId: "x" }, { id: "b", label: "B", episodeId: "x" }] })] }, /duplicate branch episode/],
    [{ decisions: [validDecision({ options: [{ id: "a", label: "A", episodeId: "parent" }, { id: "b", label: "B", episodeId: "y" }] })] }, /must differ from this episode/],
    [{ decisions: [validDecision({ options: [{ id: "a", label: "", episodeId: "x" }, { id: "b", label: "B", episodeId: "y" }] })] }, /label must be/],
    [{ decisions: [validDecision({ options: [{ id: "a", label: "x".repeat(81), episodeId: "x" }, { id: "b", label: "B", episodeId: "y" }] })] }, /label must be/],
    [{ decisions: [validDecision({ options: [{ id: "a", label: "A", episodeId: "../x" }, { id: "b", label: "B", episodeId: "y" }] })] }, /invalid branch episode id/],
    [{ decisions: [validDecision({ default: "missing" })] }, /default must name/],
    [{ decisions: [validDecision({ title: "x".repeat(121) })] }, /title must be at most 120/],
    [{ decisions: [validDecision({ detail: "x".repeat(281) })] }, /detail must be at most 280/]
  ];
  for (const [patch, pattern] of invalid) {
    assert.throws(() => episode({ ...base(), ...patch }), pattern, JSON.stringify(patch).slice(0, 140));
  }
});

test("transact validates branch episodes against the final network and editorial review", () => {
  const parent = makeEpisode("parent", [2, 3], { decisions: [validDecision()] });
  const branchA = makeEpisode("branch-a", [2]);
  const branchB = makeEpisode("branch-b", [2]);
  const empty = seed([], 0);
  empty.stations = empty.stations.map(s => ({ ...s, enabled: false, playlist: [] }));
  const base = seed([branchA, branchB], 0);
  base.stations = base.stations.map(s => ({ ...s, enabled: false, playlist: [] }));
  const save = episode => ({ type: "episode.save", episode });
  const caseMismatch = validDecision({ options: [{ id: "cross", label: "Cross", episodeId: "Branch-A" }, { id: "stay", label: "Stay", episodeId: "branch-b" }] });
  assert.throws(() => transact(empty, { revision: 0, operations: [save(parent)] }, ["edit"]), /references missing episode/);
  assert.throws(() => transact(base, { revision: 0, operations: [save({ ...parent, decisions: [caseMismatch] })] }, ["edit"]), /references missing episode/);
  // Saving the parent with its branch episodes in the same batch is valid regardless of order.
  assert.doesNotThrow(() => transact(empty, { revision: 0, operations: [save(parent), save(branchA), save(branchB)] }, ["edit"]));
  const saved = transact(base, { revision: 0, operations: [save(parent), save(branchA), save(branchB)] }, ["edit"]);
  assert.deepEqual(saved.episodes.find(e => e.id === "parent").decisions, episode(parent).decisions);
  const reordered = transact(base, { revision: 0, operations: [save(branchA), save(branchB), save(parent)] }, ["edit"]);
  assert.equal(reordered.episodes.find(e => e.id === "parent").decisions[0].id, "bridge");
  // Referenced by an enabled station program: branch episodes must pass editorial review.
  const onStation = transact(saved, { revision: saved.revision, operations: [{ type: "station.save", station: { ...saved.stations[0], playlist: ["parent"] } }] }, ["schedule"]);
  assert.equal(onStation.stations[0].enabled, false);
  const live = transact(saved, { revision: saved.revision, operations: [{ type: "station.save", station: { ...saved.stations[0], enabled: true, playlist: ["parent"] } }] }, ["schedule"]);
  const unreviewed = { ...branchA, editorial: { mode: "factual", title: "branch-a", claims: [] } };
  assert.throws(() => transact(live, { revision: live.revision, operations: [save(unreviewed)] }, ["edit", "editorial"]), /editorial review/);
  // Off air the same draft is allowed, but enabling a program that points at it is refused.
  const offAir = transact(saved, { revision: saved.revision, operations: [save(unreviewed)] }, ["edit"]);
  assert.equal(offAir.episodes.find(e => e.id === "branch-a").editorial.mode, "factual");
  assert.throws(() => transact(offAir, { revision: offAir.revision, operations: [{ type: "station.save", station: { ...offAir.stations[0], enabled: true, playlist: ["parent"] } }] }, ["schedule"]), /editorial review/);
  // Disabled stations do not air, so a draft reference may be stored while off air.
  const disabled = transact(offAir, { revision: offAir.revision, operations: [{ type: "station.save", station: { ...offAir.stations[0], enabled: false, playlist: ["parent"] } }] }, ["schedule"]);
  assert.equal(disabled.stations[0].playlist[0], "parent");
});

test("season expansion preserves decisions on every generated episode", () => {
  const parent = episode(makeEpisode("parent", [2, 3], { decisions: [validDecision()] }));
  const { episodes } = expandSeason(parent, { prefix: "spin", seed: "x", rows: [{}, { vars: {} }] });
  assert.equal(episodes.length, 2);
  for (const item of episodes) assert.deepEqual(item.decisions, parent.decisions);
});

test("decision offsets and episode durations are episode-relative and round once to milliseconds", () => {
  const parent = episode(makeEpisode("parent", [1.25, 2.5], { decisions: [validDecision({ at: { line: 1, offset: 0.75 } })] }));
  const decision = parent.decisions[0];
  assert.deepEqual(decision.at, { line: 1, offset: 0.75 });
  assert.equal(decisionOffsetMs(parent, decision), 2000);
  assert.equal(decisionOffsetMs(parent, { at: { line: 0 } }), 0);
  assert.equal(episodeDurationMs(parent), 3750);
  assert.equal(episodeDurationMs({ lines: [{ duration: 0 }] }), 0);
  assert.ok(Number.isNaN(decisionOffsetMs(parent, { at: { line: 5 } })));
});

test("decision outcomes: majority, ballot-order ties, defaults, fallback and unavailable branches", () => {
  const episodes = [makeEpisode("bx", [2]), makeEpisode("by", [3]), makeEpisode("parent", [2])];
  const options = (x, y) => [{ id: "x", label: "X", episodeId: "bx", count: x }, { id: "y", label: "Y", episodeId: "by", count: y }];
  const poll = (x, y, extra = {}) => ({ options: options(x, y), default: "x", ...extra });
  assert.deepEqual(resolveDecisionOutcome(poll(0, 2), episodes), { winner: "y", effective: "y", episodeId: "by", basis: "votes", fallbackFrom: null });
  assert.deepEqual(resolveDecisionOutcome(poll(2, 2), episodes), { winner: "x", effective: "x", episodeId: "bx", basis: "tie", fallbackFrom: null });
  assert.equal(resolveDecisionOutcome({ ...poll(2, 2), options: options(2, 2).reverse() }, episodes).winner, "y");
  assert.deepEqual(resolveDecisionOutcome(poll(0, 0), episodes), { winner: null, effective: "x", episodeId: "bx", basis: "default", fallbackFrom: null });
  assert.deepEqual(resolveDecisionOutcome(poll(0, 0, { default: null }), episodes), { winner: null, effective: null, episodeId: null, basis: "none", fallbackFrom: null });
  // Winning branch missing -> the default option takes over.
  assert.deepEqual(resolveDecisionOutcome(poll(0, 2), episodes.filter(e => e.id !== "by")), { winner: "y", effective: "x", episodeId: "bx", basis: "fallback", fallbackFrom: "y" });
  // Winner missing and no default -> parent continues.
  assert.deepEqual(resolveDecisionOutcome(poll(0, 2, { default: null }), episodes.filter(e => e.id !== "by")), { winner: "y", effective: null, episodeId: null, basis: "unavailable", fallbackFrom: "y" });
  // Zero votes with a missing default -> parent continues.
  assert.deepEqual(resolveDecisionOutcome(poll(0, 0), episodes.filter(e => e.id !== "bx")), { winner: null, effective: null, episodeId: null, basis: "unavailable", fallbackFrom: "x" });
  // Winner and default both missing -> parent continues.
  assert.deepEqual(resolveDecisionOutcome(poll(0, 2), [episodes[2]]), { winner: "y", effective: null, episodeId: null, basis: "unavailable", fallbackFrom: "y" });
  // Non-broadcastable or unplayable episodes count as unavailable.
  const blocked = [episodes[0], makeEpisode("by", [3], { editorial: { mode: "factual", title: "by", claims: [] } })];
  assert.equal(resolveDecisionOutcome(poll(0, 2), blocked).basis, "fallback");
  const broken = [episodes[0], makeEpisode("by", [0])];
  assert.equal(resolveDecisionOutcome(poll(0, 2), broken).basis, "fallback");
});

test("branch windows overlay playback for a bounded time then resume the parent at wall-clock position", () => {
  const parent = makeEpisode("parent", [4, 6]);
  const branch = makeEpisode("branch", [3]);
  const station = { id: "ch1", enabled: true, start: 1000, playlist: ["parent"] };
  const network = {
    episodes: [parent, branch], stations: [station],
    branches: [{ stationId: "ch1", pollId: "p1", decisionId: "d1", parentEpisodeId: "parent", optionId: "opt", label: "Opt", episodeId: "branch", start: 5000, end: 8000 }]
  };
  const at = schedule(network, station);
  assert.equal(at(4999).episode.id, "parent");
  assert.deepEqual(at(5000), {
    episode: branch, start: 5000, end: 8000,
    branch: { pollId: "p1", decisionId: "d1", optionId: "opt", label: "Opt", parentEpisodeId: "parent" }
  });
  assert.equal(at(7999).episode.id, "branch");
  // Parent loop started at 1000; at 8000 its position is 7000, so the resumed slot began at 1000.
  assert.deepEqual(at(8000), { episode: parent, start: 1000, end: 11000 });
  assert.equal(at(8000).branch, undefined);
  assert.equal(at(10999).episode.id, "parent");
  assert.deepEqual(at(11000), { episode: parent, start: 11000, end: 21000 });
  // The server can ignore overlays; at.parent always does.
  assert.deepEqual(schedule(network, station, { overlay: false })(6000), { episode: parent, start: 1000, end: 11000 });
  assert.deepEqual(at.parent(6000), { episode: parent, start: 1000, end: 11000 });
  // A missing branch episode falls back to the parent schedule.
  assert.deepEqual(schedule({ ...network, episodes: [parent] }, station)(6000), { episode: parent, start: 1000, end: 11000 });
  // An unreviewed factual branch draft cannot air.
  const blocked = { ...network, episodes: [parent, { ...branch, editorial: { mode: "factual", title: "branch", claims: [] } }] };
  assert.equal(schedule(blocked, station)(6000).episode.id, "parent");
  // A disabled station stays off air even inside a branch window.
  assert.equal(schedule(network, { ...station, enabled: false })(6000), null);
  // XMLTV lists the branch and the resumed parent remainder without overlapping them.
  const xml = xmltv(network, 4000, 11000);
  assert.match(xml, /<programme start="19700101000001 \+0000" stop="19700101000005 \+0000" channel="ch1"><title>parent<\/title>/);
  assert.match(xml, /<programme start="19700101000005 \+0000" stop="19700101000008 \+0000" channel="ch1"><title>branch<\/title>/);
  assert.match(xml, /<programme start="19700101000008 \+0000" stop="19700101000011 \+0000" channel="ch1"><title>parent<\/title>/);
  assert.equal((xml.match(/<programme /g) || []).length, 3);
  // The parent lookup truncates a slot at the next branch start so guides see the cut.
  assert.equal(at(4999).end, 5000);
});

test("scheduled decision opens at episode-relative time, votes once per cookie, closes and airs the winner", async t => {
  useClock(t);
  const { episodes, stations } = lifecycle();
  const h = branchingHarness(t, { episodes, stations });
  assert.equal((await h.call("state")).poll, null);
  t.mock.timers.tick(1999);
  assert.equal((await h.call("state")).poll, null);
  t.mock.timers.tick(1);
  const opened = await h.call("state");
  assert.equal(opened.poll.kind, "decision");
  assert.equal(opened.poll.status, "open");
  assert.equal(opened.poll.decisionId, "d1");
  assert.equal(opened.poll.parentEpisodeId, "parent");
  assert.equal(opened.poll.openedAt, T0 + 2000);
  assert.equal(opened.poll.expiresAt, T0 + 5000);
  assert.equal(opened.poll.title, "Which way?");
  assert.equal(opened.poll.detail, "Pick a branch.");
  assert.deepEqual(opened.poll.options.map(o => [o.id, o.label, o.episodeId, o.title, o.count]), [
    ["x", "Path X", "bx", "Branch X", 0], ["y", "Path Y", "by", "Branch Y", 0]
  ]);
  assert.equal(opened.branch, null);
  const a = await h.call("state"), b = await h.call("state"), c = await h.call("state");
  const pollId = opened.poll.id;
  await h.call("vote", { pollId, optionId: "x" }, a.cookie);
  await h.call("vote", { pollId, optionId: "x" }, b.cookie);
  await h.call("vote", { pollId, optionId: "y" }, c.cookie);
  await h.call("vote", { pollId, optionId: "y" }, a.cookie, false, 409);
  await h.call("vote", { pollId, optionId: "missing" }, (await h.call("state")).cookie, false, 400);
  await h.call("vote", { pollId, optionId: "x" }, "", false, 403);
  await h.call("vote", { pollId, optionId: "x" }, "tv_viewer=00.00", false, 403);
  await h.call("close", { pollId }, a.cookie, false, 403);
  await h.call("status", undefined, "", false, 403);
  await h.call("arm", { episodeId: "parent", decisionId: "d1" }, a.cookie, false, 403);
  const mid = await h.call("state", undefined, a.cookie);
  assert.equal(mid.poll.choice, "x");
  assert.equal(mid.poll.options.find(o => o.id === "x").count, 2);
  assert.equal("votes" in mid.poll, false);
  assert.equal(h.commits.length, 0);
  t.mock.timers.tick(2999);
  assert.equal((await h.call("state")).poll.status, "open");
  assert.equal(h.commits.length, 0);
  t.mock.timers.tick(1);
  assert.equal(h.commits.length, 1);
  assert.deepEqual({ ...h.commits[0], pollId: "id" }, {
    stationId: "one", pollId: "id", decisionId: "d1", parentEpisodeId: "parent", optionId: "x", label: "Path X",
    episodeId: "bx", start: T0 + 5000, end: T0 + 9000
  });
  const closed = await h.call("state", undefined, a.cookie);
  assert.equal(closed.poll.status, "closed");
  assert.equal(closed.poll.winner, "x");
  assert.equal(closed.poll.effective, "x");
  assert.equal(closed.poll.basis, "votes");
  assert.deepEqual(closed.poll.branch, { episodeId: "bx", start: T0 + 5000, end: T0 + 9000 });
  assert.equal(closed.branch.pollId, pollId);
  assert.equal(closed.branch.episodeId, "bx");
  assert.equal(closed.branch.episodeTitle, "Branch X");
  assert.equal(closed.branch.remainingMs, 4000);
  // Losing branch y never airs.
  const station = stations[0];
  assert.equal(current(h.network, station, T0 + 4999).episode.id, "parent");
  assert.equal(current(h.network, station, T0 + 5000).episode.id, "bx");
  assert.equal(current(h.network, station, T0 + 8999).episode.id, "bx");
  assert.deepEqual(current(h.network, station, T0 + 9000), { episode: episodes[0], start: T0, end: T0 + 10000 });
  // Late votes are refused.
  await h.call("vote", { pollId, optionId: "x" }, (await h.call("state")).cookie, false, 409);
  t.mock.timers.tick(3999);
  assert.equal((await h.call("state")).branch.episodeId, "bx");
  t.mock.timers.tick(1);
  const after = await h.call("state");
  assert.equal(after.branch, null);
  assert.equal(after.poll.status, "closed");
  assert.equal(after.poll.winner, "x");
  assert.equal(current(h.network, station, T0 + 9000).episode.id, "parent");
  assert.equal(h.commits.length, 1);
  h.stop();
});

test("ties follow ballot order while zero votes use the default or leave the schedule unchanged", async t => {
  useClock(t);
  // Tie: ballot order y, x with one vote each -> y wins.
  const tied = lifecycle({ at: { line: 0 }, openSeconds: 2, options: [{ id: "y", label: "Path Y", episodeId: "by" }, { id: "x", label: "Path X", episodeId: "bx" }] });
  const h1 = branchingHarness(t, tied);
  const open1 = (await h1.call("state")).poll;
  assert.equal(open1.openedAt, T0);
  assert.equal(open1.expiresAt, T0 + 2000);
  const v1 = await h1.call("state"), v2 = await h1.call("state");
  await h1.call("vote", { pollId: open1.id, optionId: "y" }, v1.cookie);
  await h1.call("vote", { pollId: open1.id, optionId: "x" }, v2.cookie);
  t.mock.timers.tick(2000);
  const closed1 = await h1.call("state", undefined, v1.cookie);
  assert.equal(closed1.poll.winner, "y");
  assert.equal(closed1.poll.effective, "y");
  assert.equal(closed1.poll.basis, "tie");
  assert.deepEqual(closed1.poll.branch, { episodeId: "by", start: T0 + 2000, end: T0 + 7000 });
  assert.equal(h1.commits.length, 1);
  assert.equal(h1.commits[0].episodeId, "by");
  h1.stop();

  // Zero votes with a default -> default branch airs and becomes the effective winner.
  const h2 = branchingHarness(t, lifecycle({ at: { line: 0 }, openSeconds: 2, default: "x" }));
  t.mock.timers.tick(2000);
  const closed2 = await h2.call("state");
  assert.equal(closed2.poll.winner, null);
  assert.equal(closed2.poll.effective, "x");
  assert.equal(closed2.poll.basis, "default");
  assert.deepEqual(closed2.poll.branch, { episodeId: "bx", start: T0 + 4000, end: T0 + 8000 });
  assert.equal(h2.commits.length, 1);
  assert.equal(h2.commits[0].optionId, "x");
  assert.equal(h2.commits[0].episodeId, "bx");
  h2.stop();

  // Zero votes without a default -> no branch, no commit, parent continues.
  const noDefault = lifecycle({ at: { line: 0 }, openSeconds: 2 });
  delete noDefault.parent.decisions[0].default;
  noDefault.episodes[0] = episode(noDefault.parent);
  const h3 = branchingHarness(t, noDefault);
  const open3 = (await h3.call("state")).poll;
  assert.equal(open3.default, null);
  t.mock.timers.tick(2000);
  const closed3 = await h3.call("state");
  assert.equal(closed3.poll.status, "closed");
  assert.equal(closed3.poll.winner, null);
  assert.equal(closed3.poll.effective, null);
  assert.equal(closed3.poll.basis, "none");
  assert.equal(closed3.poll.branch, null);
  assert.equal(closed3.branch, null);
  assert.equal(h3.commits.length, 0);
  assert.deepEqual(h3.network.branches, []);
  assert.equal(current(h3.network, noDefault.stations[0], T0 + 6500).episode.id, "parent");
  h3.stop();
});

test("an unavailable winning branch falls back to default, otherwise the parent continues", async t => {
  useClock(t);
  // Missing winner, default available -> default airs.
  const h1 = branchingHarness(t, lifecycle({ at: { line: 0 }, openSeconds: 2, default: "x" }));
  const p1 = (await h1.call("state")).poll;
  await h1.call("vote", { pollId: p1.id, optionId: "y" }, (await h1.call("state")).cookie);
  h1.network.episodes = h1.network.episodes.filter(e => e.id !== "by");
  t.mock.timers.tick(2000);
  const c1 = await h1.call("state");
  assert.equal(c1.poll.winner, "y");
  assert.equal(c1.poll.effective, "x");
  assert.equal(c1.poll.basis, "fallback");
  assert.equal(c1.poll.outcome.fallbackFrom, "y");
  assert.deepEqual(c1.poll.branch, { episodeId: "bx", start: T0 + 2000, end: T0 + 6000 });
  assert.equal(h1.commits.length, 1);
  assert.equal(h1.commits[0].episodeId, "bx");
  h1.stop();

  // Unreviewed factual winner, default available -> fallback too.
  const h2 = branchingHarness(t, lifecycle({ at: { line: 0 }, openSeconds: 2, default: "x" }));
  const p2 = (await h2.call("state")).poll;
  await h2.call("vote", { pollId: p2.id, optionId: "y" }, (await h2.call("state")).cookie);
  h2.network.episodes = h2.network.episodes.map(e => e.id === "by" ? { ...e, editorial: { mode: "factual", title: "Branch Y", claims: [] } } : e);
  t.mock.timers.tick(2000);
  const c2 = await h2.call("state");
  assert.equal(c2.poll.basis, "fallback");
  assert.equal(c2.poll.effective, "x");
  h2.stop();

  // Missing winner and no default -> no branch, no commit, parent continues.
  const noDefault = lifecycle({ at: { line: 0 }, openSeconds: 2 });
  delete noDefault.parent.decisions[0].default;
  noDefault.episodes[0] = episode(noDefault.parent);
  const h3 = branchingHarness(t, noDefault);
  const p3 = (await h3.call("state")).poll;
  await h3.call("vote", { pollId: p3.id, optionId: "y" }, (await h3.call("state")).cookie);
  h3.network.episodes = h3.network.episodes.filter(e => e.id !== "by");
  t.mock.timers.tick(2000);
  const c3 = await h3.call("state");
  assert.equal(c3.poll.status, "closed");
  assert.equal(c3.poll.winner, "y");
  assert.equal(c3.poll.effective, null);
  assert.equal(c3.poll.basis, "unavailable");
  assert.equal(c3.poll.branch, null);
  assert.equal(c3.branch, null);
  assert.equal(h3.commits.length, 0);
  assert.equal(current(h3.network, noDefault.stations[0], Date.now()).episode.id, "parent");
  h3.stop();
});

test("operator close ends voting early at the close time and cancel discards the outcome", async t => {
  useClock(t);
  const h = branchingHarness(t, lifecycle());
  t.mock.timers.tick(2000);
  const poll = (await h.call("state")).poll;
  const v = await h.call("state");
  await h.call("vote", { pollId: poll.id, optionId: "x" }, v.cookie);
  t.mock.timers.tick(1000); // T0+3000, before the T0+5000 expiry
  const closed = await h.call("close", { pollId: poll.id }, "", true);
  assert.equal(closed.poll.status, "closed");
  assert.equal(h.commits.length, 1);
  assert.equal(h.commits[0].start, T0 + 3000);
  assert.equal(h.commits[0].end, T0 + 7000);
  assert.equal((await h.call("state")).branch.remainingMs, 4000);
  await h.call("close", { pollId: poll.id }, "", true, 409);
  await h.call("vote", { pollId: poll.id, optionId: "x" }, (await h.call("state")).cookie, false, 409);
  t.mock.timers.tick(10000);
  assert.equal(h.commits.length, 1);
  assert.equal((await h.call("state")).branch, null);
  h.stop();

  const h2 = branchingHarness(t, lifecycle());
  t.mock.timers.tick(2000);
  const poll2 = (await h2.call("state")).poll;
  const v2 = await h2.call("state");
  await h2.call("vote", { pollId: poll2.id, optionId: "x" }, v2.cookie);
  t.mock.timers.tick(500);
  assert.equal((await h2.call("cancel", { pollId: poll2.id }, "", true)).ok, true);
  const cancelled = await h2.call("state", undefined, v2.cookie);
  assert.equal(cancelled.poll.status, "cancelled");
  assert.equal(cancelled.poll.winner, null);
  assert.equal(cancelled.poll.branch, null);
  t.mock.timers.tick(3000); // past the original T0+5000 expiry, still inside the same parent play
  assert.equal(h2.commits.length, 0);
  assert.deepEqual(h2.network.branches, []);
  assert.equal((await h2.call("state")).branch, null);
  await h2.call("vote", { pollId: poll2.id, optionId: "x" }, (await h2.call("state")).cookie, false, 409);
  // Manual whole-episode polls still work after a cancelled decision.
  const manual = await h2.admin("poll", { episodeIds: ["bx", "by"], seconds: 5 }, 201);
  assert.equal(manual.poll.kind, "manual");
  h2.stop();
});

test("arm opens a decision poll immediately and leaves scheduled occurrences alone", async t => {
  useClock(t);
  const fx = lifecycle();
  fx.stations = [{ id: "one", enabled: true, start: T0, playlist: ["bx", "by"] }];
  const h = branchingHarness(t, fx);
  assert.equal((await h.call("state")).poll, null);
  const errors = [
    [{ decisionId: "missing" }, 404], [{ episodeId: "parent", decisionId: "missing" }, 404],
    [{ episodeId: "missing", decisionId: "d1" }, 404], [{}, 400], [{ decisionId: "d1", seconds: 0 }, 400],
    [{ decisionId: "d1", seconds: 1.5 }, 400], [{ decisionId: "d1", episodeId: "parent", stationId: "two" }, 404]
  ];
  for (const [body, code] of errors) await h.admin("arm", body, code);
  const armed = await h.admin("arm", { decisionId: "d1", seconds: 2 }, 201);
  assert.equal(armed.poll.kind, "decision");
  assert.equal(armed.poll.status, "open");
  assert.equal(armed.poll.armedBy, "manual");
  assert.equal(armed.poll.openedAt, T0);
  assert.equal(armed.poll.expiresAt, T0 + 2000);
  assert.equal(armed.poll.slotStart, null);
  await h.admin("arm", { decisionId: "d1" }, 409);
  const status = await h.admin("status");
  assert.equal(status.armed.length, 1);
  assert.equal(status.armed[0].pollId, armed.poll.id);
  assert.equal(status.armed[0].pollActive, true);
  assert.equal(status.nextActivation, null);
  const v = await h.call("state");
  await h.call("vote", { pollId: armed.poll.id, optionId: "x" }, v.cookie);
  // The parent schedule here is bx (4s) then by (5s); the branch overlays [T0+2000, T0+6000).
  t.mock.timers.tick(2000);
  const closed = await h.call("state", undefined, v.cookie);
  assert.equal(closed.poll.status, "closed");
  assert.equal(closed.poll.winner, "x");
  assert.deepEqual(closed.poll.branch, { episodeId: "bx", start: T0 + 2000, end: T0 + 6000 });
  assert.equal(closed.branch.remainingMs, 4000);
  // Arm is refused while a branch is airing.
  await h.admin("arm", { decisionId: "d1" }, 409);
  t.mock.timers.tick(4000); // T0+6000: branch window ended
  assert.equal((await h.call("state")).branch, null);
  // Parent resumed at wall clock: bx ran T0..T0+4000, by runs T0+4000..T0+9000.
  const resumed = await h.call("state", undefined, v.cookie);
  assert.equal(resumed.branch, null);
  assert.equal(resumed.poll.status, "closed");
  const station = { id: "one", enabled: true, start: T0, playlist: ["bx", "by"] };
  assert.deepEqual(current(h.network, station, T0 + 6000), { episode: fx.episodes[2], start: T0 + 4000, end: T0 + 9000 });
  // After the window, a new arm resolves the decision by ID alone.
  const again = await h.admin("arm", { decisionId: "d1", seconds: 1 }, 201);
  assert.equal(again.poll.decisionId, "d1");
  assert.equal((await h.admin("status")).armed.length, 2);
  await h.admin("cancel", { pollId: again.poll.id }, 200);
  h.stop();
});

test("overlapping polls and branch windows skip decisions; branch episode decisions never activate", async t => {
  useClock(t);
  // Parent [2, 3, 5]: d1 at 0s open 1s -> bx (1s) branch [1s, 2s); d2 at 2s opens as d1's branch ends;
  // d3 at 3s is skipped by d2's branch [3s, 4s). bx carries d9, which must never activate while airing as a branch.
  const other = episode(makeEpisode("other", [2]));
  const bxFixed = episode(makeEpisode("bx", [1], { decisions: [pick({ id: "d9", at: { line: 0 }, openSeconds: 1, default: "a", options: [{ id: "a", label: "A", episodeId: "by" }, { id: "b", label: "B", episodeId: "other" }] })] }));
  const by = episode(makeEpisode("by", [1]));
  const parent = episode(makeEpisode("parent", [2, 3, 5], {
    decisions: [
      pick({ id: "d1", at: { line: 0 }, openSeconds: 1, default: "x" }),
      pick({ id: "d2", at: { line: 1 }, openSeconds: 1, default: "x" }),
      pick({ id: "d3", at: { line: 1, offset: 1 }, openSeconds: 1, default: "x" }),
      pick({ id: "d4", at: { line: 2 }, openSeconds: 1, default: "x" })
    ]
  }));
  const h = branchingHarness(t, { episodes: [parent, bxFixed, by, other], stations: [{ id: "one", enabled: true, start: T0, playlist: ["parent"] }] });
  assert.equal(h.commits.length, 0);
  const first = await h.call("state");
  assert.equal(first.poll.decisionId, "d1");
  assert.equal(first.poll.openedAt, T0);
  assert.equal(first.poll.expiresAt, T0 + 1000);
  t.mock.timers.tick(1000); // d1 closes without votes -> default bx, branch [1000, 2000)
  let state = await h.call("state");
  assert.equal(state.poll.decisionId, "d1");
  assert.equal(state.poll.status, "closed");
  assert.deepEqual(state.poll.branch, { episodeId: "bx", start: T0 + 1000, end: T0 + 2000 });
  assert.equal(h.commits.length, 1);
  t.mock.timers.tick(1000); // T0+2000: d1 branch ended, d2 opens at its logical activation time
  state = await h.call("state");
  assert.equal(state.poll.decisionId, "d2");
  assert.equal(state.poll.status, "open");
  assert.equal(state.poll.openedAt, T0 + 2000);
  assert.equal(state.poll.expiresAt, T0 + 3000);
  assert.equal(state.branch, null);
  t.mock.timers.tick(1000); // T0+3000: d2 closes -> bx branch [3000, 4000); d3 at T0+3000 is blocked by that branch
  state = await h.call("state");
  assert.equal(state.poll.decisionId, "d2");
  assert.equal(state.poll.status, "closed");
  assert.deepEqual(state.poll.branch, { episodeId: "bx", start: T0 + 3000, end: T0 + 4000 });
  const status = await h.admin("status");
  const d3 = status.occurrences.find(o => o.decisionId === "d3");
  assert.equal(d3.status, "skipped");
  assert.equal(d3.reason, "branch-active");
  // d9 never activates, not even while bx is on air as a branch.
  assert.equal(status.occurrences.some(o => o.decisionId === "d9"), false);
  assert.equal(h.commits.length, 2);
  // d4 at line 2 (5s) -> [T0+5000, T0+6000) opens after the branches have ended.
  t.mock.timers.tick(2000); // T0+5000
  state = await h.call("state");
  assert.equal(state.poll.decisionId, "d4");
  assert.equal(state.poll.openedAt, T0 + 5000);
  assert.equal(state.poll.expiresAt, T0 + 6000);
  assert.equal((await h.admin("status")).occurrences.some(o => o.decisionId === "d9"), false);
  h.stop();

  // An open manual poll blocks a scheduled decision for that play only.
  const h2 = branchingHarness(t, lifecycle({ at: { line: 1 }, openSeconds: 2, default: "x" }));
  const manual = await h2.admin("poll", { episodeIds: ["bx", "by"], seconds: 5 }, 201);
  assert.equal(manual.poll.kind, "manual");
  t.mock.timers.tick(2000); // decision activation time: manual poll is open
  const blocked = await h2.admin("status");
  const skipped = blocked.occurrences.find(o => o.decisionId === "d1");
  assert.equal(skipped.status, "skipped");
  assert.equal(skipped.reason, "poll-active");
  assert.equal(blocked.poll.kind, "manual");
  t.mock.timers.tick(3000); // manual poll expires without votes -> closed, no schedule change
  assert.equal((await h2.call("state")).poll.status, "closed");
  assert.equal(h2.commits.length, 0);
  h2.stop();
});

test("decision state survives restart mid-poll and during a branch without duplicate commits", async t => {
  useClock(t);
  const fx = lifecycle();
  const h = branchingHarness(t, fx);
  t.mock.timers.tick(2000); // poll open
  const poll = (await h.call("state")).poll;
  const voter = await h.call("state");
  await h.call("vote", { pollId: poll.id, optionId: "x" }, voter.cookie);
  t.mock.timers.tick(500);
  h.stop(); // process exits at T0+2500
  h.start(); // restart before expiry: the open poll, votes and deadline are still intact
  const stillOpen = await h.call("state", undefined, voter.cookie);
  assert.equal(stillOpen.poll.status, "open");
  assert.equal(stillOpen.poll.choice, "x");
  assert.equal(stillOpen.poll.expiresAt, T0 + 5000);
  assert.equal(h.commits.length, 0);
  h.stop();
  t.mock.timers.tick(3500); // wall clock reaches T0+6000, inside [T0+5000, T0+9000)
  h.start(); // restart: the expired poll closes at its logical deadline and commits once
  assert.equal(h.commits.length, 1);
  assert.equal(h.commits[0].start, T0 + 5000);
  assert.equal(h.commits[0].end, T0 + 9000);
  const restored = await h.call("state", undefined, voter.cookie);
  assert.equal(restored.poll.status, "closed");
  assert.equal(restored.poll.winner, "x");
  assert.equal(restored.poll.choice, "x");
  assert.equal(restored.branch.episodeId, "bx");
  assert.equal(restored.branch.remainingMs, 3000);
  await h.call("vote", { pollId: poll.id, optionId: "y" }, (await h.call("state")).cookie, false, 409);
  t.mock.timers.tick(3000); // T0+9000: branch window over, parent resumes at wall-clock position
  assert.equal((await h.call("state")).branch, null);
  assert.equal(current(h.network, fx.stations[0], T0 + 9000).episode.id, "parent");
  assert.equal(current(h.network, fx.stations[0], T0 + 9000).start, T0);
  h.stop();
  t.mock.timers.tick(11000);
  h.restart();
  assert.equal(h.commits.length, 1);
  assert.equal((await h.call("state")).poll.status, "closed");
  h.stop();

  // Downtime across a whole voting window does not replay the decision.
  const lateStart = Date.now();
  const late = branchingHarness(t, lifecycle());
  late.stop();
  t.mock.timers.tick(6000); // past activation (+2s) and expiry (+5s) of the first play
  late.start();
  const skipped = await late.admin("status");
  assert.equal(skipped.poll, null);
  assert.equal(skipped.occurrences.length, 1);
  assert.equal(skipped.occurrences[0].status, "skipped");
  assert.equal(skipped.occurrences[0].reason, "missed");
  assert.equal(late.commits.length, 0);
  // The next play of the parent episode schedules the decision again at its own offset.
  assert.equal(skipped.nextActivation.episodeId, "parent");
  assert.equal(skipped.nextActivation.slotStart, lateStart + 10000);
  assert.equal(skipped.nextActivation.activateAt, lateStart + 12000);
  t.mock.timers.tick(6000); // lateStart + 12000
  const reopened = await late.call("state");
  assert.equal(reopened.poll.status, "open");
  assert.equal(reopened.poll.openedAt, lateStart + 12000);
  assert.equal(reopened.poll.expiresAt, lateStart + 15000);
  late.stop();
});

test("failed branch commits stay closed to voters and self-heal idempotently on restart", async t => {
  useClock(t);
  const fx = lifecycle({ at: { line: 0 }, openSeconds: 1, default: "x" });
  const attempts = [];
  let fail = true;
  const h = branchingHarness(t, {
    ...fx,
    commitDecision: outcome => {
      attempts.push(outcome);
      if (fail) throw new Error("disk full");
      return { episodeId: outcome.episodeId, start: outcome.start, end: outcome.end };
    }
  });
  const poll = (await h.call("state")).poll; // opened at startup (T0)
  assert.equal(poll.expiresAt, T0 + 1000);
  t.mock.timers.tick(1000);
  const failed = await h.call("state");
  assert.equal(failed.poll.status, "failed");
  assert.equal(failed.poll.winner, null);
  assert.equal(failed.poll.effective, "x");
  assert.equal(failed.poll.basis, "default");
  assert.equal(failed.poll.branch, null);
  assert.equal(attempts.length, 1);
  await h.call("vote", { pollId: poll.id, optionId: "y" }, (await h.call("state")).cookie, false, 409);
  await h.call("arm", { decisionId: "d1" }, "", true, 409);
  // Still failing: close reports 409 and does not advance the closed timestamp or outcome.
  await h.admin("close", { pollId: poll.id }, 409);
  assert.equal(attempts.length, 2);
  assert.deepEqual(attempts[1], attempts[0]);
  t.mock.timers.tick(3000);
  h.stop();
  fail = false;
  h.start(); // startup retry uses the same poll ID and logical window
  assert.equal(attempts.length, 3);
  assert.deepEqual(attempts[2], attempts[0]);
  assert.equal(attempts[0].start, T0 + 1000);
  assert.equal(attempts[0].end, T0 + 5000);
  const healed = await h.call("state");
  assert.equal(healed.poll.status, "closed");
  assert.equal(healed.poll.committed, true);
  assert.deepEqual(healed.poll.branch, { episodeId: "bx", start: T0 + 1000, end: T0 + 5000 });
  h.stop();
});

// ---------- Full server integration (network + audience + universe in one process) ----------

function serverHarness(t) {
  const dir = mkdtempSync(join(tmpdir(), "branch-server-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  let route;
  function start() {
    route = createNetwork(dir, {
      send(res, status, data) {
        res.writeHead(status, { "Content-Type": "application/json" });
        res.end(typeof data === "string" ? data : JSON.stringify(data));
      },
      readBody: async req => req.body ?? {},
      assets: { loadCatalog: async () => ({}), fetchCached: async () => { throw new Error("unavailable"); } },
      serveFile: () => false
    });
    return route;
  }
  start();
  async function call(method, path, body, { viewer = false, cookie = "", expected = 200 } = {}) {
    let code, payload;
    const headers = {};
    const res = {
      writableEnded: false, headersSent: false,
      setHeader(key, value) { headers[key.toLowerCase()] = value; },
      writeHead(status, extra) {
        code = status; this.headersSent = true;
        for (const [key, value] of Object.entries(extra || {})) headers[key.toLowerCase()] = value;
      },
      end(data) { payload = data; this.writableEnded = true; }
    };
    const req = { method, headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) }, body, socket: {} };
    await route(req, res, new URL(path, "http://127.0.0.1"), viewer);
    assert.equal(code, expected, `${method} ${path}: ${typeof payload === "string" ? payload.slice(0, 300) : JSON.stringify(payload)}`);
    if (typeof payload === "string" && headers["content-type"]?.includes("json")) payload = JSON.parse(payload);
    return { data: payload, headers };
  }
  const api = async (path, body, options) => (await call(body === undefined ? "GET" : "POST", path, body, options)).data;
  return {
    dir, call, api,
    stop: () => route.close?.(),
    restart: () => { route.close?.(); start(); }
  };
}

test("winning branch airs in its window, resumes parent, publishes winner canon and recovers across restart", async t => {
  useClock(t);
  const s = serverHarness(t);
  t.after(() => s.stop());
  let net = await s.api("/api/tv");
  assert.deepEqual(net.branches, []);
  const parent = makeEpisode("parent", [4, 3, 3], {
    title: "Crossroads", decisions: [{
      id: "bridge", title: "Cross the bridge?", detail: "The audience chooses.", at: { line: 1 }, openSeconds: 2, default: "cross",
      options: [{ id: "cross", label: "Cross the bridge", episodeId: "path-bridge" }, { id: "stay", label: "Stay ashore", episodeId: "path-shore" }]
    }]
  });
  const bridge = makeEpisode("path-bridge", [2], { title: "Path: Bridge" });
  const shore = makeEpisode("path-shore", [2], { title: "Path: Shore" });
  let saved = await s.api("/api/tv", { revision: net.revision, operations: [
    { type: "episode.save", episode: bridge }, { type: "episode.save", episode: shore }, { type: "episode.save", episode: parent }
  ] });
  const oldFirst = saved.stations.find(st => st.id === "ch1").playlist[0];
  saved = await s.api("/api/tv", { revision: saved.revision, operations: [{ type: "station.take", stationId: "ch1", episodeId: "parent" }] });
  const taken = saved.stations.find(st => st.id === "ch1");
  assert.equal(taken.start, T0);
  assert.equal(taken.playlist[0], "parent");
  // Continuity proposals for the winner, the loser and the parent.
  await s.api("/api/universe/events", { episodeId: "path-shore", witnesses: ["May", "Jo"], summary: "Crossed the shore", relationship: { from: "May", to: "Jo", label: "Allies" } });
  await s.api("/api/universe/events", { episodeId: "path-bridge", witnesses: ["Jo", "May"], summary: "Took the bridge", relationship: { from: "Jo", to: "May", label: "Rivals" } });
  await s.api("/api/universe/events", { episodeId: "parent", witnesses: ["May"], summary: "Stayed on the parent path" });
  assert.deepEqual((await s.api("/api/universe/state")).relationships, []);
  // Before activation: no poll yet.
  t.mock.timers.tick(3999);
  const before = await s.call("GET", "/api/audience/state?stationId=ch1", undefined, { viewer: true });
  assert.equal(before.data.poll, null);
  t.mock.timers.tick(1); // T0+4000
  const openedRes = await s.call("GET", "/api/audience/state?stationId=ch1", undefined, { viewer: true });
  const opened = openedRes.data;
  const cookieA = openedRes.headers["set-cookie"].split(";")[0];
  assert.equal(opened.poll.kind, "decision");
  assert.equal(opened.poll.status, "open");
  assert.equal(opened.poll.openedAt, T0 + 4000);
  assert.equal(opened.poll.expiresAt, T0 + 6000);
  assert.equal(opened.poll.title, "Cross the bridge?");
  assert.deepEqual(opened.poll.options.map(o => [o.label, o.title, o.episodeId]), [["Cross the bridge", "Path: Bridge", "path-bridge"], ["Stay ashore", "Path: Shore", "path-shore"]]);
  const pollId = opened.poll.id;
  const cookieB = (await s.call("GET", "/api/audience/state?stationId=ch1", undefined, { viewer: true })).headers["set-cookie"].split(";")[0];
  const cookieC = (await s.call("GET", "/api/audience/state?stationId=ch1", undefined, { viewer: true })).headers["set-cookie"].split(";")[0];
  const vote = (cookie, optionId, expected = 200) => s.call("POST", "/api/audience/vote", { stationId: "ch1", pollId, optionId }, { viewer: true, cookie, expected });
  const cookieD = (await s.call("GET", "/api/audience/state?stationId=ch1", undefined, { viewer: true })).headers["set-cookie"].split(";")[0];
  await vote(cookieA, "stay");
  await vote(cookieD, "missing", 400);
  await vote(cookieB, "cross");
  await vote(cookieC, "stay");
  await vote(cookieA, "stay", 409);
  await s.call("POST", "/api/audience/vote", { stationId: "ch1", pollId, optionId: "stay" }, { viewer: true, expected: 403 });
  await s.call("POST", "/api/audience/arm", { stationId: "ch1", decisionId: "bridge" }, { viewer: true, cookie: cookieA, expected: 403 });
  await s.call("GET", "/api/audience/status?stationId=ch1", undefined, { viewer: true, expected: 403 });
  // Mid-poll the viewer state shows counts and own choice; guide still shows the parent schedule.
  const mid = await s.api("/api/audience/state?stationId=ch1", undefined, { viewer: true });
  assert.equal(mid.poll.choice, null);
  assert.deepEqual(mid.poll.options.map(o => o.count), [1, 2]);
  const midA = await s.api("/api/audience/state?stationId=ch1", undefined, { viewer: true, cookie: cookieA });
  assert.equal(midA.poll.choice, "stay");
  assert.equal(midA.branch, null);
  // Auto-close at expiry.
  t.mock.timers.tick(2000); // T0+6000
  const closedRes = await s.call("GET", "/api/audience/state?stationId=ch1", undefined, { viewer: true, cookie: cookieA });
  const closed = closedRes.data;
  assert.equal(closed.poll.status, "closed");
  assert.equal(closed.poll.winner, "stay");
  assert.equal(closed.poll.effective, "stay");
  assert.equal(closed.poll.basis, "votes");
  assert.deepEqual(closed.poll.branch, { episodeId: "path-shore", start: T0 + 6000, end: T0 + 8000 });
  assert.equal(closed.branch.pollId, pollId);
  assert.equal(closed.branch.episodeId, "path-shore");
  assert.equal(closed.branch.episodeTitle, "Path: Shore");
  assert.equal(closed.branch.remainingMs, 2000);
  assert.equal(closed.branch.optionId, "stay");
  assert.equal(closed.branch.parentEpisodeId, "parent");
  // Late votes after closure are refused.
  const cookieLate = (await s.call("GET", "/api/audience/state?stationId=ch1", undefined, { viewer: true })).headers["set-cookie"].split(";")[0];
  await vote(cookieLate, "stay", 409);
  // Viewer snapshot now carries the branch episode even though it is not on the station playlist.
  const viewerNet = await s.api("/api/tv", undefined, { viewer: true });
  const ch1 = viewerNet.stations.find(st => st.id === "ch1");
  assert.deepEqual(viewerNet.branches, [viewerNet.branches[0]]);
  assert.equal(viewerNet.branches[0].pollId, pollId);
  assert.equal(viewerNet.branches[0].episodeId, "path-shore");
  assert.ok(viewerNet.episodes.some(e => e.id === "path-shore"), "viewer snapshot must include the branch episode");
  assert.equal(current(viewerNet, ch1, T0 + 5000).episode.id, "parent");
  assert.equal(current(viewerNet, ch1, T0 + 6000).episode.id, "path-shore");
  assert.equal(current(viewerNet, ch1, T0 + 6000).start, T0 + 6000);
  assert.equal(current(viewerNet, ch1, T0 + 7000).branch.pollId, pollId);
  assert.equal(current(viewerNet, ch1, T0 + 7999).episode.id, "path-shore");
  // Branch ends at T0+8000 and the parent resumes mid-episode at the correct wall-clock position.
  const resumed = current(viewerNet, ch1, T0 + 8000);
  assert.equal(resumed.episode.id, "parent");
  assert.equal(resumed.start, T0);
  assert.equal(resumed.end, T0 + 10000);
  assert.equal(resumed.branch, undefined);
  assert.equal(current(viewerNet, ch1, T0 + 9999).episode.id, "parent");
  // The losing branch never airs. Next playlist item starts at T0+10000 (no swallowed time).
  for (const at of [T0, T0 + 3999, T0 + 4000, T0 + 5000, T0 + 5999, T0 + 6000, T0 + 7000, T0 + 8000, T0 + 9999, T0 + 10000]) {
    assert.notEqual(current(viewerNet, ch1, at).episode.id, "path-bridge");
  }
  const following = current(viewerNet, ch1, T0 + 10000);
  assert.equal(following.episode.id, oldFirst);
  assert.equal(following.start, T0 + 10000);
  assert.equal(viewerNet.branches.some(b => b.episodeId === "path-bridge"), false);
  // Only the winning branch's canon published; the parent and loser proposals stay pending.
  const universe = await s.api("/api/universe/state");
  const byId = Object.fromEntries(universe.events.map(e => [e.summary, e]));
  assert.equal(byId["Crossed the shore"].status, "published");
  assert.equal(byId["Crossed the shore"].pollId, pollId);
  assert.equal(byId["Crossed the shore"].episodeId, "path-shore");
  assert.equal(byId["Took the bridge"].status, "proposed");
  assert.equal(byId["Stayed on the parent path"].status, "proposed");
  assert.deepEqual(universe.relationships, [{ from: "May", to: "Jo", label: "Allies", eventId: byId["Crossed the shore"].id }]);
  assert.deepEqual((await s.api("/api/universe/knowledge?name=Jo")).events.map(e => e.summary), ["Crossed the shore"]);
  assert.deepEqual((await s.api("/api/universe/knowledge?name=May")).events.map(e => e.summary), ["Crossed the shore"]);
  // Branch window end: viewer UI state clears the live branch, poll keeps the result.
  t.mock.timers.tick(2000); // T0+8000
  const afterBranch = await s.api("/api/audience/state?stationId=ch1", undefined, { viewer: true, cookie: cookieA });
  assert.equal(afterBranch.branch, null);
  assert.equal(afterBranch.poll.status, "closed");
  assert.equal(afterBranch.poll.winner, "stay");
  assert.equal(afterBranch.poll.branch.episodeId, "path-shore");
  assert.equal((await s.api("/api/audience/status?stationId=ch1")).branch, null);
  const operatorNet = await s.api("/api/tv");
  const revisionAtClose = operatorNet.revision;
  assert.equal(operatorNet.branches.length, 1);
  await vote(cookieLate, "stay", 409);
  // Restart after the branch: persisted window, revision and canon are unchanged.
  s.restart();
  const restoredNet = await s.api("/api/tv");
  assert.equal(restoredNet.revision, revisionAtClose);
  assert.deepEqual(restoredNet.branches, operatorNet.branches);
  const restoredViewer = await s.api("/api/tv", undefined, { viewer: true });
  assert.equal(current(restoredViewer, restoredViewer.stations.find(st => st.id === "ch1"), T0 + 8500).episode.id, "parent");
  const restoredUniverse = await s.api("/api/universe/state");
  assert.deepEqual(restoredUniverse.events.map(e => e.status), ["published", "proposed", "proposed"]);
  assert.equal(restoredUniverse.relationships.length, 1);
  assert.equal((await s.api("/api/audience/state?stationId=ch1", undefined, { viewer: true, cookie: cookieA })).branch, null);
  t.mock.timers.tick(5000);
  assert.equal((await s.api("/api/tv")).revision, revisionAtClose);

  // Crash window: the branch and canon were persisted, but the poll was still marked failed/uncommitted
  // and the winner receipt unpublished. Restart must heal the poll without duplicating branch or canon.
  const audienceFile = join(s.dir, "audience.json"), networkFile = join(s.dir, "network.json");
  const audienceState = JSON.parse(readFileSync(audienceFile, "utf8"));
  const room = audienceState.rooms.find(r => r.stationId === "ch1");
  room.poll = { ...room.poll, status: "failed", committed: false, branch: null };
  writeFileSync(audienceFile, JSON.stringify(audienceState));
  const networkState = JSON.parse(readFileSync(networkFile, "utf8"));
  networkState.winners[0].published = false;
  writeFileSync(networkFile, JSON.stringify(networkState));
  s.restart();
  const healedNet = await s.api("/api/tv");
  assert.equal(healedNet.revision, revisionAtClose);
  assert.equal(healedNet.branches.length, 1);
  const healedPoll = (await s.api("/api/audience/state?stationId=ch1", undefined, { viewer: true })).poll;
  assert.equal(healedPoll.status, "closed");
  assert.equal(healedPoll.committed, true);
  assert.equal(healedPoll.branch.episodeId, "path-shore");
  const healedUniverse = await s.api("/api/universe/state");
  assert.equal(healedUniverse.events.filter(e => e.pollId === pollId).length, 1);
  assert.equal(healedUniverse.events.filter(e => e.status === "published").length, 1);
  assert.equal(healedUniverse.relationships.length, 1);
  const persistedNetwork = JSON.parse(readFileSync(networkFile, "utf8"));
  assert.equal(persistedNetwork.winners[0].published, true);
  const persistedUniverse = JSON.parse(readFileSync(join(s.dir, "universe.json"), "utf8"));
  assert.equal(persistedUniverse.publications.filter(p => p.pollId === pollId).length, 1);
  s.restart();
  assert.equal((await s.api("/api/tv")).revision, revisionAtClose);
  assert.equal((await s.api("/api/universe/state")).events.filter(e => e.status === "published").length, 1);

  // Manual whole-episode polls still take over the station and can be armed while no branch airs.
  const now = Date.now();
  const manual = await s.api("/api/audience/poll", { stationId: "ch1", episodeIds: ["parent", "path-bridge"], seconds: 5 }, { expected: 201 });
  assert.equal(manual.poll.kind, "manual");
  const cookieManual = (await s.call("GET", "/api/audience/state?stationId=ch1", undefined, { viewer: true })).headers["set-cookie"].split(";")[0];
  await s.api("/api/audience/vote", { stationId: "ch1", pollId: manual.poll.id, episodeId: "path-bridge" }, { viewer: true, cookie: cookieManual });
  await s.api("/api/audience/close", { stationId: "ch1", pollId: manual.poll.id });
  const takenNet = await s.api("/api/tv");
  const ch1After = takenNet.stations.find(st => st.id === "ch1");
  assert.equal(ch1After.playlist[0], "path-bridge");
  assert.equal(ch1After.start, Date.now());
  assert.equal(current(takenNet, ch1After, Date.now()).episode.id, "path-bridge");
  assert.equal(takenNet.branches.length, 1);
  assert.ok(Date.now() >= now);
});

test("real server: viewer allowlist, agent arm/vote/close, branch airing, canon and restart over HTTP", { timeout: 30000 }, async t => {
  const data = mkdtempSync(join(tmpdir(), "branch-http-"));
  t.after(() => rmSync(data, { recursive: true, force: true }));
  const port = 27000 + Math.floor(Math.random() * 1500), viewerPort = port + 1, agentPort = port + 2;
  const token = "branch-test-token";
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, TEMP: process.env.TEMP, TMP: process.env.TMP, TMPDIR: process.env.TMPDIR,
    DATA_DIR: data, HOSTS: "127.0.0.1", PORT: String(port), VIEWER_PORT: String(viewerPort),
    TV_AGENT_PORT: String(agentPort), TV_AGENT_TOKEN: token, TV_AGENT_SCOPES: "edit,schedule,moderate,continuity"
  };
  let child;
  async function start() {
    child = spawn(process.execPath, ["server.mjs"], { env, stdio: ["ignore", "pipe", "inherit"] });
    await Promise.race([once(child.stdout, "data"), once(child, "exit").then(() => { throw new Error("server start failed"); })]);
  }
  async function stop() {
    if (!child || child.exitCode !== null || child.signalCode) return;
    const exit = once(child, "exit");
    child.kill();
    await exit;
  }
  t.after(stop);
  await start();
  async function call(host, path, body, { expected = 200, auth = null, cookie = "" } = {}) {
    const headers = { "Content-Type": "application/json", Connection: "close" };
    if (auth) headers.authorization = `Bearer ${auth}`;
    if (cookie) headers.cookie = cookie;
    const res = await fetch(`http://127.0.0.1:${host}${path}`, {
      method: body !== undefined ? "POST" : "GET", headers, body: body !== undefined ? JSON.stringify(body) : undefined
    });
    const text = await res.text();
    assert.equal(res.status, expected, `${path}: ${text.slice(0, 240)}`);
    let parsed = text;
    if (res.headers.get("content-type")?.includes("json")) parsed = JSON.parse(text);
    return { data: parsed, headers: res.headers };
  }
  const bot = async (path, body, opts) => (await call(agentPort, path, body, { ...opts, auth: opts?.auth === null ? null : token })).data;
  const viewer = (path, body, opts) => call(viewerPort, path, body, opts);

  // The viewer listener allowlist includes the shared branching module used by /lib/schedule.mjs.
  const page = await viewer("/", undefined, { expected: 200 });
  assert.match(page.data, /RizzTV/);
  const shared = await viewer("/lib/branching.mjs", undefined, { expected: 200 });
  assert.match(shared.headers.get("content-type") || "", /javascript/);
  assert.match(shared.data, /resolveDecisionOutcome/);
  await viewer("/api/audience/status?stationId=ch1", undefined, { expected: 403 });
  await viewer("/api/audience/arm", { stationId: "ch1", decisionId: "d1" }, { expected: 403 });
  await viewer("/api/universe/state", undefined, { expected: 403 });

  const ep = (id, title, seconds, extra = {}) => ({
    id, title, kind: "talk", cast: ["May", "Jo"],
    lines: seconds.map((duration, i) => ({ speaker: i % 2, text: `${title} line ${i + 1}.`, duration, shot: "auto" })), ...extra
  });
  const parent = ep("parent", "Crossroads", [2, 2, 2], {
    decisions: [{
      id: "d1", title: "Which way?", at: { line: 1 }, openSeconds: 60, default: "x",
      options: [{ id: "x", label: "Stay", episodeId: "path-shore" }, { id: "y", label: "Cross", episodeId: "path-bridge" }]
    }]
  });
  const shore = ep("path-shore", "Path: Shore", [2]);
  const bridge = ep("path-bridge", "Path: Bridge", [2]);
  let net = await bot("/api/tv");
  net = await bot("/api/tv", { revision: net.revision, operations: [
    { type: "episode.save", episode: parent }, { type: "episode.save", episode: shore }, { type: "episode.save", episode: bridge }
  ] });
  const commands = await bot("/api/tv/commands");
  assert.equal(commands.branching.endpoints.arm, "POST /api/audience/arm");
  assert.equal(commands.branching.example.id, "bridge");
  assert.match(commands.commands.find(c => c.type === "episode.save").fields.episode.decisions, /decisions|\[\{id/);
  const ch1 = net.stations.find(s => s.id === "ch1");
  net = await bot("/api/tv", { revision: net.revision, operations: [{ type: "station.save", station: { ...ch1, playlist: ["parent"], start: Date.now() } }] });
  await bot("/api/universe/events", { episodeId: "path-shore", witnesses: ["May", "Jo"], summary: "Took the shore", relationship: { from: "May", to: "Jo", label: "Allies" } });
  await bot("/api/universe/events", { episodeId: "path-bridge", witnesses: ["May", "Jo"], summary: "Took the bridge", relationship: { from: "May", to: "Jo", label: "Rivals" } });

  // Agent with the moderate scope arms the decision immediately; 1s window closes unattended.
  const armedAt = Date.now();
  const armed = await bot("/api/audience/arm", { stationId: "ch1", episodeId: "parent", decisionId: "d1", seconds: 1 }, { expected: 201 });
  assert.equal(armed.poll.kind, "decision");
  assert.equal(armed.poll.status, "open");
  const pollId = armed.poll.id;
  const status = await bot("/api/audience/status?stationId=ch1");
  assert.equal(status.armed.at(-1).pollId, pollId);
  assert.equal(status.poll.id, pollId);
  const cookieA = (await viewer("/api/audience/state?stationId=ch1")).headers.get("set-cookie").split(";")[0];
  const cookieB = (await viewer("/api/audience/state?stationId=ch1")).headers.get("set-cookie").split(";")[0];
  const cookieC = (await viewer("/api/audience/state?stationId=ch1")).headers.get("set-cookie").split(";")[0];
  const vote = (cookie, optionId, expected = 200) => viewer("/api/audience/vote", { stationId: "ch1", pollId, optionId }, { expected, cookie });
  await vote(cookieA, "x");
  await vote(cookieB, "y");
  await vote(cookieC, "x");
  await vote(cookieA, "x", 409);
  let closed;
  for (let i = 0; i < 60; i++) {
    const state = await viewer("/api/audience/state?stationId=ch1", undefined, { cookie: cookieA }).then(r => r.data);
    if (state.poll.status !== "open") { closed = state; break; }
    await delay(100);
  }
  assert.ok(closed, "decision poll should auto-close");
  assert.equal(closed.poll.status, "closed");
  assert.equal(closed.poll.winner, "x");
  assert.equal(closed.poll.basis, "votes");
  const window = closed.poll.branch;
  assert.equal(window.episodeId, "path-shore");
  assert.equal(window.end - window.start, 2000);
  assert.ok(window.start >= armedAt + 900 && window.start <= armedAt + 5000, `branch window starts at expiry (${window.start - armedAt}ms after arm)`);
  // Viewer snapshot now carries the branch episode and overlays the branch for its bounded window.
  const viewerNet = (await viewer("/api/tv", undefined, { expected: 200 })).data;
  const viewerCh1 = viewerNet.stations.find(s => s.id === "ch1");
  assert.equal(viewerNet.branches.length, 1);
  assert.ok(viewerNet.episodes.some(e => e.id === "path-shore"));
  assert.equal(current(viewerNet, viewerCh1, window.start - 1).episode.id, "parent");
  assert.equal(current(viewerNet, viewerCh1, window.start + 100).episode.id, "path-shore");
  assert.equal(current(viewerNet, viewerCh1, window.end - 1).episode.id, "path-shore");
  const resumed = current(viewerNet, viewerCh1, window.end);
  assert.equal(resumed.episode.id, "parent");
  assert.equal((window.end - resumed.start) % 6000, (window.end - viewerCh1.start) % 6000);
  for (const at of [window.start - 1, window.start + 100, window.end - 1, window.end]) {
    assert.notEqual(current(viewerNet, viewerCh1, at).episode.id, "path-bridge");
  }
  await vote(cookieA, "x", 409);
  // Only the winning branch's canon published, keyed to the poll ID.
  const canon = await bot("/api/universe/state");
  const published = canon.events.find(e => e.status === "published");
  assert.equal(published.summary, "Took the shore");
  assert.equal(published.pollId, pollId);
  assert.deepEqual(canon.events.filter(e => e.status === "proposed").map(e => e.summary), ["Took the bridge"]);
  assert.deepEqual(canon.relationships.map(r => r.label), ["Allies"]);
  // The bounded branch window ends and viewers return to the parent at wall-clock position.
  const remaining = window.end - Date.now();
  if (remaining > 0) await delay(remaining + 120);
  const afterNet = (await viewer("/api/tv", undefined, { expected: 200 })).data;
  assert.equal(current(afterNet, afterNet.stations.find(s => s.id === "ch1"), Date.now()).episode.id, "parent");
  const afterState = (await viewer("/api/audience/state?stationId=ch1", undefined, { cookie: cookieA })).data;
  assert.equal(afterState.branch, null);
  assert.equal(afterState.poll.status, "closed");
  assert.equal(afterState.poll.winner, "x");
  // A real process restart keeps branch history, poll outcome and canon without duplicates.
  const beforeRestart = await bot("/api/tv");
  await stop();
  await start();
  const afterRestart = await bot("/api/tv");
  assert.equal(afterRestart.revision, beforeRestart.revision);
  assert.deepEqual(afterRestart.branches, beforeRestart.branches);
  const canonRestart = await bot("/api/universe/state");
  assert.deepEqual(canonRestart.events.map(e => e.status), ["published", "proposed"]);
  assert.equal(canonRestart.events.filter(e => e.pollId === pollId).length, 1);
  assert.equal(canonRestart.relationships.length, 1);
  const pollRestart = (await viewer("/api/audience/state?stationId=ch1", undefined, { cookie: cookieA })).data.poll;
  assert.equal(pollRestart.status, "closed");
  assert.equal(pollRestart.winner, "x");
  assert.equal(pollRestart.branch.episodeId, "path-shore");
});

test('branch option offsets start at a shared-prefix divergence and resume the parent on time', () => {
  const choice = { id: 'skip', label: 'Skip the shared intro', episodeId: 'branch', offset: 10 };
  const parent = episode({ ...makeEpisode('parent', [20]), decisions: [{ id: 'fork', at: { line: 0, offset: 5 }, openSeconds: 10,
    options: [choice, { id: 'other', label: 'Other', episodeId: 'branch2', offset: 0 }] }] });
  assert.equal(parent.decisions[0].options[0].offset, 10);
  const branch = episode(makeEpisode('branch', [20])), branch2 = episode(makeEpisode('branch2', [20]));
  const outcome = resolveDecisionOutcome({ default: null, options: [{ ...choice, count: 3 }, { id: 'other', label: 'Other', episodeId: 'branch2', offset: 0, count: 1 }] }, [parent, branch, branch2]);
  assert.equal(outcome.episodeId, 'branch'); assert.equal(outcome.effective, 'skip');
  const station = { id: 'one', enabled: true, start: T0, playlist: ['parent'] };
  const network = { version: 1, episodes: [parent, branch, branch2], stations: [station],
    branches: [{ stationId: 'one', pollId: 'p', decisionId: 'fork', optionId: 'skip', label: 'Skip', episodeId: 'branch',
      offsetMs: 10000, start: T0 + 15000, end: T0 + 25000 }] };
  const at = schedule(network, station);
  const hit = at(T0 + 15000);
  assert.equal(hit.episode.id, 'branch');
  assert.equal(hit.start, T0 + 5000);
  assert.equal(hit.end, T0 + 25000);
  assert.equal((T0 + 15000 - hit.start) / 1000, 10, 'local episode time begins at the divergence offset');
  assert.equal(at(T0 + 24999).episode.id, 'branch');
  assert.equal(at(T0 + 25000).episode.id, 'parent', 'parent resumes at the wall-clock loop position');
  assert.equal(at(T0 + 25000).start, T0 + 20000);
  assert.throws(() => episode({ ...makeEpisode('bad', [5]), decisions: [{ id: 'd', at: { line: 0 }, openSeconds: 5,
    options: [{ id: 'a', label: 'A', episodeId: 'x', offset: -1 }, { id: 'b', label: 'B', episodeId: 'y' }] }] }), /offset/);
});
