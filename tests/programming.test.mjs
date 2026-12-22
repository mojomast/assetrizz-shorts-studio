import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeProgramming, scheduledIds, schedule, xmltv } from '../lib/schedule.mjs';

const episodes = ['loop','weekly','special'].map(id => ({id, title:id, kind:'talk', lines:[{duration:23}]}));
const monday = Date.parse('2026-02-02T12:00Z');
const slot = {day:1, start:'12:00', minutes:10, episodeId:'weekly'};
const special = {start:monday + 60000, minutes:2, episodeId:'special'};
const config = {timeZone:'UTC', slots:[slot], overrides:[special]};
const station = (programming, extra) => ({id:'one', name:'One', number:1, enabled:true, start:monday-5000,
  playlist:['loop'], programming:normalizeProgramming(programming), ...extra});

test('optional programming validates wall times, bounds, locks and week-wrap overlaps', () => {
  assert.equal(normalizeProgramming(undefined), undefined);
  assert.deepEqual(scheduledIds({}), []);
  assert.deepEqual(scheduledIds(station(config)), ['weekly','special']);
  for (const bad of [null, {}, {timeZone:'Mars/Olympus'}, {...config, overrides:[special,special]},
    {...config, overrides:[{...special,start:'tomorrow'}]}, {...config, slots:[{...slot,day:6,start:'23:58'}, {...slot,day:0,start:'00:01'}]},
    ...[{minutes:0},{minutes:1441},{minutes:1.5},{day:7},{start:'24:00'},{locked:1},{episodeId:'../'}]
      .map(invalid => ({...config,slots:[{...slot,...invalid}]}))]) assert.throws(() => normalizeProgramming(bad));
});

test('guide and playback agree at hard cuts; interruptions and gaps restart cleanly', () => {
  const s = station(config);
  const at = schedule({episodes}, s);
  assert.equal(at(s.start-1), null);
  assert.equal(at(s.start).end, monday);
  assert.deepEqual(at(monday+59999), {episode:episodes[1], start:monday+46000, end:special.start});
  assert.equal(at(special.start).episode.id, 'special');
  assert.deepEqual(at(monday+180000), {episode:episodes[1], start:monday+180000, end:monday+203000});
  assert.equal(at(monday+600000).episode.id, 'loop');
  const xml = xmltv({episodes, stations:[s]}, monday-1, special.start+1);
  assert.match(xml, /stop="20260202120000 \+0000" channel="one"><title>loop/);
  assert.match(xml, /start="20260202120100 \+0000".*<title>special/);
  assert.equal(at(monday+70*86400000+60000).episode.id, 'weekly');
  assert.equal(at(special.start).episode.id, 'special');
});

test('locks suppress overrides without introducing cuts, but take always wins', () => {
  const locked = {...config, slots:[{...slot, locked:true}]};
  const at = schedule({episodes}, station(locked));
  assert.equal(at(special.start).start, monday+46000);
  const takeUntil = special.start + 23000;
  const take = schedule({episodes}, station(locked, {start:special.start, takeUntil}));
  assert.equal(take(takeUntil-1).episode.id, 'loop');
  assert.deepEqual(take(takeUntil), {episode:episodes[1],start:takeUntil,end:takeUntil+23000});
});

test('New York spring gap skips missing minutes, autumn fold airs both occurrences', () => {
  function play(start) {
    const s = station({timeZone:'America/New_York', slots:[{...slot,day:0,start}]});
    const at = schedule({episodes}, s);
    return iso => at(Date.parse(iso)).episode.id;
  }
  const spring = play('02:10');
  assert.equal(spring('2026-03-01T07:10Z'), 'weekly');
  assert.equal(spring('2026-03-08T07:10Z'), 'loop');
  assert.equal(spring('2026-03-15T06:10Z'), 'weekly');
  const autumn = play('01:15');
  assert.equal(autumn('2026-11-01T05:15Z'), 'weekly');
  assert.equal(autumn('2026-11-01T05:25Z'), 'loop');
  assert.equal(autumn('2026-11-01T06:15Z'), 'weekly');
});

test('XMLTV skips off-air gaps when the playlist is empty', () => {
  const s = station(config, {playlist:[]});
  assert.match(xmltv({episodes,stations:[s]},s.start,monday+1), /<title>weekly/);
  assert.equal(schedule({episodes}, {...s,enabled:false})(monday), null);
});
