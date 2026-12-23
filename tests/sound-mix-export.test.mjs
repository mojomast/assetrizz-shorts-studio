import test from 'node:test';
import assert from 'node:assert/strict';
import { planSound, applySound, selectRecipe } from '../lib/conv-sound.mjs';
import { mixEpisode, mixEpisodeSoundtrack, verifySoundtrack } from '../lib/sound-mix.mjs';
import { inspectWav, verifyExportAudio } from '../lib/audio.mjs';
import { cuePlayerState } from '../public/core/tv-audio.mjs';

function restaurantEpisode() {
  return {
    id: 'ep-opening-night-audio',
    title: 'Opening Night',
    kind: 'comedy',
    stage: {
      version: 1,
      actors: [{ id: 'chef', name: 'Chef' }, { id: 'waiter', name: 'Waiter' }],
      scenes: [
        { id: 'kitchen', name: 'Kitchen', location: 'kitchen', placements: [], props: [] },
        { id: 'dining', name: 'Dining room', location: 'restaurant', placements: [], props: [] },
      ],
    },
    lines: [
      { actorId: 'chef', sceneId: 'kitchen', text: 'The dishwasher is broken and dinner starts in ten minutes.', duration: 4, silent: false },
      { actorId: 'waiter', sceneId: 'kitchen', text: 'I heard a plate drop. Was that the wedding cake?', duration: 4 },
      { actorId: 'chef', sceneId: 'dining', text: 'Places, everyone. The critic just walked in.', duration: 4 },
      { actorId: 'waiter', sceneId: 'dining', text: 'The cake is falling!', duration: 3 },
    ],
  };
}

function projectFor(brief, extra = {}) {
  return {
    brief: { raw: brief, structured: { genre: extra.genre ?? 'comedy', durationSeconds: extra.duration ?? 15 } },
    creative: {
      brief: { raw: brief, structured: { genre: extra.genre ?? 'comedy' } },
      concept: { genre: extra.genre ?? 'comedy', title: extra.title ?? 'Opening Night', logline: brief },
      screenplay: extra.screenplay ?? { scenes: [] },
      sceneDirections: extra.sceneDirections ?? {},
      sound: extra.sound ?? { music: true },
    },
  };
}

test('production sound planner scores kitchen foley, dining ambience and never plans voice', () => {
  const episode = restaurantEpisode();
  const project = projectFor('Opening night restaurant comedy with a broken dishwasher, a dropped plate and a wedding cake payoff.', {
    screenplay: {
      scenes: [
        { id: 'kitchen', lines: [
          { action: 'The dishwasher clunks and vents steam.', text: episode.lines[0].text },
          { action: 'The waiter drops a plate.', text: episode.lines[1].text },
        ] },
        { id: 'dining', lines: [
          { action: 'The critic walks in through the door.', text: episode.lines[2].text },
          { action: 'The wedding cake falls and crashes.', text: episode.lines[3].text },
        ] },
      ],
    },
  });
  const plan = planSound(episode, project);
  const recipes = plan.cues.map(c => c.recipe);
  assert.equal(plan.summary.voice, 'disabled');
  assert.ok(plan.cues.every(c => c.kind !== 'voice'));
  assert.ok(recipes.includes('amb_kitchen_room') || recipes.includes('amb_restaurant'), recipes.join(','));
  assert.ok(recipes.includes('dishwasher_hum') || recipes.includes('dishwasher_steam') || recipes.includes('kitchen_crash'), recipes.join(','));
  assert.ok(recipes.includes('kitchen_crash') || recipes.includes('tray_drop') || recipes.includes('plate_clink'), recipes.join(','));
  const sounded = applySound(episode, project);
  assert.deepEqual(sounded.lines.map(l => l.text), episode.lines.map(l => l.text));
});

