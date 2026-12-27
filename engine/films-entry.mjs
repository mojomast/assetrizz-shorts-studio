// RizzTV Originals and shorts (PR #42 film kit + PR #43 asset library), browser entry.
import {castEpisode, makeKit} from './lib/commercials/kit.mjs';
import {makeCine} from './lib/originals/cine.mjs';
import {prepareCast} from './public/core/tv-rigs.mjs';
import f_big_honk from './lib/originals/films/big-honk.mjs';
import last_fry from './lib/originals/films/last-fry.mjs';
import moonJob from './lib/originals/films/the-moon-job.mjs';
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
import f_bumper_after_dark from './lib/originals/films/bumper-after-dark.mjs';
import f_bumper_channel_surf from './lib/originals/films/bumper-channel-surf.mjs';
import f_bumper_coming_up_next from './lib/originals/films/bumper-coming-up-next.mjs';
import f_bumper_couch_dive from './lib/originals/films/bumper-couch-dive.mjs';
import f_bumper_farm_fresh from './lib/originals/films/bumper-farm-fresh.mjs';
import f_bumper_neon_city from './lib/originals/films/bumper-neon-city.mjs';
import f_bumper_popcorn_pop from './lib/originals/films/bumper-popcorn-pop.mjs';
import f_bumper_retro_vhs from './lib/originals/films/bumper-retro-vhs.mjs';
import f_bumper_space_broadcast from './lib/originals/films/bumper-space-broadcast.mjs';
import f_bumper_stay_tuned from './lib/originals/films/bumper-stay-tuned.mjs';
import f_bumper_bee_line from './lib/originals/films/bumper-bee-line.mjs';
import f_bumper_big_reveal from './lib/originals/films/bumper-big-reveal.mjs';
import f_bumper_ice_cream_truck from './lib/originals/films/bumper-ice-cream-truck.mjs';
import f_bumper_orchard_drop from './lib/originals/films/bumper-orchard-drop.mjs';
import f_bumper_pipe_burst from './lib/originals/films/bumper-pipe-burst.mjs';
import f_bumper_pixel_arcade from './lib/originals/films/bumper-pixel-arcade.mjs';
import f_bumper_pond_ripple from './lib/originals/films/bumper-pond-ripple.mjs';
import f_bumper_rizz_rain from './lib/originals/films/bumper-rizz-rain.mjs';
import f_bumper_sourdough_rise from './lib/originals/films/bumper-sourdough-rise.mjs';
import f_bumper_weather_report from './lib/originals/films/bumper-weather-report.mjs';
import f_csi_food_court from './lib/originals/films/csi-food-court.mjs';
import f_hive_minded from './lib/originals/films/hive-minded.mjs';
import f_still_waters from './lib/originals/films/still-waters.mjs';
import f_grandmas_tactical_kitchen from './lib/originals/films/grandmas-tactical-kitchen.mjs';
import f_extreme_commute_the_musical from './lib/originals/films/extreme-commute-the-musical.mjs';
import f_group_chat from './lib/originals/films/group-chat.mjs';
import f_set_silent_reels from './lib/originals/films/set-silent-reels.mjs';
import f_field_notes_mara_reed from './lib/originals/films/field-notes-mara-reed.mjs';
import f_field_notes_mara_reed_cover_crops_compost from './lib/originals/films/field-notes-mara-reed-cover-crops-compost.mjs';
import f_field_notes_mara_reed_phosphorus from './lib/originals/films/field-notes-mara-reed-phosphorus.mjs';
import f_field_notes_mara_reed_potassium from './lib/originals/films/field-notes-mara-reed-potassium.mjs';
import f_field_notes_mara_reed_soil_ph_lime from './lib/originals/films/field-notes-mara-reed-soil-ph-lime.mjs';
import f_rise_and_grind from './lib/originals/films/rise-and-grind.mjs';
import f_grafted from './lib/originals/films/grafted.mjs';
import f_dino_real_estate from './lib/originals/films/dino-real-estate.mjs';
import f_elevator_pitch_heist from './lib/originals/films/elevator-pitch-heist.mjs';
import f_ghost_inspector_general from './lib/originals/films/ghost-inspector-general.mjs';
import f_noodle_fist from './lib/originals/films/noodle-fist.mjs';
import f_orbital_dmv from './lib/originals/films/orbital-dmv.mjs';
import f_polite_heist from './lib/originals/films/polite-heist.mjs';
import f_shadow_tax from './lib/originals/films/shadow-tax.mjs';
import f_speed_of_soup from './lib/originals/films/speed-of-soup.mjs';
import f_suburban_kaiju_hoa from './lib/originals/films/suburban-kaiju-hoa.mjs';
import f_pipe_dreams from './lib/originals/films/pipe-dreams.mjs';
import f_space_hoa from './lib/originals/films/space-hoa.mjs';
import f_antique_roadshow_scam from './lib/originals/films/antique-roadshow-scam.mjs';
import f_cart_giga_drive from './lib/originals/films/cart-giga-drive.mjs';
import f_midnight_drive_thru from './lib/originals/films/midnight-drive-thru.mjs';
import f_unexpected_item from './lib/originals/films/unexpected-item.mjs';
import f_antique_road_rage from './lib/originals/films/antique-road-rage.mjs';
import f_antique_tupperware from './lib/originals/films/antique-tupperware.mjs';
import f_dentist_small_talk from './lib/originals/films/dentist-small-talk.mjs';
import f_elevator_agreement from './lib/originals/films/elevator-agreement.mjs';
import f_grandma_esports_pro from './lib/originals/films/grandma-esports-pro.mjs';
import f_gym_bro_librarian from './lib/originals/films/gym-bro-librarian.mjs';
import f_haunted_ikea from './lib/originals/films/haunted-ikea.mjs';
import f_hoa_space_station from './lib/originals/films/hoa-space-station.mjs';
import f_hungry_roommate from './lib/originals/films/hungry-roommate.mjs';
import f_lawn_order from './lib/originals/films/lawn-order.mjs';
import f_magical_tax_season from './lib/originals/films/magical-tax-season.mjs';
import f_mall_walkers from './lib/originals/films/mall-walkers.mjs';
import f_medieval_tech_support from './lib/originals/films/medieval-tech-support.mjs';
import f_midnight_laundromat_detective from './lib/originals/films/midnight-laundromat-detective.mjs';
import f_neo_suburb_2099 from './lib/originals/films/neo-suburb-2099.mjs';
import f_outrun_the_pack_crocs from './lib/originals/films/outrun-the-pack-crocs.mjs';
import f_outrun_the_pack_hyenas from './lib/originals/films/outrun-the-pack-hyenas.mjs';
import f_outrun_the_pack_lions from './lib/originals/films/outrun-the-pack-lions.mjs';
import f_outrun_the_pack_wolves from './lib/originals/films/outrun-the-pack-wolves.mjs';
import f_painted_bench_ch01 from './lib/originals/films/painted-bench-ch01.mjs';
import f_painted_bench_ch02 from './lib/originals/films/painted-bench-ch02.mjs';
import f_painted_bench_ch03 from './lib/originals/films/painted-bench-ch03.mjs';
import f_painted_bench_ch04 from './lib/originals/films/painted-bench-ch04.mjs';
import f_painted_bench_ch05 from './lib/originals/films/painted-bench-ch05.mjs';
import f_parallel_park_99 from './lib/originals/films/parallel-park-99.mjs';
import f_pigeon_air_traffic from './lib/originals/films/pigeon-air-traffic.mjs';
import f_ping_pong_heart from './lib/originals/films/ping-pong-heart.mjs';
import f_quiet_car from './lib/originals/films/quiet-car.mjs';
import f_range_of_motion from './lib/originals/films/range-of-motion.mjs';
import f_set_dough_club from './lib/originals/films/set-dough-club.mjs';
import f_set_ink_hours from './lib/originals/films/set-ink-hours.mjs';
import f_tiny_mayor_big_pigeon from './lib/originals/films/tiny-mayor-big-pigeon.mjs';
import f_underwater_cooking_show from './lib/originals/films/underwater-cooking-show.mjs';
import f_bake_off_99 from './lib/originals/films/bake-off-99.mjs';
import f_brick_and_shorty_crystal_detention from './lib/originals/films/brick-and-shorty-crystal-detention.mjs';
import f_brick_and_shorty_goo_zoo from './lib/originals/films/brick-and-shorty-goo-zoo.mjs';
import f_brick_and_shorty_mushroom_court from './lib/originals/films/brick-and-shorty-mushroom-court.mjs';
import f_brick_and_shorty_sock_dimension from './lib/originals/films/brick-and-shorty-sock-dimension.mjs';
import f_happy_anniversary_p1 from './lib/originals/films/happy-anniversary-p1.mjs';
import f_happy_anniversary_p2 from './lib/originals/films/happy-anniversary-p2.mjs';
import f_happy_anniversary_p3 from './lib/originals/films/happy-anniversary-p3.mjs';
import f_happy_anniversary_p4 from './lib/originals/films/happy-anniversary-p4.mjs';
import f_haunted_food_truck from './lib/originals/films/haunted-food-truck.mjs';
import f_set_lantern_tales from './lib/originals/films/set-lantern-tales.mjs';
import f_set_made_up_numbers from './lib/originals/films/set-made-up-numbers.mjs';
import f_set_night_signal from './lib/originals/films/set-night-signal.mjs';
import f_set_paper_wild from './lib/originals/films/set-paper-wild.mjs';
import f_set_patent_pending from './lib/originals/films/set-patent-pending.mjs';
import f_set_punctuation from './lib/originals/films/set-punctuation.mjs';
import f_set_side_quests from './lib/originals/films/set-side-quests.mjs';
import f_the_allen_key from './lib/originals/films/the-allen-key.mjs';
import f_thermostat_wars from './lib/originals/films/thermostat-wars.mjs';
import f_time_travel_barista from './lib/originals/films/time-travel-barista.mjs';
import f_vampire_dmv from './lib/originals/films/vampire-dmv.mjs';
import f_wave_of_laundry from './lib/originals/films/wave-of-laundry.mjs';
export const FILMS = {
  'the-moon-job': moonJob,
  'last-fry': last_fry,
  'bake-off-99': f_bake_off_99,
  'brick-and-shorty-crystal-detention': f_brick_and_shorty_crystal_detention,
  'brick-and-shorty-goo-zoo': f_brick_and_shorty_goo_zoo,
  'brick-and-shorty-mushroom-court': f_brick_and_shorty_mushroom_court,
  'brick-and-shorty-sock-dimension': f_brick_and_shorty_sock_dimension,
  'happy-anniversary-p1': f_happy_anniversary_p1,
  'happy-anniversary-p2': f_happy_anniversary_p2,
  'happy-anniversary-p3': f_happy_anniversary_p3,
  'happy-anniversary-p4': f_happy_anniversary_p4,
  'haunted-food-truck': f_haunted_food_truck,
  'set-lantern-tales': f_set_lantern_tales,
  'set-made-up-numbers': f_set_made_up_numbers,
  'set-night-signal': f_set_night_signal,
  'set-paper-wild': f_set_paper_wild,
  'set-patent-pending': f_set_patent_pending,
  'set-punctuation': f_set_punctuation,
  'set-side-quests': f_set_side_quests,
  'the-allen-key': f_the_allen_key,
  'thermostat-wars': f_thermostat_wars,
  'time-travel-barista': f_time_travel_barista,
  'vampire-dmv': f_vampire_dmv,
  'wave-of-laundry': f_wave_of_laundry,
  'antique-road-rage': f_antique_road_rage,
  'antique-tupperware': f_antique_tupperware,
  'dentist-small-talk': f_dentist_small_talk,
  'elevator-agreement': f_elevator_agreement,
  'grandma-esports-pro': f_grandma_esports_pro,
  'gym-bro-librarian': f_gym_bro_librarian,
  'haunted-ikea': f_haunted_ikea,
  'hoa-space-station': f_hoa_space_station,
  'hungry-roommate': f_hungry_roommate,
  'lawn-order': f_lawn_order,
  'magical-tax-season': f_magical_tax_season,
  'mall-walkers': f_mall_walkers,
  'medieval-tech-support': f_medieval_tech_support,
  'midnight-laundromat-detective': f_midnight_laundromat_detective,
  'neo-suburb-2099': f_neo_suburb_2099,
  'outrun-the-pack-crocs': f_outrun_the_pack_crocs,
  'outrun-the-pack-hyenas': f_outrun_the_pack_hyenas,
  'outrun-the-pack-lions': f_outrun_the_pack_lions,
  'outrun-the-pack-wolves': f_outrun_the_pack_wolves,
  'painted-bench-ch01': f_painted_bench_ch01,
  'painted-bench-ch02': f_painted_bench_ch02,
  'painted-bench-ch03': f_painted_bench_ch03,
  'painted-bench-ch04': f_painted_bench_ch04,
  'painted-bench-ch05': f_painted_bench_ch05,
  'parallel-park-99': f_parallel_park_99,
  'pigeon-air-traffic': f_pigeon_air_traffic,
  'ping-pong-heart': f_ping_pong_heart,
  'quiet-car': f_quiet_car,
  'range-of-motion': f_range_of_motion,
  'set-dough-club': f_set_dough_club,
  'set-ink-hours': f_set_ink_hours,
  'tiny-mayor-big-pigeon': f_tiny_mayor_big_pigeon,
  'underwater-cooking-show': f_underwater_cooking_show,
  'antique-roadshow-scam': f_antique_roadshow_scam,
  'cart-giga-drive': f_cart_giga_drive,
  'midnight-drive-thru': f_midnight_drive_thru,
  'unexpected-item': f_unexpected_item,
  'pipe-dreams': f_pipe_dreams,
  'space-hoa': f_space_hoa,
  'elevator-pitch-heist': f_elevator_pitch_heist,
  'ghost-inspector-general': f_ghost_inspector_general,
  'noodle-fist': f_noodle_fist,
  'orbital-dmv': f_orbital_dmv,
  'polite-heist': f_polite_heist,
  'shadow-tax': f_shadow_tax,
  'speed-of-soup': f_speed_of_soup,
  'suburban-kaiju-hoa': f_suburban_kaiju_hoa,
  'dino-real-estate': f_dino_real_estate,
  'grafted': f_grafted,
  'rise-and-grind': f_rise_and_grind,
  'field-notes-mara-reed': f_field_notes_mara_reed,
  'field-notes-mara-reed-cover-crops-compost': f_field_notes_mara_reed_cover_crops_compost,
  'field-notes-mara-reed-phosphorus': f_field_notes_mara_reed_phosphorus,
  'field-notes-mara-reed-potassium': f_field_notes_mara_reed_potassium,
  'field-notes-mara-reed-soil-ph-lime': f_field_notes_mara_reed_soil_ph_lime,
  'set-silent-reels': f_set_silent_reels,
  'group-chat': f_group_chat,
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
  'the-quiet-hour-with-greg': f_the_quiet_hour_with_greg,
  'bumper-after-dark': f_bumper_after_dark,
  'bumper-channel-surf': f_bumper_channel_surf,
  'bumper-coming-up-next': f_bumper_coming_up_next,
  'bumper-couch-dive': f_bumper_couch_dive,
  'bumper-farm-fresh': f_bumper_farm_fresh,
  'bumper-neon-city': f_bumper_neon_city,
  'bumper-popcorn-pop': f_bumper_popcorn_pop,
  'bumper-retro-vhs': f_bumper_retro_vhs,
  'bumper-space-broadcast': f_bumper_space_broadcast,
  'bumper-stay-tuned': f_bumper_stay_tuned,
  'bumper-bee-line': f_bumper_bee_line,
  'bumper-big-reveal': f_bumper_big_reveal,
  'bumper-ice-cream-truck': f_bumper_ice_cream_truck,
  'bumper-orchard-drop': f_bumper_orchard_drop,
  'bumper-pipe-burst': f_bumper_pipe_burst,
  'bumper-pixel-arcade': f_bumper_pixel_arcade,
  'bumper-pond-ripple': f_bumper_pond_ripple,
  'bumper-rizz-rain': f_bumper_rizz_rain,
  'bumper-sourdough-rise': f_bumper_sourdough_rise,
  'bumper-weather-report': f_bumper_weather_report,
  'csi-food-court': f_csi_food_court,
  'hive-minded': f_hive_minded,
  'still-waters': f_still_waters,
  'grandmas-tactical-kitchen': f_grandmas_tactical_kitchen,
  'extreme-commute-the-musical': f_extreme_commute_the_musical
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
