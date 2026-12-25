// Broadcast graphics: what can go on air, what each template needs, and strict
// validation. Drawing lives in public/core/overlays.
const entry = (label, lane, purpose, variants, copy, minDuration, sample, options = {}) => ({ label, lane, purpose, variants, copy, minDuration, sample, ...options });
const it = (label, value, detail) => ({ label, ...(value === undefined ? {} : { value }), ...(detail ? { detail } : {}) });

const catalog = {
  'lower-third': entry('Lower third', 'strap', 'Name a person, place or topic while the scene plays', ['classic', 'split', 'minimal', 'badge'], { title: 'Name', detail: 'Role' }, 2, { title: 'Mara Quill', detail: 'Harbour master' }),
  scoreboard: entry('Scoreboard', 'scoreboard', 'Keep a running score beside the title', ['stack', 'tiles'], { title: 'Team A', detail: 'Team B' }, 3, { title: 'North', detail: 'South', scoreA: 3, scoreB: 2 }),
  bumper: entry('Station bumper', 'strap', 'Brand the programme or a break with the station mark', ['ident', 'slab', 'orbit'], { title: 'Headline', detail: 'Supporting line' }, 2.5, { title: 'The Lantern Hour', detail: 'Stay with us' }),
  explainer: entry('Explainer', 'strap', 'Set out one rule, term or piece of context', ['card', 'note'], { title: 'Topic', detail: 'Explanation' }, 3, { title: 'How the tide bell works', detail: 'One ring for every foot of water at the pier' }),
  ticker: entry('Ticker', 'strap', 'Run several short headlines under the scene', ['crawl', 'flip'], { title: 'Label', detail: 'Headlines, separated by |' }, 6, { title: 'Headlines', detail: 'Ferry returns to full service | Bake sale raises a record sum | Fog expected after ten' }, { detailMax: 240 }),
  credits: entry('Credits', 'strap', 'Credit the people who made it', ['pair', 'stack', 'crawl'], { title: 'Role or heading', detail: 'Name', itemLabel: 'Name', itemDetail: 'Role' }, 2.5, { title: 'Written by', detail: 'The Lantern Bay writers' }, { items: 'Credits', variantSamples: { crawl: { title: 'With thanks', detail: '', items: [it('Mara Quill', undefined, 'Harbour master'), it('Tobias Fenn', undefined, 'Boat builder'), it('Nana Saffron', undefined, 'Chowder')] } } }),
  standby: entry('Standby', 'strap', 'Hold the audience through a planned pause', ['bars', 'signal'], { title: 'Message', detail: 'Supporting line' }, 3, { title: 'Back shortly', detail: 'Please stay tuned' }),
  clock: entry('Episode clock', 'strap', 'Show elapsed episode time', ['digital', 'dial'], { title: 'Label', detail: 'Context' }, 3, { title: 'Elapsed time', detail: 'First half' }),
  chart: entry('Percentage chart', 'strap', 'Show one share of a whole', ['bar', 'split'], { title: 'Measure', detail: 'Context', itemLabel: 'Side' }, 3, { title: 'Votes in favour', detail: 'Audience poll', percent: 68 }, { items: 'Side names' }),
  'coming-up': entry('Coming up', 'strap', 'Trail what follows', ['promo', 'next'], { title: 'Programme', detail: 'When', itemLabel: 'Programme', itemDetail: 'When' }, 3, { title: 'Evening edition', detail: 'After the break' }, { items: 'Running order', variantSamples: { next: { title: 'Tonight', detail: '', items: [it('Evening edition', undefined, '7:00'), it('The tide report', undefined, '7:30'), it('Late chowder', undefined, '8:00')] } } }),
  location: entry('Location', 'strap', 'Say where the scene is', ['pin', 'map'], { title: 'Place', detail: 'Area' }, 2.5, { title: 'Central Station', detail: 'East entrance' }),
  weather: entry('Weather', 'strap', 'Give conditions and temperature', ['strip', 'outlook'], { title: 'Place', detail: 'Conditions', itemLabel: 'Day', itemValue: 'Degrees', itemDetail: 'Conditions' }, 3, { title: 'North Bay', detail: 'Clear skies', celsius: 18 }, { items: 'Outlook', variantSamples: { outlook: { title: 'North Bay', detail: 'Light rain', celsius: 12, items: [it('Mon', 14, 'Sunny'), it('Tue', 11, 'Rain'), it('Wed', 9, 'Storm'), it('Thu', 13, 'Cloud')] } } }),
  countdown: entry('Countdown', 'strap', 'Count down to the end of the cue', ['bar', 'ring'], { title: 'Label', detail: 'Instruction' }, 3, { title: 'Time remaining', detail: 'Lock in your answer' }),
  'title-card': entry('Title card', 'full', 'Open the episode or a segment', ['center', 'poster', 'strip', 'split'], { title: 'Title', detail: 'Subtitle' }, 2.5, { kicker: 'Tonight', title: 'The Lantern Hour', detail: 'A mystery in three tides' }),
  chapter: entry('Chapter', 'full', 'Break a story into parts', ['numeral', 'plate', 'index'], { title: 'Chapter title', detail: 'Setting', itemLabel: 'Chapter' }, 2, { kicker: 'Chapter 2', title: 'The bell below', detail: 'Later that night' }, { items: 'All chapters', variantSamples: { index: { title: 'The bell below', items: [it('Low tide'), it('The bell below'), it('What the fog kept'), it('Home by morning')] } } }),
  breaking: entry('Breaking news', 'strap', 'Interrupt with an urgent headline', ['band', 'stack', 'flash'], { title: 'Headline', detail: 'Supporting line' }, 3, { title: 'Lighthouse keeper found safe', detail: 'Harbour crews stand down after a six hour search' }),
  alert: entry('Alert', 'strap', 'Warn or notify the audience', ['caution', 'notice'], { title: 'Alert', detail: 'What to do' }, 3, { kicker: 'Until 10 pm', title: 'High surf on the north pier', detail: 'Stay behind the yellow line' }),
  quote: entry('Quote', 'side', 'Put a line of speech or text on screen', ['card', 'oversized', 'margin'], { title: 'Who said it', detail: 'The quote' }, 3, { title: 'Mara Quill', detail: 'The sea never forgets, but it does lose the paperwork.' }, { detailMax: 160 }),
  fact: entry('Fact', 'side', 'Drop in one surprising piece of information', ['card', 'note'], { title: 'Fact', detail: 'More detail' }, 3, { title: 'Clams can live for 500 years', detail: 'The oldest one on record was already old when the pier was built.' }, { detailMax: 160 }),
  stat: entry('Big number', 'side', 'Make one figure land', ['big', 'ring', 'trend'], { title: 'What it measures', detail: 'Context', itemLabel: 'Unit or period', itemValue: 'Value' }, 3, { title: 'Bowls of chowder served', detail: 'Up from 960 last year', items: [it('bowls', 1284)] }, { items: 'Values', variantSamples: { ring: { title: 'Of the town turned out to vote', detail: 'The highest share since 1962', items: [it('%', 74)] }, trend: { title: 'Ferry passengers', detail: 'By month', items: [it('Mar', 210), it('Apr', 260), it('May', 245), it('Jun', 390), it('Jul', 520)] } } }),
  list: entry('List', 'side', 'Build up points one at a time', ['numbered', 'checks'], { title: 'Heading', detail: 'Points, separated by |, if there are no items', itemLabel: 'Point', itemDetail: 'Note' }, 4, { title: 'Before the storm', items: [it('Tie down the boats'), it('Bring in the washing'), it('Ring the bell twice'), it('Put the kettle on')] }, { items: 'Points' }),
  poll: entry('Poll', 'side', 'Show how opinion divides', ['bars', 'columns'], { title: 'Question', detail: 'Sample or source', itemLabel: 'Answer', itemValue: 'Votes' }, 4, { title: 'Who rang the bell?', detail: '412 fictional votes', items: [it('The keeper', 48), it('The gull', 31), it('Nobody', 21)] }, { items: 'Answers' }),
  leaderboard: entry('Leaderboard', 'side', 'Rank contestants by score', ['rows', 'podium'], { title: 'Heading', detail: 'Context', itemLabel: 'Name', itemValue: 'Score', itemDetail: 'Note' }, 4, { title: 'Chowder cup', items: [it('Nana Saffron', 940), it('Tobias Fenn', 875), it('Mara Quill', 860), it('Pip', 420)] }, { items: 'Standings' }),
  versus: entry('Versus', 'full', 'Set two sides against each other', ['clash', 'card'], { title: 'Event, or side A', detail: 'Note, or side B', itemLabel: 'Side', itemValue: 'Score', itemDetail: 'Note' }, 2.5, { title: 'The final', items: [it('Nana Saffron', undefined, 'Undefeated since spring'), it('Tobias Fenn', undefined, 'First time challenger')] }, { items: 'Two sides' }),
  message: entry('Message', 'side', 'Show a text conversation', ['bubbles', 'notification'], { title: 'From', detail: 'Message', itemLabel: 'From', itemDetail: 'Message' }, 3, { title: 'Pip', detail: 'Are you at the pier yet?', items: [it('Me', undefined, 'Two minutes away'), it('Pip', undefined, 'Bring the big lantern')] }, { items: 'Replies', detailMax: 160 }),
  'call-in': entry('Call in', 'corner', 'Introduce a caller on the line', ['card', 'line'], { title: 'Caller', detail: 'Place or topic' }, 3, { title: 'Dot from Pier 9', detail: 'Has seen the light twice' }),
  'now-playing': entry('Now playing', 'corner', 'Credit the music in a scene', ['vinyl', 'wave'], { title: 'Track', detail: 'Artist' }, 3, { title: 'Slow Boat Home', detail: 'The Lantern Bay Trio' }),
  rating: entry('Rating', 'corner', 'Give an advisory or a review score', ['stamp', 'stars'], { title: 'Rating or subject', detail: 'Reason or source', itemValue: 'Stars out of 5' }, 2.5, { title: 'ALL welcome aboard', detail: 'Mild fog, one loud bell' }, { items: 'Score', variantSamples: { stars: { title: 'The Dizzy Clam', detail: 'Our reviewer went twice', items: [it('Stars', 4.5)] } } }),
  stinger: entry('Stinger', 'full', 'Cover a scene change with a branded wipe', ['wipe', 'burst', 'shutter'], { title: 'Word or phrase', detail: 'Supporting line' }, 1, { title: 'Meanwhile' }, { duration: 1.6 }),
};

