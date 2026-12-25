// Scripted content for the demo provider. Nothing here is model output: it is a
// small, deterministic story engine that fills hand-written beats with the
// names, hero prop, place and deadline found in the brief.
import * as graphics from '../graphics.mjs';
import { planSceneGraphics } from '../graphics-director.mjs';
import { locations } from '../scenery-vocabulary.mjs';

const hash = text => {
  let h = 0x811c9dc5;
  for (const ch of String(text)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193) >>> 0;
  return h;
};
const clip = (text, max) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, max).trim();

const PLACES = Object.freeze({
  restaurant: ['restaurant', 'kitchen', 'street', 'park', 'dining-room'],
  cafe: ['cafe', 'kitchen', 'street', 'library', 'cafe'],
  kitchen: ['kitchen', 'dining-room', 'street', 'garage', 'kitchen'],
  railway: ['railway', 'archive', 'cafe', 'street', 'railway'],
  spacecraft: ['spacecraft', 'archive', 'orbit', 'garage', 'spacecraft'],
  submarine: ['submarine', 'garage', 'kitchen', 'archive', 'submarine'],
  studio: ['studio', 'archive', 'street', 'town-hall', 'studio'],
  'town-hall': ['town-hall', 'archive', 'street', 'cafe', 'town-hall'],
  library: ['library', 'archive', 'cafe', 'park', 'library'],
  park: ['park', 'street', 'cafe', 'garage', 'park'],
  street: ['street', 'cafe', 'garage', 'park', 'street'],
  garage: ['garage', 'kitchen', 'street', 'cafe', 'garage'],
  'mining-town': ['mining-town', 'archive', 'cafe', 'garage', 'mining-town'],
});
const DRESSING = Object.freeze({
  restaurant: 'coffee mug', cafe: 'espresso', kitchen: 'saucepan', street: 'sign', park: 'bench', railway: 'clock',
  archive: 'map', library: 'book', garage: 'box', 'dining-room': 'cake', 'town-hall': 'podium',
  spacecraft: 'console', submarine: 'console', studio: 'mic', apartment: 'lamp', orbit: 'planet',
});
const AMBIENCE = Object.freeze({
  restaurant: 'amb_restaurant', cafe: 'amb_restaurant', 'dining-room': 'amb_restaurant', kitchen: 'amb_kitchen_room',
  street: 'amb_outdoor_street', railway: 'amb_outdoor_street', 'mining-town': 'wind_breeze', park: 'amb_outdoor_park',
  banquet: 'amb_banquet_hall', 'town-hall': 'amb_banquet_hall', archive: 'amb_office', library: 'amb_office',
  'detective-office': 'amb_office', studio: 'amb_newsroom',
});
const DEADLINES = Object.freeze({
  restaurant: 'the dinner rush starts', cafe: 'the doors open', railway: 'the last train goes', spacecraft: 'the window closes',
  submarine: 'we surface', kitchen: 'the guests sit down', library: 'the lights go out', studio: 'we go to air',
});