test('planner covers station, documentary wind, debate crowd and spacecraft beds without SFX spam', () => {
  const station = planSound({
    id: 'loop', title: 'Eleven Forty-Seven', kind: 'talk',
    stage: { version: 1, actors: [], scenes: [{ id: 's1', name: 'Railway station', location: 'street', placements: [], props: [] }] },
    lines: [{ sceneId: 's1', text: 'The clock reaches 11:47 and the train rumbles past.', duration: 6, actorId: 'det' }],
  }, projectFor('A mystery at a railway station when the clock reaches 11:47.', { genre: 'mystery' }));
  assert.ok(station.cues.some(c => c.kind === 'ambience'));
  assert.ok(station.cues.some(c => /timer|correct|whoosh|street/.test(c.recipe)), station.cues.map(c => c.recipe).join(','));

  const town = planSound({
    id: 'town', title: 'The Town That Disappeared', kind: 'talk',
    stage: { version: 1, actors: [], scenes: [{ id: 's1', name: 'Abandoned mining town', location: 'street', placements: [], props: [] }] },
    lines: [{ sceneId: 's1', text: 'Wind moves through the empty main street.', duration: 8 }],
  }, projectFor('A documentary about an abandoned fictional Canadian mining town.', { genre: 'documentary' }));
  assert.ok(town.cues.some(c => c.recipe === 'wind_breeze' || c.recipe === 'amb_outdoor_street'), town.cues.map(c => c.recipe).join(','));

  const debate = planSound({
    id: 'debate', title: 'Pothole Debate', kind: 'talk',
    stage: { version: 1, actors: [], scenes: [{ id: 's1', name: 'Town hall debate stage', location: 'studio', placements: [], props: [] }] },
    lines: [
      { sceneId: 's1', text: 'The studio audience gasps as the moderator calls for order.', duration: 4 },
      { sceneId: 's1', text: 'Applause, please, for a ridiculous compromise.', duration: 4 },
    ],
  }, projectFor('A chaotic local television debate with audience reactions.', { genre: 'debate' }));
  assert.ok(debate.cues.some(c => c.recipe === 'amb_arena_crowd' || /crowd_/.test(c.recipe)), debate.cues.map(c => c.recipe).join(','));

  const ship = planSound({
    id: 'ship', title: 'The Other Earth', kind: 'talk',
    stage: { version: 1, actors: [], scenes: [{ id: 's1', name: 'Spacecraft interior', location: 'studio', placements: [], props: [] }] },
    lines: [{ sceneId: 's1', text: 'The spacecraft hum is the only sound on the bridge.', duration: 6 }],
  }, projectFor('A retro science-fiction episode aboard a spacecraft.', { genre: 'sci-fi' }));
  assert.ok(ship.cues.some(c => c.recipe === 'station_offair_hum'), ship.cues.map(c => c.recipe).join(','));

  const spamEpisode = restaurantEpisode();
  spamEpisode.lines = Array.from({ length: 12 }, (_, i) => ({
    actorId: 'waiter', sceneId: 'kitchen', text: 'Walks in, walks out, walks in again.', duration: 2,
    silent: false,
  }));
  const spam = planSound(spamEpisode, projectFor('Physical comedy with lots of walking.', {
    screenplay: { scenes: [{ id: 'kitchen', lines: spamEpisode.lines.map(l => ({ action: 'The waiter walks in.', text: l.text })) }] },
  }));
  const walks = spam.cues.filter(c => c.recipe === 'footsteps_walk');
  assert.ok(walks.length <= 8, `footstep spam: ${walks.length}`);
});

test('export mix is audible, peak-limited, stereo 48 kHz, and voice stays disabled', () => {
  const episode = applySound(restaurantEpisode(), projectFor('Restaurant opening night.', {
    screenplay: { scenes: [{ id: 'kitchen', lines: [{ action: 'A plate drops.', text: 'Oops.' }] }] },
  }));
  const mix = mixEpisode(episode, { targetLufs: -16, ceilingDb: -1 });
  const verified = verifySoundtrack(mix);
  assert.equal(verified.ok, true, verified.problems.join('; '));
  assert.equal(mix.voice, 'disabled');
  assert.ok(mix.peak <= 10 ** (-1 / 20) + 1e-6);
  const wav = verifyExportAudio(mix.wav, { ceilingDb: -1, requireAudible: true });
  assert.equal(wav.ok, true, wav.problems.join('; '));
  assert.equal(wav.channels, 2);
  assert.equal(wav.sampleRate, 48000);
  const info = inspectWav(mix.wav);
  assert.ok(info.peak > 0.001);
  const soundtrack = mixEpisodeSoundtrack(episode, { soundMix: true });
  assert.ok(soundtrack);
  assert.equal(soundtrack.voice, 'disabled');
  assert.equal(cuePlayerState().voiceSynthesis, false);
  assert.equal(selectRecipe('awkward silence'), null);
});