export const cueTypes = Object.freeze(Object.keys(catalog));

export const cueIcons = Object.freeze(['news', 'bolt', 'alert', 'info', 'question', 'check', 'cross', 'star', 'heart', 'trophy', 'medal', 'flag', 'pin', 'map', 'globe',
  'clock', 'timer', 'calendar', 'sun', 'moon', 'cloud', 'partly-cloudy', 'rain', 'snow', 'storm', 'wind', 'fog', 'thermometer', 'phone', 'chat', 'mail', 'mic', 'camera',
  'play', 'music', 'disc', 'speaker', 'chart', 'trend-up', 'trend-down', 'poll', 'list', 'book', 'bulb', 'food', 'boat', 'car', 'home', 'search', 'gift', 'ticket',
  'person', 'people', 'fire', 'arrow', 'quote']);

export const cueLimits = Object.freeze({ title: 48, detail: 80, kicker: 24, items: 6, itemLabel: 32, itemDetail: 40, itemValue: 1e9 });
const limitsFor = type => type === 'scoreboard' ? { title: 12, detail: 12 } : { title: cueLimits.title, detail: catalog[type]?.detailMax ?? cueLimits.detail };
export const cueTextLimits = limitsFor;

export const cueMetrics = {
  chart: { key: 'percent', label: 'Percentage', min: 0, max: 100, initial: 68 },
  weather: { key: 'celsius', label: 'Temperature (°C)', min: -100, max: 100, initial: 18 },
};