// Each line: [speaker slot, text, emotion]. '-' is a silent action beat.
const COMEDY = {
  opening: ['Somebody has to carry it', 'Make the promise', [
    ['A', 'The {P} has to be out of here before {D}. That is the whole plan.', 'confident'],
    ['B', 'That is not a plan. That is a sentence.', 'deadpan'],
    ['C', 'I already told everyone we have a plan.', 'nervous'],
    ['A', 'Good. Now we have two problems and one {p}.', 'warm'],
    ['B', 'Who packed it?', 'suspicious'],
    ['C', 'I did. I wrote "Not the {p}" on the box, so nobody would look.', 'shy'],
    ['-', '{B} looks at the box, then at {C}.'],
    ['B', 'Nobody includes us, {C}.', 'deadpan'],
  ]],
  complication: ['Not the {p}', 'Lose the easy way out', [
    ['B', 'There are four boxes back here. All four say "Not the {p}".', 'suspicious'],
    ['C', 'I was being thorough.', 'shy'],
    ['A', 'Open them. We have until {D}.', 'impatient'],
    ['B', 'Box one: spoons. Box two: different spoons.', 'deadpan'],
    ['C', 'Box three is mine. Please do not open box three.', 'nervous'],
    ['A', '{C}, why is it ticking?', 'suspicious'],
    ['C', 'It is a timer. It tells us when to panic.', 'confident'],
  ]],
  detour: ['The downhill way', 'Pay for the shortcut', [
    ['C', 'This way goes downhill. That saves time.', 'excited'],
    ['B', 'It saves time if you are the {p}.', 'deadpan'],
    ['-', 'The {p} rolls slowly past all three of them.'],
    ['A', 'Grab it! No, not with the spoons!', 'excited'],
    ['B', 'I caught the lid. I want that noted.', 'triumphant'],
    ['C', 'I caught an umbrella. The owner was very kind about it.', 'warm'],
    ['A', 'Lid on. Umbrella up. Walk faster.', 'impatient'],
  ]],
  extra1: ['Directions from a stranger', 'Choose who to trust', [
    ['A', 'We asked one person for directions. Why do we have three maps?', 'suspicious'],
    ['C', 'He drew the first one. I improved it.', 'confident'],
    ['B', 'You added a lake.', 'deadpan'],
    ['C', 'It looked empty there.', 'shy'],
    ['A', 'Which map has us arriving before {D}?', 'impatient'],
    ['B', 'The one where we never asked.', 'deadpan'],
  ]],
  extra2: ['A short rest', 'Notice what the job costs', [
    ['B', 'Two minutes. My arms have resigned.', 'exhausted'],
    ['C', 'I can take the {p}. I have been practising with a melon.', 'warm'],
    ['A', 'What happened to the melon?', 'suspicious'],
    ['C', 'We learned a lot from the melon.', 'shy'],
    ['A', 'Give it here. Slowly. Like it is not a melon.', 'nervous'],
  ]],
  low: ['One stretch left', 'Say the true thing', [
    ['A', 'We are not going to make it. I can hear them getting ready.', 'exhausted'],
    ['B', 'You can hear a kettle, {A}.', 'deadpan'],
    ['A', 'I carried this for a year because I said I would. I should have asked for help.', 'shy'],
    ['C', 'You did ask. This morning. We said yes before you finished.', 'warm'],
    ['B', 'I said yes because there was cake. I stayed because of you two.', 'warm'],
    ['A', 'Then one more stretch. And nobody labels anything.', 'confident'],
  ]],
  climax: ['Right on time', 'Keep the promise, dented', [
    ['B', 'Stop everything! We have the {p}, two spoons and an umbrella!', 'excited'],
    ['C', 'They are waiting. {A}, they are actually waiting for us.', 'triumphant'],
    ['A', 'Here. It is dented, it is late, and it is yours.', 'warm'],
    ['B', 'The dent is my fault. Late is the timer.', 'deadpan'],
    ['-', 'Somewhere inside box three, a bell rings.'],
    ['C', 'That will be the panic timer.', 'shy'],
    ['A', 'Right on time.', 'triumphant'],
  ]],
};
const MYSTERY = {
  opening: ['It was not here last night', 'Raise the question', [
    ['A', 'Do not touch it. This {P} was not here when I locked up.', 'suspicious'],
    ['B', 'It has your name on the tag, {A}.', 'deadpan'],
    ['A', 'Then someone knows my name, and someone has a key.', 'nervous'],
    ['C', 'I saw a light in the window at two. I thought it was you.', 'nervous'],
    ['A', 'At two I was asleep. Who else was here?', 'suspicious'],
    ['B', 'Nobody who will admit it.', 'deadpan'],
  ]],
  complication: ['Page forty', 'Find the gap in the record', [
    ['B', 'There is a page for every item in this place. Page forty is gone.', 'suspicious'],
    ['C', 'Torn, not cut. Whoever did it was in a hurry.', 'nervous'],
    ['A', 'Page thirty-nine ends with the {p}. Read me the last line.', 'impatient'],
    ['B', '"Returned by hand. To be kept until {D}."', 'neutral'],
    ['-', '{A} checks the clock, then the door.'],
    ['A', 'So we have a deadline. And so do they.', 'confident'],
  ]],
  detour: ['The grey coat', 'Suspect a friend', [
    ['C', 'I told you about the light. I did not tell you I knew the coat.', 'shy'],
    ['A', 'Say it now, {C}.', 'impatient'],
    ['C', 'Grey. One button gone. The button I sewed on for {B} last winter.', 'nervous'],
    ['B', 'I lent that coat out. You both know I lend everything.', 'suspicious'],
    ['A', 'Lent it to whom?', 'suspicious'],
    ['B', 'I would rather tell you when I am sure.', 'deadpan'],
  ]],
  extra1: ['The locksmith remembers', 'Follow the key', [
    ['A', 'Two keys were cut for my door. I only ordered one.', 'suspicious'],
    ['C', 'The locksmith says the second was collected in person.', 'neutral'],
    ['B', 'By someone polite. He remembers that. Nobody is polite to him.', 'deadpan'],
    ['A', 'Polite, patient, and carrying the {p}.', 'confident'],
    ['C', 'That is not a thief. That is a guest.', 'nervous'],
  ]],
  extra2: ['Two sets of footprints', 'Read the ground again', [
    ['C', 'One set of prints comes in. Two sets go out.', 'nervous'],
    ['B', 'Or one person walked backwards.', 'deadpan'],
    ['A', 'Nobody walks backwards past the {p}. They were showing it to someone.', 'suspicious'],
    ['C', 'Then there was a witness.', 'excited'],
    ['A', 'There was. And they are standing very close to me.', 'suspicious'],
  ]],
  low: ['The wrong suspect', 'Learn who was protecting whom', [
    ['A', 'You followed me, {B}.', 'angry'],
    ['B', 'I followed whoever was following you. He turned back at the corner.', 'neutral'],
    ['A', 'You could have told me about the page.', 'angry'],
    ['B', 'I tore it out. It had your address on it, and somebody was going to use it.', 'exhausted'],
    ['-', '{A} says nothing for a moment.'],
    ['A', 'You made yourself look guilty to keep me safe.', 'warm'],
    ['B', 'It was quicker than explaining.', 'deadpan'],
  ]],
  climax: ['What it was for', 'Answer the question', [
    ['A', 'The {p} was never the prize. It was the invitation.', 'confident'],
    ['C', 'Someone is at the door. Grey coat. One button gone.', 'nervous'],
    ['B', 'Let them in. They made it before {D}.', 'warm'],
    ['A', 'You kept this safe for thirty years. Why bring it back now?', 'suspicious'],
    ['-', 'The visitor points at the new lock and smiles.'],
    ['C', 'Because you finally changed the lock.', 'warm'],
    ['A', 'Then sit down. Start at page forty.', 'warm'],
  ]],
};
const DRAMA = {
  opening: ['What was promised', 'Name what is at stake', [
    ['A', 'You kept the {P}. I thought it went with everything else.', 'suspicious'],
    ['B', 'I could not sell it. I tried twice.', 'shy'],
    ['C', 'The buyer is still coming before {D}. I gave my word.', 'nervous'],
    ['A', 'You gave your word about something that was not yours.', 'angry'],
    ['C', 'Somebody had to pay for the roof, {A}.', 'exhausted'],
    ['B', 'Can we do this quietly? Last time we shouted, nobody ate for a day.', 'deadpan'],
  ]],
  complication: ['The arithmetic', 'Make the easy answer hurt', [
    ['B', 'I did the sums three times. We are short by one good month.', 'exhausted'],
    ['A', 'And the {p} covers it.', 'neutral'],
    ['B', 'Exactly. That is what frightens me.', 'nervous'],
    ['C', 'I asked for what we owed. Not a coin more.', 'confident'],
    ['A', 'You never told me we owed anything.', 'angry'],
    ['C', 'You never asked why I was working Sundays.', 'exhausted'],
  ]],
  detour: ['The long way home', 'Remember who they were', [
    ['A', 'You used to carry me this way when my legs gave out.', 'warm'],
    ['C', 'You weighed nothing. You talked the whole time.', 'warm'],
    ['A', 'What did I talk about?', 'shy'],
    ['C', 'The {p}. You said nobody would ever be allowed to sell it.', 'neutral'],
    ['-', '{A} stops walking.'],
    ['A', 'I was seven.', 'shy'],
    ['C', 'I believed you anyway.', 'warm'],
  ]],
  extra1: ['Two cups', 'Let the quiet one speak', [
    ['B', 'I made tea. Nobody has to talk while it is hot.', 'warm'],
    ['A', 'You always do this. You put a cup between people.', 'neutral'],
    ['B', 'It works. You are both sitting down.', 'deadpan'],
    ['C', 'I should have told you in the spring.', 'shy'],
    ['A', 'Yes. But you are telling me now.', 'warm'],
  ]],
  extra2: ['Under the stairs', 'Find the older debt', [
    ['C', 'There is a letter under the {p}. It is not from the buyer.', 'suspicious'],
    ['A', 'That is her handwriting.', 'nervous'],
    ['B', 'Read it or burn it, but do not stand there holding it.', 'impatient'],
    ['A', 'It says: "Sell it if you must. Keep each other."', 'shy'],
    ['C', 'She never did leave simple instructions.', 'warm'],
  ]],
  low: ['Double', 'Put the choice in one pair of hands', [
    ['B', 'The buyer called. They will pay double if it leaves tonight.', 'nervous'],
    ['C', 'Double fixes the roof and the winter.', 'exhausted'],
    ['A', 'Then why are you both looking at me?', 'suspicious'],
    ['B', 'Because it only goes if you say so. We agreed on that.', 'neutral'],
    ['A', 'You two agreed on something?', 'warm'],
    ['C', 'It was a long drive.', 'deadpan'],
  ]],
  climax: ['What stays', 'Choose, and pay for it', [
    ['A', 'I called the buyer. The {p} is not for sale.', 'confident'],
    ['C', 'And the roof?', 'nervous'],
    ['A', 'I sold my half of the van. We walk until spring.', 'neutral'],
    ['B', 'You hate walking.', 'deadpan'],
    ['A', 'I had good company last time.', 'warm'],
    ['-', '{C} sets the {p} back where it always stood.'],
    ['C', 'Then somebody make dinner. Loudly.', 'warm'],
  ]],
};
const REPORT = {
  opening: ['Top of the hour', 'Set the question', [
    ['A', 'Good evening. Tonight: one {P}, and three versions of the story.', 'confident'],
    ['B', 'I am on location, where people have been waiting since noon.', 'excited'],
    ['A', 'Waiting for what, {B}?', 'neutral'],
    ['B', 'I asked nine people and got ten answers.', 'deadpan'],
    ['C', 'For the record, the tenth answer was mine.', 'shy'],
    ['A', 'We expect to know more before {D}.', 'confident'],
  ]],
  complication: ['Paid in eggs', 'Check the oldest source', [
    ['C', 'The earliest record is a receipt. One {p}, paid for in eggs.', 'confident'],
    ['A', 'How many eggs?', 'neutral'],
    ['C', 'Forty. It was a serious purchase.', 'deadpan'],
    ['B', 'A family here says they are still owed six.', 'suspicious'],
    ['A', 'We will follow that story too.', 'confident'],
  ]],
  detour: ['The front of the queue', 'Test the rumour on the ground', [
    ['B', 'The queue now reaches the corner. Nobody knows what is at the front.', 'excited'],
    ['A', 'Have you been to the front?', 'neutral'],
    ['B', 'I am at the front. That is how I know.', 'deadpan'],
    ['C', 'It fits. In every account, the {p} is always about to arrive.', 'suspicious'],
    ['-', 'Everyone in shot checks the same empty doorway.'],
    ['A', 'Stay with it, {B}.', 'warm'],
  ]],
  extra1: ['The other side', 'Give the critic a fair hearing', [
    ['A', 'Not everyone is pleased. {C}, what is the objection?', 'neutral'],
    ['C', 'That we have built a queue around something nobody has seen.', 'suspicious'],
    ['B', 'A woman here has seen it. She says it is "fine".', 'deadpan'],
    ['C', 'That is the strongest review on record.', 'excited'],
  ]],
  extra2: ['By the numbers', 'Put a figure on it', [
    ['A', 'What do we know for certain?', 'confident'],
    ['C', 'One {p}. Two owners. No instructions.', 'neutral'],
    ['B', 'And one dog, which has stopped the queue twice.', 'warm'],
    ['A', 'Is the dog connected to the story?', 'suspicious'],
    ['B', 'It is now.', 'deadpan'],
  ]],
  low: ['Cannot confirm', 'Hit the official wall', [
    ['B', 'Officials have confirmed that they cannot confirm it.', 'deadpan'],
    ['A', 'Is that progress?', 'suspicious'],
    ['C', 'Historically, yes.', 'neutral'],
    ['B', 'One moment. Somebody is carrying something in.', 'excited'],
    ['A', 'Hold the picture there, please.', 'impatient'],
  ]],
  climax: ['The first fact', 'Answer what can be answered', [
    ['A', 'We can now show you the {p}. It is smaller than the rumours.', 'warm'],
    ['B', 'It still works. The whole queue cheered.', 'triumphant'],
    ['C', 'That is the first entry in the record everyone agrees on.', 'warm'],
    ['A', 'And the eggs?', 'deadpan'],
    ['C', 'Six are on their way.', 'triumphant'],
    ['A', 'From all of us here, good night.', 'warm'],
  ]],
};
const ARCS = {
  1: ['opening'], 2: ['opening', 'climax'], 3: ['opening', 'complication', 'climax'],
  4: ['opening', 'complication', 'low', 'climax'], 5: ['opening', 'complication', 'detour', 'low', 'climax'],
  6: ['opening', 'complication', 'detour', 'extra1', 'low', 'climax'],
  7: ['opening', 'complication', 'detour', 'extra1', 'extra2', 'low', 'climax'],
};

