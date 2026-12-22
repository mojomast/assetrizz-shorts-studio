import test from 'node:test';
import assert from 'node:assert/strict';
import {addCues, cuts, editTimeline, normalizeMarkers, snap} from '../lib/tv-timeline.mjs';
import {defaultCue, openingSequence} from '../lib/graphics.mjs';
import {seed, transact} from '../lib/network.mjs';

const program = {
  id:'pilot',kind:'news',title:'Pilot',cast:['Ada','Ben'],
  lines:[{duration:3,text:'Intro',speaker:0},{duration:4,text:'Next',speaker:1}],
  cues:[{type:'ticker',title:'News',start:3,duration:2}],
  markers:[{time:1,label:'Check intro'},{time:3,label:'Cut'}]
};

test('marker metadata round trips through episode.save, clears, and rejects bad input', () => {
  const initial = seed([{...program,markers:undefined}]);
  assert.ok(!('markers' in initial.episodes[0]));
  const save = (state,markers) => transact(state,{revision:state.revision,operations:[
    {type:'episode.save',episode:{...program,markers}}
  ]},['edit']);
  const next = save(initial,[{time:0,label:'  Check\n  mic ',extra:true}]);
  assert.deepEqual(next.episodes[0].markers,[{time:0,label:'Check mic'}]);
  assert.deepEqual(save(next,[]).episodes[0].markers,[]);
  assert.throws(() => save(next,[{time:-1,label:'Bad'}]),/time/);
  for (const value of [null,{},[null],[{time:Infinity,label:'x'}],[{time:'2',label:'x'}],
    [{time:15001,label:'x'}],[{time:0,label:' '}],[{time:0,label:'x'.repeat(81)}],
    Array(201).fill({time:0,label:'x'})]) assert.throws(() => normalizeMarkers(value));
});

test('ripple follows the old out point; locked tracks stay fixed and input stays intact', () => {
  const edit = {track:'lines',index:0,type:'end',value:1.333};
  const original = structuredClone(program);
  const shorter = editTimeline(program,edit);
  assert.deepEqual(cuts(shorter),[0,1.333,5.333]);
  assert.equal(shorter.cues[0].start,1.333);
  assert.deepEqual(shorter.markers.map(m => m.time),[1,1.333]);
  assert.equal(editTimeline(program,edit,{locked:{cues:true}}).cues,program.cues);
  assert.equal(editTimeline(program,edit,{ripple:false}).markers,program.markers);
  assert.throws(() => editTimeline(program,edit,{locked:{lines:true}}),/locked/);
  assert.deepEqual(program,original);
});

test('line insertion, reorder and removal carry linked media; last line cannot be removed', () => {
  const episode = {...program,lines:[{...program.lines[0],audio:'linked clip'},program.lines[1]]};
  const edit = (draft,type,index,value) => editTimeline(draft,{track:'lines',type,index,value});
  const copy = edit(episode,'duplicate',0);
  assert.equal(copy.cues[0].start,6);
  assert.deepEqual(copy.lines[1],episode.lines[0]);
  assert.deepEqual(edit(copy,'delete',1),episode);
  const moved = edit(episode,'move',0,1);
  assert.equal(moved.lines[1].audio,'linked clip');
  assert.equal(moved.cues,episode.cues);
  assert.throws(() => edit(edit(moved,'delete',0),'delete',0),/one line/);
  assert.equal(edit(episode,'end',0,-10).lines[0].duration,1);
  assert.equal(edit(episode,'end',0,90).lines[0].duration,30);
});

test('graphic trim anchors the opposite edge, move preserves length, and edits respect bounds', () => {
  const cue = (type,value) => editTimeline(program,{track:'cues',type,value,index:0}).cues[0];
  assert.deepEqual(cue('start',4),{...program.cues[0],start:4,duration:1});
  assert.equal(cue('end',2).duration,.1);
  assert.equal(cue('start',6).duration,.1);
  assert.deepEqual(cue('move',-2),{...program.cues[0],start:0});
  assert.throws(() => editTimeline({...program,markers:[{time:15000,label:'End'}]},
    {track:'lines',index:0,type:'duplicate'}),/limit/);
});

test('opening sequences and new graphic cues are editable, validated and do not mutate the source', () => {
  const original = structuredClone(program);
  const cue = defaultCue('lower-third', 4.25);
  const added = addCues(program, cue);
  assert.equal(added.cues.length, 2);
  assert.equal(added.cues[1].start, 4.25);
  assert.deepEqual(program, original);
  const opening = addCues({...program, cues: undefined}, openingSequence(program, 0));
  assert.deepEqual(opening.cues.map(c => [c.type, c.start, c.duration]), [['bumper', 0, 5], ['explainer', 5, 4], ['lower-third', 9, 4]]);
  assert.equal(opening.cues[0].title, 'Pilot');
  const retitled = editTimeline(added, {track: 'cues', type: 'title', index: 1, value: 'BREAKING'});
  assert.equal(retitled.cues[1].title, 'BREAKING');
  assert.equal(editTimeline(retitled, {track: 'cues', type: 'detail', index: 1, value: 'Fictional update'}).cues[1].detail, 'Fictional update');
  assert.throws(() => addCues(program, cue, {locked: {cues: true}}), /locked/);
  assert.throws(() => editTimeline(added, {track: 'cues', type: 'title', index: 1, value: ''}));
  assert.throws(() => addCues(program, Array.from({length: 100}, (_, i) => defaultCue('lower-third', i))), /full/);
});

test('snapping chooses the nearest edge within an eight-pixel window at current zoom', () => {
  assert.equal(snap(3.05,[3.11,3,3.09],100),3.09);
  assert.equal(snap(3.05,[3.11,3,3.09],300),3.05);
});