const extras = { scoreboard: ['scoreA', 'scoreB'], chart: ['percent'], weather: ['celsius'] };
const freeze = value => { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; };

// Everything a picker or planner needs to choose and fill in a graphic. `sample`
// is a complete valid cue; `variantSamples` holds copy that suits one variant.
export const cueCatalog = freeze(Object.fromEntries(Object.entries(catalog).map(([type, { copy, sample, duration, variantSamples = {}, items, detailMax, ...rest }]) => {
  const complete = copyOf => ({ type, start: 0, duration: duration ?? Math.max(5, rest.minDuration), detail: '', ...copyOf });
  return [type, { ...rest, items: items ?? null, copy, limits: limitsFor(type),
    fields: ['title', 'detail', ...(extras[type] ?? []), 'kicker', 'icon', ...(items ? ['items'] : [])],
    sample: complete(sample), variantSamples: Object.fromEntries(Object.entries(variantSamples).map(([variant, own]) => [variant, complete({ ...own, variant })])) }];
})));

// The sample copy for one variant, ready to edit.
export function sampleCue(type, variant, start = 0) {
  const known = Object.hasOwn(cueCatalog, type) ? cueCatalog[type] : null;
  if (!known) throw new Error('Unknown template');
  const sample = structuredClone(known.variantSamples[variant] ?? known.sample);
  return normalizeCues([{ ...sample, start, ...(variant ? { variant } : {}) }])[0];
}

