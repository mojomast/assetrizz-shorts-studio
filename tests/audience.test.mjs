import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, cpSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { createAudience } from "../server/audience.mjs";

const network = () => ({ stations: [{id:"one"}, {id:"two"}], episodes: ["a","b","c"].map(id => ({id,title:id})) });
const setup = (t, commit = () => {}) => {
  const dir = mkdtempSync(join(tmpdir(), "audience-"));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  let route = createAudience(dir, network, commit);
  async function call(action, body, cookie = "", operator = false, expected = 200) {
    let result, issued;
    const res = {
      setHeader(key,value) { if (key === "Set-Cookie") issued = value.split(";")[0]; },
      writeHead(code) { assert.equal(code, expected, action); },
      end(data) { result = JSON.parse(data); }
    };
    const req = { method: body ? "POST" : "GET", headers: { cookie } };
    const url = new URL(action, "http://local/api/audience/");
    assert.equal(await route(req,res,url,body && {stationId:"one",...body},operator),true);
    return {...result,cookie:issued};
  }
  const admin = (action, body, expected) => call(action, body, "", true, expected);
  return {call, admin, dir, restart: () => { route = createAudience(dir, network, commit); }};
};

test("chat requires moderation, isolates stations and withholds viewer identifiers", async t => {
  const {call,admin,restart} = setup(t);
  const {cookie} = await call("state");
  const text = "<script>hello</script>";
  await call("chat",{text:"  "},cookie,false,400);
  const {id} = await call("chat",{text},cookie,false,202);
  await call("control",undefined,cookie,false,403);
  const approval = {messageId:id,decision:"approve"};
  await call("moderate",approval,cookie,false,403);
  assert.deepEqual((await call("state")).messages,[]);
  restart();
  assert.equal((await admin("control")).messages[0].id,id);
  await admin("moderate",approval);
  assert.deepEqual((await call("state?stationId=two")).messages,[]);
  const message = (await call("state")).messages[0];
  assert.equal(message.text,text);
  assert.ok(!("viewer" in message));
  await admin("moderate",{messageId:id,decision:"remove"});
  assert.deepEqual((await call("state")).messages,[]);
});

test("only prepared episodes; one signed cookie vote per poll; tie follows ballot order", async t => {
  const commits = [];
  const {call,admin} = setup(t,(...args) => commits.push(args));
  const config = {episodeIds:["b","a"],seconds:60};
  await call("poll",config,"",false,403);
  for (const episodeIds of [["a","a"],["a","missing"],["a"]]) await admin("poll",{...config,episodeIds},400);
  const {poll:{id:pollId}} = await admin("poll",config,201);
  await admin("poll",config,409);
  const {cookie} = await call("state");
  const vote = {pollId,episodeId:"a"};
  await call("vote",vote,cookie+"bad",false,403);
  await call("vote",{...vote,episodeId:"c"},cookie,false,400);
  await call("vote",vote,cookie);
  await call("vote",vote,cookie,false,409);
  const {poll} = await call("state",undefined,cookie);
  assert.equal(poll.choice,"a");
  assert.ok(!("votes" in poll));
  await call("vote",{pollId,episodeId:"b"},(await call("state")).cookie);
  await call("close",{pollId},cookie,false,403);
  await admin("close",{pollId});
  await admin("close",{pollId},409);
  for (const action of ["close","cancel"]) {
    const {poll} = await admin("poll",config,201);
    await call("vote",vote,cookie,false,409);
    await admin(action,{pollId:poll.id});
  }
  assert.deepEqual(commits,[["one","b",pollId]]);
});

test("expiry runs unattended from restored state; failure locks voting until operator retry", async t => {
  const source = setup(t);
  const {poll:{id:pollId}} = await source.admin("poll",{episodeIds:["a","b"],seconds:1},201);
  const vote = {pollId,episodeId:"a"};
  const {cookie} = await source.call("state");
  await source.call("vote",vote,cookie);
  const attempts = [];
  const restored = setup(t,(...args) => {
    attempts.push(args);
    if (attempts.length === 1) throw Error("offline");
  });
  cpSync(source.dir,restored.dir,{recursive:true});
  await source.admin("cancel",{pollId});
  restored.restart();
  await delay(1200);
  assert.deepEqual(attempts,[["one","a",pollId]]);
  const {poll} = await restored.call("state",undefined,cookie);
  assert.equal(poll.choice,"a");
  assert.equal(poll.status,"failed");
  await restored.call("vote",vote,(await restored.call("state")).cookie,false,409);
  await restored.admin("close",{pollId});
  assert.equal((await restored.call("state")).poll.status,"closed");
  assert.deepEqual(attempts[1],attempts[0]);
});