function bankFor(genre, tone) {
  const text = String(genre || '').toLowerCase();
  if (/news|documentary/.test(text)) return REPORT;
  if (/mystery|thriller|suspense/.test(text)) return MYSTERY;
  if (/comedy|game|talk/.test(text) || /witty/.test(String(tone || ''))) return COMEDY;
  return DRAMA;
}

export function storyFacts({ brief = '', characters = [], props = [], location = 'studio', genre, tone } = {}) {
  const prop = props[0] || { id: 'lantern', label: 'lantern' };
  const word = String(prop.label || prop.id || 'lantern').toLowerCase();
  // The fullest phrase wins: "a brass lantern" over "the Lantern Bay diner".
  const described = [...brief.matchAll(new RegExp(`\\b(?:a|an|the|one|missing|lost)\\s+((?:[a-z]+\\s){0,2}${word.replace(/[^a-z ]/g, '')})\\b`, 'g'))]
    .map(match => match[1]).sort((x, y) => y.length - x.length)[0];
  const until = /\bbefore\s+((?:the|a|an|their|her|his|last)\s[^.,;!?]{4,40})/i.exec(brief)?.[1];
  // Only a clause ("the ferry leaves") reads correctly in every beat.
  const clause = until && /\s\S+s$/.test(until.trim()) ? until.trim().toLowerCase() : null;
  const hour = /\bbefore\s+(midnight|dawn|noon|sunrise|sunset|breakfast|lunch|dinner|dark)\b/i.exec(brief)?.[1].toLowerCase();
  const cast = characters.length ? characters : [{ id: 'mara', name: 'Mara' }, { id: 'jo', name: 'Jo' }, { id: 'pim', name: 'Pim' }];
  return {
    cast, word, propId: prop.id || word, described: (described || word).toLowerCase(),
    deadline: clause || hour || DEADLINES[location] || 'the lights go out', location,
    bank: bankFor(genre, tone),
  };
}