// A reusable three-card opening built from ordinary editable cues.
export function openingSequence(episode, at = 0) {
  const title = String(episode.title || 'Tonight').trim().slice(0, 48);
  const cast = (episode.cast || []).filter(Boolean).slice(0, 3).join(' • ').slice(0, 80);
  return normalizeCues([
    {type:'bumper',start:at,duration:5,title:title.slice(0,48),detail:'Original local programming'},
    {type:'explainer',start:at+5,duration:4,title:'TONIGHT',detail:(cast || 'A new episode').slice(0,80)},
    {type:'lower-third',start:at+9,duration:4,title:title.slice(0,48),detail:'A fictional presentation'}
  ]);
}

export function lowerThirdCue({title, detail = '', start = 0, duration = 4} = {}) {
  return normalizeCues([{
    type: 'lower-third', start, duration,
    title: String(title || 'GUEST').trim().slice(0, 48) || 'GUEST',
    detail: String(detail).trim().slice(0, 80),
  }])[0];
}

export function debateNameplate(name, role = 'Panelist', start = 0) {
  return normalizeCues([{
    type: 'lower-third', start, duration: 4,
    title: String(name || 'PANELIST').trim().slice(0, 48) || 'PANELIST',
    detail: String(role || 'Panelist').trim().slice(0, 80),
  }])[0];
}

export function documentaryMapCue({title = 'THE TOWN', detail = 'Fictional reconstruction', start = 0} = {}) {
  return normalizeCues([{
    type: 'location', start, duration: 5,
    title: String(title).trim().slice(0, 48) || 'THE TOWN',
    detail: String(detail).trim().slice(0, 80),
  }])[0];
}

export function interviewLowerThird(name, role = 'Former resident', start = 0) {
  return normalizeCues([{
    type: 'lower-third', start, duration: 5,
    title: String(name || 'RESIDENT').trim().slice(0, 48) || 'RESIDENT',
    detail: String(role).trim().slice(0, 80),
  }])[0];
}

export function defaultCue(type = 'lower-third', start = 0, title = 'NEW GRAPHIC') {
  if (!cueTypes.includes(type)) throw new Error('Unknown template');
  const board = type === 'scoreboard';
  const cue = {type,start:Math.max(0,Math.min(14999.9,Number(start)||0)),duration:board?8:4,
    title:String(title || (board ? 'HOME AWAY' : 'NEW GRAPHIC')).trim().slice(0,board?12:48) || (board?'HOME AWAY':'NEW GRAPHIC'),
    detail:board?'0 - 0':'Edit in the timeline inspector'};
  // Data graphics start with example rows; an empty chart says nothing.
  const rows = cueCatalog[type].sample.items;
  if (rows) cue.items = structuredClone(rows);
  cue.duration = Math.max(cue.duration, cueCatalog[type].minDuration);
  if (type === 'stinger') cue.duration = cueCatalog[type].sample.duration;
  if (type === 'scoreboard') Object.assign(cue,{scoreA:0,scoreB:0});
  if (cueMetrics[type]) cue[cueMetrics[type].key] = cueMetrics[type].initial;
  return normalizeCues([cue])[0];
}

