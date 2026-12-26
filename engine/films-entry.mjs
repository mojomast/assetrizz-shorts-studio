// RizzTV Originals and shorts (PR #42 film kit + PR #43 asset library), browser entry.
import {castEpisode, makeKit} from './lib/commercials/kit.mjs';
import {makeCine} from './lib/originals/cine.mjs';
import {prepareCast} from './public/core/tv-rigs.mjs';
import f_big_honk from './lib/originals/films/big-honk.mjs';
import f_captain_lint from './lib/originals/films/captain-lint.mjs';
import f_dust_to_dust from './lib/originals/films/dust-to-dust.mjs';
import f_elevator_pitch from './lib/originals/films/elevator-pitch.mjs';
import f_gnome_island from './lib/originals/films/gnome-island.mjs';
import f_goose_noir from './lib/originals/films/goose-noir.mjs';
import f_high_noon_rinse from './lib/originals/films/high-noon-rinse.mjs';
import f_honk_court from './lib/originals/films/honk-court.mjs';
import f_i_agree from './lib/originals/films/i-agree.mjs';
import f_is_it_ham from './lib/originals/films/is-it-ham.mjs';
import f_last_muffin from './lib/originals/films/last-muffin.mjs';
import f_local_weather from './lib/originals/films/local-weather.mjs';
import f_mandatory_fun from './lib/originals/films/mandatory-fun.mjs';
import f_moon_landlord from './lib/originals/films/moon-landlord.mjs';
import f_one_crisp from './lib/originals/films/one-crisp.mjs';
import f_one_take from './lib/originals/films/one-take.mjs';
import f_power_nap from './lib/originals/films/power-nap.mjs';
import f_queue_finals from './lib/originals/films/queue-finals.mjs';
import f_return_policy from './lib/originals/films/return-policy.mjs';
import f_silent_running_sandwich from './lib/originals/films/silent-running-sandwich.mjs';
import f_sock_neighbourhood from './lib/originals/films/sock-neighbourhood.mjs';
import f_sofa_so_good from './lib/originals/films/sofa-so-good.mjs';
import f_soup_knows from './lib/originals/films/soup-knows.mjs';
import f_tape_four from './lib/originals/films/tape-four.mjs';
import f_the_chair_waits from './lib/originals/films/the-chair-waits.mjs';
import f_the_ham_job from './lib/originals/films/the-ham-job.mjs';
import f_the_left_sock from './lib/originals/films/the-left-sock.mjs';
import f_the_red_stapler_of_destiny from './lib/originals/films/the-red-stapler-of-destiny.mjs';
import f_welcome_back from './lib/originals/films/welcome-back.mjs';
import f_wild_baggage from './lib/originals/films/wild-baggage.mjs';
import f_guess_the_wet from './lib/originals/films/guess-the-wet.mjs';
import f_good_dirt_ep1 from '../movies/good-dirt-with-dale/stage/good-dirt-ep1.mjs';
import f_good_dirt_ep2 from '../movies/good-dirt-with-dale/stage/good-dirt-ep2.mjs';
import f_good_dirt_ep3 from '../movies/good-dirt-with-dale/stage/good-dirt-ep3.mjs';
import f_good_dirt_ep4 from '../movies/good-dirt-with-dale/stage/good-dirt-ep4.mjs';
import f_pawn_of_the_dead from './lib/originals/films/pawn-of-the-dead.mjs';
import f_worlds_worst_translator from './lib/originals/films/worlds-worst-translator.mjs';
import f_the_quiet_hour_with_greg from './lib/originals/films/the-quiet-hour-with-greg.mjs';
export const FILMS = {
  'good-dirt-with-dale-ep1': f_good_dirt_ep1,
  'good-dirt-with-dale-ep2': f_good_dirt_ep2,
  'good-dirt-with-dale-ep3': f_good_dirt_ep3,
  'good-dirt-with-dale-ep4': f_good_dirt_ep4,
  'big-honk': f_big_honk,
  'captain-lint': f_captain_lint,
  'dust-to-dust': f_dust_to_dust,
  'elevator-pitch': f_elevator_pitch,
  'gnome-island': f_gnome_island,
  'goose-noir': f_goose_noir,
  'high-noon-rinse': f_high_noon_rinse,
  'honk-court': f_honk_court,
  'i-agree': f_i_agree,
  'is-it-ham': f_is_it_ham,
  'last-muffin': f_last_muffin,
  'local-weather': f_local_weather,
  'mandatory-fun': f_mandatory_fun,
  'moon-landlord': f_moon_landlord,
  'one-crisp': f_one_crisp,
  'one-take': f_one_take,
  'power-nap': f_power_nap,
  'queue-finals': f_queue_finals,
  'return-policy': f_return_policy,
  'silent-running-sandwich': f_silent_running_sandwich,
  'sock-neighbourhood': f_sock_neighbourhood,
  'sofa-so-good': f_sofa_so_good,
  'soup-knows': f_soup_knows,
  'tape-four': f_tape_four,
  'the-chair-waits': f_the_chair_waits,
  'the-ham-job': f_the_ham_job,
  'the-left-sock': f_the_left_sock,
  'the-red-stapler-of-destiny': f_the_red_stapler_of_destiny,
  'welcome-back': f_welcome_back,
  'wild-baggage': f_wild_baggage,
  'guess-the-wet': f_guess_the_wet,
  'pawn-of-the-dead': f_pawn_of_the_dead,
  'worlds-worst-translator': f_worlds_worst_translator,
  'the-quiet-hour-with-greg': f_the_quiet_hour_with_greg
};
const prepared = new Map();
export async function loadFilm(id) {
  const film = FILMS[id];
  if (!film) throw new Error('unknown film ' + id);
  if (!prepared.has(id)) {
    prepared.set(id, (async () => {
      const episode = castEpisode(film);
      const { errors } = await prepareCast(episode);
      if (errors && errors.length) console.warn('film rig errors', id, errors);
      const ads = {};
      for (const adId of film.ads || []) {
        const ad = (await import('./lib/commercials/ads/' + adId + '.mjs')).default;
        const ep = castEpisode(ad);
        const r = await prepareCast(ep);
        if (r.errors && r.errors.length) console.warn('film ad rig errors', adId, r.errors);
        ads[adId] = { ad, kit: makeKit(document.createElement('canvas').getContext('2d'), ad, ep) };
      }
      return { film, episode, ads };
    })());
  }
  return prepared.get(id);
}
// Draw one 1280x720 frame of a film at time t (seconds) onto ctx, scaled to the canvas.
export function drawFilm(ctx, entry, t, { captions = true } = {}) {
  const { film, episode, ads } = entry;
  const canvas = ctx.canvas, scale = canvas.width / 1280;
  const k = entry.k && entry.k.ctx === ctx ? entry.k : (entry.k = makeCine(ctx, film, episode, { ads }));
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  k.at(Math.max(0, Math.min(film.seconds - 1 / 120, t)));
  k.captionStyle = null;
  film.draw(k);
  ctx.restore();
  if (captions) k.captions();
  k.text('RizzTV ORIGINAL', 24, 30, { size: 15, weight: 800, align: 'left', fill: '#ffffff', alpha: .6, stroke: '#000', width: 3, quiet: true });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