function beatFor(count, index) {
  const arc = ARCS[Math.min(7, Math.max(1, count))];
  if (count <= 7) return { id: arc[index - 1], round: 0 };
  if (index <= 3) return { id: arc[index - 1], round: 0 };
  if (index > count - 2) return { id: index === count ? 'climax' : 'low', round: 0 };
  const middle = index - 4;
  return { id: middle % 2 ? 'extra2' : 'extra1', round: Math.floor(middle / 2) };
}

export function placeFor(home, count, index) {
  const list = PLACES[home] || [locations.includes(home) ? home : 'apartment', 'street', 'cafe', 'park', home];
  if (index === count) return locations.includes(home) ? home : list[0];
  return list[(index - 1) % list.length] || 'apartment';
}

/** Outline of one scene: everything except its lines. */
export function demoOutlineScene(facts, index, count) {
  const beat = beatFor(count, index);
  const [title, objective] = facts.bank[beat.id];
  const setting = placeFor(facts.location, count, index);
  const fill = text => text.replaceAll('{p}', facts.word);
  return {
    id: `scene-${String(index).padStart(2, '0')}`,
    title: clip(fill(title) + (beat.round ? `, again (${beat.round + 1})` : ''), 60),
    location: facts.location,
    setting,
    lighting: index === count ? 'dusk' : beat.id === 'low' ? 'night' : index % 2 ? 'day' : 'dusk',
    objective,
    characters: facts.cast.map(c => c.id),
    props: [...new Set([facts.propId, DRESSING[setting]].filter(Boolean))],
  };
}