export function normalizeCues(value) {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || value.length > 100) throw new Error('Expected up to 100 graphics cues');
  return Array.from(value, (cue, index) => {
    const fail = message => { throw new Error(`Cue ${index + 1}: ${message}`); };
    if (!cueTypes.includes(cue?.type)) fail('unknown template');
    const { type, start, duration } = cue;
    if (!Number.isFinite(start) || start < 0 || start >= 15000) fail('invalid start time');
    if (!Number.isFinite(duration) || duration < .1 || duration > 15000) fail('duration must be 0.1–15000 seconds');
    const board = type === 'scoreboard';
    const fields = ['type', 'start', 'duration', 'title', 'detail', 'variant', 'kicker', 'icon', 'items'];
    if (board) fields.push('scoreA', 'scoreB');
    const metric = cueMetrics[type];
    if (metric) fields.push(metric.key);
    if (Object.keys(cue).some(key => !fields.includes(key))) fail('unknown field');
    function text(key, max, required) {
      const raw = cue[key] === undefined && !required ? '' : cue[key];
      if (typeof raw !== 'string' || raw.length > max || (required && !raw.trim())) {
        fail(`${key} must be ${required ? 1 : 0}–${max} characters`);
      }
      return raw.trim().replace(/\s+/g, ' ');
    }
    const limits = limitsFor(type);
    const title = text('title', limits.title, true);
    const detail = text('detail', limits.detail, board);
    const result = { type, start, duration, title, detail };
    if (metric) {
      const { key, min, max } = metric;
      if (!Number.isInteger(cue[key]) || cue[key] < min || cue[key] > max) {
        fail(`${key} must be an integer from ${min} to ${max}`);
      }
      result[key] = cue[key];
    }
    if (board) {
      for (const key of ['scoreA', 'scoreB']) {
        if (!Number.isInteger(cue[key]) || cue[key] < 0 || cue[key] > 999) fail('scores must be integers from 0 to 999');
        result[key] = cue[key];
      }
    }
    // Optional fields are kept only when set, so earlier cues are unchanged.
    if (cue.variant !== undefined) {
      if (!catalog[type].variants.includes(cue.variant)) fail(`variant must be one of ${catalog[type].variants.join(', ')}`);
      result.variant = cue.variant;
    }
    const kicker = text('kicker', cueLimits.kicker, false);
    if (kicker) result.kicker = kicker;
    if (cue.icon !== undefined) {
      if (!cueIcons.includes(cue.icon)) fail(`unknown icon ${JSON.stringify(cue.icon)}`);
      result.icon = cue.icon;
    }
    const items = normalizeItems(cue.items, fail);
    if (items?.length) result.items = items;
    return result;
  });
}

function normalizeItems(items, fail) {
  if (items === undefined) return undefined;
  if (!Array.isArray(items) || items.length > cueLimits.items) fail(`items must be a list of up to ${cueLimits.items}`);
  return Array.from(items, (item, i) => {
    const where = `item ${i + 1}`;
    if (!item || typeof item !== 'object' || Array.isArray(item)) fail(`${where} must have a label`);
    const extra = Object.keys(item).find(key => !['label', 'value', 'detail'].includes(key));
    if (extra) fail(`${where} has an unknown field ${JSON.stringify(extra)}`);
    const text = (key, max, required) => {
      const raw = item[key] === undefined && !required ? '' : item[key];
      if (typeof raw !== 'string' || raw.length > max || (required && !raw.trim())) fail(`${where} ${key} must be ${required ? 1 : 0}–${max} characters`);
      return raw.trim().replace(/\s+/g, ' ');
    };
    const row = { label: text('label', cueLimits.itemLabel, true) };
    if (item.value !== undefined) {
      if (typeof item.value !== 'number' || !Number.isFinite(item.value) || Math.abs(item.value) > cueLimits.itemValue) fail(`${where} value must be a number within ±1,000,000,000`);
      row.value = item.value;
    }
    const detail = text('detail', cueLimits.itemDetail, false);
    if (detail) row.detail = detail;
    return row;
  });
}
