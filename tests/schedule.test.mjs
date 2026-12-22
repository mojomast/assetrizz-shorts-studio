import test from 'node:test';
import assert from 'node:assert/strict';
import { current, xmltv } from '../lib/schedule.mjs';

const a = { id: 'a', title: 'A & <B>', kind: 'news', lines: [{ duration: 1.2 }, { duration: 0.8 }] };
const b = { id: 'b', title: 'B', kind: 'drama', lines: [{ duration: 1.5 }] };
const station = { id: 'r"1', name: 'Rock & Roll', number: 1, enabled: true, start: 1000, playlist: ['a', 'missing', 'b', 'a'] };
const network = { episodes: [a, b], stations: [station, { ...station, id: 'hidden', enabled: false }] };

test('half-open slots, repeated IDs and large jumps stay anchored', () => {
  const at = time => current(network, station, time);
  assert.equal(at(999), null);
  assert.deepEqual(at(1000), { episode: a, start: 1000, end: 3000 });
  assert.deepEqual(at(3000), { episode: b, start: 3000, end: 4500 });
  assert.deepEqual(at(6499), { episode: a, start: 4500, end: 6500 });
  const t = 1000 + 5500 * 1e9;
  assert.deepEqual(at(t), { episode: a, start: t, end: t + 2000 });
});

test('disabled and unplayable stations are off air', () => {
  assert.equal(current(network, network.stations[1], 3000), null);
  const broken = { ...network, episodes: [{ ...a, lines: [{duration: 0}] }] };
  assert.equal(current(broken, station, 3000), null);
  assert.doesNotMatch(xmltv(broken, 0, 9000), /programme/);
});

test('UTC XMLTV escapes fields, keeps overlapping slots intact and excludes the right edge', () => {
  const xml = xmltv(network, 2000, 3000);
  assert.match(xml, /channel id="r&quot;1"><display-name>Rock &amp; Roll/);
  assert.match(xml, /start="19700101000001 \+0000" stop="19700101000003 \+0000" channel="r&quot;1"><title>A &amp; &lt;B&gt;/);
  assert.doesNotMatch(xml, /hidden|<title>B/);
  assert.equal(xmltv(network, 0, 6501).match(/<programme /g).length, 4);
});