export function lineSeconds(text) {
  return Math.round(Math.max(1.6, Math.min(6.5, String(text || '').length / 15 + 0.7)) * 10) / 10;
}

/** The written lines for one scene. */
export function demoSceneLines(facts, index, count, { note, take = 0 } = {}) {
  const beat = beatFor(count, index);
  const rows = facts.bank[beat.id][2];
  const cast = facts.cast;
  const shift = (beat.round + take) % cast.length;
  let previous = null;
  const slot = key => {
    if (key === 'A') return cast[shift % cast.length];
    if (key === 'B') return cast[(shift + 1) % cast.length];
    if (cast.length > 3 && index % 2 === 0) return cast[(shift + 3) % cast.length];
    if (cast.length > 2) return cast[(shift + 2) % cast.length];
    return cast.find(c => c !== previous) || cast[0];
  };
  const name = key => slot(key).name;
  const fill = text => text
    .replaceAll('{P}', facts.described).replaceAll('{p}', facts.word).replaceAll('{D}', facts.deadline)
    .replaceAll('{A}', name('A')).replaceAll('{B}', name('B')).replaceAll('{C}', cast.length > 2 ? name('C') : name('B'));
  const lines = rows.map(([key, text, emotion]) => {
    if (key === '-') return { speaker: null, text: '', silent: true, action: clip(fill(text), 160), duration: 2 };
    const speaker = slot(key);
    previous = speaker;
    const copy = fill(text);
    return { speaker: speaker.id, text: copy, duration: lineSeconds(copy), performance: { emotion: emotion || 'neutral' } };
  });
  if (note) applyNote(lines, note);
  const sid = `scene-${String(index).padStart(2, '0')}`;
  return lines.map((line, i) => ({ turnId: `${sid}:turn-${String(i + 1).padStart(2, '0')}`, ...line }));
}

