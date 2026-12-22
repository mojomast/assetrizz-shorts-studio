import test from 'node:test';
import assert from 'node:assert/strict';
import {editorial, broadcastable, disclosure} from '../lib/editorial.mjs';

function reviewed() {
  const title = 'Clock report';
  const lines = [{speaker:0,text:'It struck noon.'}, {speaker:1,text:'The clock was slow.'}];
  const cast = ['Jess','Ali'];
  const claims = lines.map(({speaker,text}) => ({speaker:cast[speaker],text,source:' Town log, p. 3 ',reviewed:true}));
  return {kind:'news', title, cast, lines, editorial:editorial({mode:'factual', title, claims})};
}

test('no set implies factual; all labels disclose synthetic production', () => {
  assert.equal(editorial(undefined), undefined);
  for (const kind of ['news','documentary','game','talk','comedy']) {
    assert.equal(disclosure({kind}), 'FICTION · SYNTHETIC');
    assert.equal(broadcastable({kind}), true);
  }
  const satire = editorial({mode:'satire', claims:[{}]});
  assert.deepEqual(satire,{mode:'satire'});
  assert.equal(disclosure({editorial:satire}), 'SATIRE · SYNTHETIC');
  assert.equal(broadcastable({editorial:satire}), true);
  assert.equal(disclosure(reviewed()), 'FACTUAL · SYNTHETIC');
});

test('only fully sourced, reviewed news and documentary scripts pass', () => {
  const episode = reviewed();
  assert.equal(episode.editorial.claims[0].source, 'Town log, p. 3');
  assert.equal(broadcastable(episode), true);
  assert.equal(broadcastable({...episode,kind:'documentary'}), true);
  assert.equal(broadcastable({...episode,kind:'talk'}), false);
  assert.equal(broadcastable({...episode,editorial:editorial({mode:'factual'})}), false);
  for (const edit of [
    e => e.editorial.claims.pop(), e => e.editorial.claims[1].source = ' ',
    e => delete e.editorial.claims[0].reviewed, e => e.lines.reverse(),
    e => e.lines[0].text += ' Again.', e => e.cast.reverse(), e => e.title += '?',
    e => e.lines.pop(), e => e.lines[1].speaker = 0
  ]) {
    const changed = reviewed();
    edit(changed);
    assert.equal(broadcastable(changed), false, String(edit));
  }
});

test('invalid review data is rejected and does not fall back to fiction', () => {
  const claim = reviewed().editorial.claims[0];
  for (const record of [null, {}, {mode:'unknown'}, ...[
    null, Array(501).fill(claim), [null], [{...claim, reviewed:'false'}],
    [{...claim,text:' '}], [{...claim,source:'x'.repeat(501)}]
  ].map(claims => ({mode:'factual',claims}))]) {
    assert.throws(() => editorial(record), /Editorial/);
    assert.equal(broadcastable({...reviewed(), editorial:record}), false);
  }
});
