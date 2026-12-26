// Pure RizzTV theater catalog helpers. Safe to import from Node tests and the browser player.

export const FEATURED = ['willy-wonka-tarantino', 'the-room', 'die-hard', 'jingle-all-the-way', 'back-to-the-future', 'the-grinch', 'star-wars', 'bad-santa', 'arrested-development-s1', 'talladega-nights', 'pulp-fiction'];
export const HOLIDAY = ['die-hard', 'jingle-all-the-way', 'the-grinch', 'bad-santa'];
export const FILMS = ['willy-wonka-tarantino', 'the-room', 'die-hard', 'jingle-all-the-way', 'star-wars', 'back-to-the-future', 'the-grinch', 'pulp-fiction', 'ghostbusters', 'bad-santa', 'talladega-nights', 'harry-potter', 'beavis-and-butthead'];
export const SERIES = ['arrested-development-s1', 'arrested-development-s2', 'arrested-development-s3', 'sesame-street', 'rizztv-commercials'];
export const ORIGINALS = ['sub-standard', 'dead-weight', 'nobody-asked', 'carry-on', 'human-in-the-loop', 'night-rate', 'good-bones', 'hench', 'maple-court', 'high-water', 'dry-gulch', 'waiting-room', 'puddle-post', 'under-the-hedge', 'casa-marigold', 'teapot-alibi', 'after-the-bell', 'hard-sweep', 'teasel-hall', 'lesser-prophecy', 'partial-powers', 'low-tide', 'lamp-light', 'one-bag', 'detention-fm', 'seed-ship', 'lifeboat-nine', 'pit-stop-bloom', 'ring-of-pluto', 'fog-harbor-blues', 'supper-rush', 'curtain-up', 'gate-fourteen', 'night-museum', 'sunset-court', 'hex-and-homework', 'iron-sprout', 'black-flag-bakery', 'second-fiddle', 'storm-desk', 'paper-crown-wrestling', 'last-lot', 'tide-station', 'knights-move', 'vow-and-disorder', 'mountain-rescue', 'rizztv-commercials'];
export const ORDER = [...FILMS, ...SERIES, ...ORIGINALS];

export const isReel = (movie) => !!(movie && (movie.type === 'commercials' || movie.noMidrollAds));
export const unitOf = (movie) => (movie && movie.unit === 'commercials') ? 'commercials' : (movie && movie.unit === 'episodes') ? 'episodes' : 'chapters';
export const UnitOf = (movie) => (movie && movie.unit === 'commercials') ? 'Commercials' : (movie && movie.unit === 'episodes') ? 'Episodes' : 'Chapters';
export const unitShort = (movie) => (movie && movie.unit === 'commercials') ? 'ads' : (movie && movie.unit === 'episodes') ? 'ep' : 'ch';

export function ordered(list, order = ORDER) {
  return [...list].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}

export function matchesQuery(movie, query) {
  if (!query) return true;
  const hay = [movie.title, movie.subtitle, movie.year, movie.kind, movie.type, ...(movie.genres || []), ...(movie.keywords || [])].filter(Boolean).join(' ').toLowerCase();
  return query.toLowerCase().split(/\s+/).every((word) => hay.includes(word));
}

export function filterMovies(movies, { filter = 'home', query = '' } = {}) {
  let pool = movies.filter((movie) => matchesQuery(movie, query.trim()));
  if (filter === 'movies') pool = pool.filter((movie) => movie.kind !== 'series');
  if (filter === 'series') pool = pool.filter((movie) => movie.kind === 'series');
  if (filter === 'holiday') pool = pool.filter((movie) => HOLIDAY.includes(movie.id) || (movie.genres || []).includes('Holiday'));
  return pool;
}

export function parseHash(hash, movies) {
  const h = decodeURIComponent(String(hash || '').replace(/^#/, '')).trim().toLowerCase();
  if (!h) return null;
  const legacy = h.match(/^ch(\d{1,2})$/);
  if (legacy) {
    const sw = movies.find((movie) => movie.id === 'star-wars') || movies[0];
    if (!sw) return null;
    return { movie: sw, index: sw.chapters.findIndex((chapter) => chapter.number === Number(legacy[1])) };
  }
  const [mid, cid] = h.split('/');
  const movie = movies.find((item) => item.id === mid);
  if (!movie) return null;
  let index = 0;
  if (cid) {
    const match = cid.match(/^(?:ch|ep)(\d{1,2})$/);
    const i = match ? movie.chapters.findIndex((chapter) => chapter.number === Number(match[1])) : -1;
    if (i >= 0) index = i;
  }
  return { movie, index };
}

export function shuffle(list, random = Math.random) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function nextAdFromDeck({ ids, deck = [], last = null, random = Math.random }) {
  if (!ids.length) return { id: null, deck: [], last };
  let nextDeck = deck.filter((id) => ids.includes(id));
  if (!nextDeck.length) {
    nextDeck = shuffle(ids, random);
    if (nextDeck.length > 1 && nextDeck[0] === last) nextDeck.push(nextDeck.shift());
  }
  const id = nextDeck.shift();
  return { id, deck: nextDeck, last: id };
}

export function shouldInsertMidroll({ adsEnabled, movie, ads, chapterIndex, chapterCount }) {
  return !!(adsEnabled && !isReel(movie) && (ads || []).length && chapterIndex >= 0 && chapterIndex < chapterCount);
}

export function theaterRoot(fromUrl = import.meta.url) {
  const url = new URL('.', fromUrl);
  if (url.pathname.endsWith('/rizztv/')) return new URL('../', url);
  return url;
}