function applyNote(lines, note) {
  const spoken = lines.filter(line => !line.silent);
  if (/\b(short|shorter|tight|tighter|faster|trim|cut)\b/i.test(note) && spoken.length > 4) {
    lines.splice(lines.indexOf(spoken[Math.floor(spoken.length / 2)]), 1);
    return;
  }
  const target = spoken[spoken.length - 1];
  target.text = demoRewrite(target.text, note);
  target.duration = lineSeconds(target.text);
}

/** A visible, scripted answer to a rewrite instruction. */
export function demoRewrite(text, instruction = '') {
  const base = String(text || '').trim();
  const stem = base.replace(/[.!?]+$/, '');
  const note = String(instruction).toLowerCase();
  const quoted = /[“"]([^”"]{2,200})[”"]/.exec(instruction)?.[1];
  if (quoted) return quoted.trim();
  if (/short|tight|trim|cut/.test(note)) return `${stem.split(/[.,;:!?]\s/)[0].split(' ').slice(0, 7).join(' ')}.`;
  if (/fun|joke|laugh|witt/.test(note)) return clip(`${stem}. I practised that in a mirror.`, 240);
  if (/angr|harsh|tense|sharp/.test(note)) return clip(`No. ${stem}. I will not say it twice.`, 240);
  if (/warm|kind|gentl|soft/.test(note)) return clip(`${stem}. And thank you for staying.`, 240);
  if (/question|ask/.test(note)) return clip(`${stem}, is that right?`, 240);
  if (/long|more|detail|explain/.test(note)) return clip(`${stem}. I have thought about it all day, and that is still what I think.`, 240);
  return clip(`Listen. ${base}`, 240);
}

const STAGES = {
  1: [[0.5]], 2: [[0.33, 0.67], [0.27, 0.6], [0.4, 0.74]],
  3: [[0.24, 0.5, 0.76], [0.2, 0.42, 0.78], [0.24, 0.6, 0.8], [0.3, 0.5, 0.72]],
  4: [[0.17, 0.39, 0.61, 0.83], [0.15, 0.34, 0.66, 0.85]],
};

export function demoBlocking(cast, scene, index, take = 0) {
  const n = cast.length;
  const spots = (STAGES[n] || [Array.from({ length: n }, (_, i) => 0.12 + (0.76 * i) / Math.max(1, n - 1))]);
  const xs = spots[(index - 1 + take) % spots.length];
  const positions = cast.map((c, i) => {
    const place = (i + index - 1 + take) % n;
    const x = xs[place];
    return { characterId: c.id, x, y: place % 2 ? 0.765 : 0.785, scale: n > 3 ? 0.76 : n > 2 ? 0.84 : 0.92, facing: x > 0.5 ? 'left' : 'right', mark: x < 0.4 ? 'left' : x > 0.6 ? 'right' : 'center' };
  });
  const gap = [...xs].sort((a, b) => a - b).slice(0, 2).reduce((a, b) => a + b, 0) / Math.min(2, n);
  const props = (scene?.props || []).map((id, i) => ({ id, x: Math.round(1280 * (i ? 0.92 : n > 1 ? gap : 0.7)), y: i ? 556 : 572, scale: i ? 0.7 : 0.75 }));
  return { positions, props, interactions: [{ sceneId: scene?.id, kind: 'handoff', prop: scene?.props?.[0] || 'lantern' }] };
}

export function demoMotion(cast, scene, index, take = 0) {
  const busy = cast[(index + take) % cast.length];
  return cast.map(c => ({ characterId: c.id, clip: c === busy && (index + take) % 2 === 0 ? 'wave' : 'idle-talk', sceneId: scene?.id }));
}

export function demoShots(lines, index, take = 0) {
  const spoken = [1.6, 1.35, 1.85, 1.5];
  return (lines.length ? lines : [{}, {}]).map((line, i) => {
    const lineId = line.turnId;
    if (i === 0 || (i === lines.length - 1 && index % 2 === 0)) return { type: 'wide', lineId, zoom: 1.05 };
    if (line.silent) return { type: 'wide', lineId, zoom: 1.15 };
    const zoom = spoken[(i + index + take) % spoken.length];
    return { type: zoom > 1.55 ? 'close' : 'two-shot', lineId, zoom, focus: line.speaker ? [line.speaker] : [] };
  });
}

export function demoSound(setting, lines, { ending = false, index = 1, take = 0 } = {}) {
  const cues = [{ kind: 'ambience', recipe: AMBIENCE[setting] || 'amb_studio_room', label: `${setting} room tone`, voice: false }];
  const silent = lines.find(line => line.silent);
  if (silent) cues.push({ kind: 'sfx', recipe: /bell|rings/.test(silent.action || '') ? 'oven_timer_beep' : /roll/.test(silent.action || '') ? 'impact_metal_clang' : 'chair_scrape', lineId: silent.turnId, label: 'action beat', voice: false });
  else if (index % 2 === 0) cues.push({ kind: 'sfx', recipe: 'door_close', lineId: lines[0]?.turnId, label: 'scene opens', voice: false });
  if (take % 2 && lines.length > 2) cues.push({ kind: 'sfx', recipe: ['music_comedy_punctuation', 'music_mystery_pizzicato', 'paper_rustle'][index % 3], lineId: lines[Math.floor(lines.length / 2)].turnId, label: 'accent', voice: false });
  if (ending && lines.length) cues.push({ kind: 'music', recipe: 'music_warm_pad', lineId: lines[Math.max(0, lines.length - 2)].turnId, label: 'closing pad', voice: false });
  return cues;
}

/** Overlay cues, timed from the start of the scene. */
export function demoCues({ facts, title, sceneTitle, setting, index, count, seconds = 16, lines = [], take = 0 }) {
  const place = setting.replace(/-/g, ' ').toUpperCase();
  const lead = facts.cast[0];
  const speaker = facts.cast.find(c => c.id === lines.find(line => !line.silent)?.speaker) || lead;
  const wanted = [];
  const add = (modern, classic) => wanted.push(graphics.cueCatalog?.[modern.type] ? modern : classic);
  // The graphics director reads the scene first; the demo adds a few cards that
  // show off other lanes, wherever the director left room.
  const introduced = new Set(index === 1 ? [] : facts.cast.filter(c => c.id !== speaker.id).map(c => c.id));
  wanted.push(...planSceneGraphics({
    scene: { id: `scene-${index}`, title: sceneTitle, location: setting }, lines: lines.map(line => ({ ...line, actorId: line.actorId ?? line.speaker })), cast: facts.cast,
    sceneIndex: index - 1, sceneCount: count, duration: seconds, title, introduced,
  }));
  if (index > 1 && !wanted.some(cue => cue.start < 3.2)) wanted.push({ type: 'location', start: 0.3, duration: 3.2, title: place, detail: sceneTitle });
  const said = lines.find(line => !line.silent && /should|because|agreed|quicker/i.test(line.text || ''));
  if (index === 2) add({ type: 'message', start: 6, duration: 4, title: lead.name, detail: `Move the ${facts.word} before ${facts.deadline}` }, { type: 'explainer', start: 6, duration: 4, title: 'STILL TO DO', detail: `Move the ${facts.word} before ${facts.deadline}` });
  if (index === 3 && count > 3) add({ type: 'list', start: 7, duration: 4.5, title: 'Still to do', items: [{ label: `Find the ${facts.word}`.slice(0, 32) }, { label: `Be done before ${facts.deadline}`.slice(0, 32) }, { label: 'Tell nobody' }] }, { type: 'coming-up', start: 7, duration: 4, title: 'COMING UP', detail: `Before ${facts.deadline}` });
  if (index === 4 && said) add({ type: 'quote', start: 6, duration: 4.5, title: (facts.cast.find(c => c.id === said.speaker) || lead).name, detail: said.text }, { type: 'countdown', start: 6, duration: 5, title: `UNTIL ${facts.deadline}`.toUpperCase(), detail: 'And counting' });
  if (take % 2) wanted.push({ type: 'ticker', start: Math.min(11, seconds / 2), duration: 5, title: 'LATEST', detail: `The ${facts.described} is still on the move. Next update before ${facts.deadline}.` });
  const out = [];
  for (const cue of wanted) {
    if (out.some(other => cue.start < other.start + other.duration + 0.3 && other.start < cue.start + cue.duration + 0.3)) continue;
    const entry = graphics.cueCatalog?.[cue.type];
    const clean = { ...cue, title: clip(cue.title, 48), detail: clip(cue.detail, cue.type === 'ticker' ? 240 : ['quote', 'fact', 'message'].includes(cue.type) ? 160 : 80), start: Math.min(cue.start, Math.max(0, seconds - 1)), duration: Math.max(1, Math.min(cue.duration, seconds - cue.start)) };
    const tries = !cue.variant && entry?.variants?.length ? [{ ...clean, variant: entry.variants[hash(title + index) % entry.variants.length]?.id ?? entry.variants[hash(title + index) % entry.variants.length] }, clean] : [clean];
    for (const attempt of tries) {
      try { out.push(graphics.normalizeCues([attempt])[0]); break; } catch { /* try the plain form */ }
    }
  }
  return out;
}

export const demoHash = hash;
