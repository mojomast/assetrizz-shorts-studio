// Browser entry for RizzTV commercials. Ads stay in lib/commercials so Node renders and the theater share one kit.
import {castEpisode, makeKit, chip} from '../../lib/commercials/kit.mjs';
import {prepareCast} from '../core/tv-rigs.mjs';
import a_agent_dave from '../../lib/commercials/ads/agent-dave.mjs';
import a_benchmaxx from '../../lib/commercials/ads/benchmaxx.mjs';
import a_beta_air from '../../lib/commercials/ads/beta-air.mjs';
import a_cash_4_compute from '../../lib/commercials/ads/cash-4-compute.mjs';
import a_cloud_ten from '../../lib/commercials/ads/cloud-ten.mjs';
import a_context_crunch from '../../lib/commercials/ads/context-crunch.mjs';
import a_crumb from '../../lib/commercials/ads/crumb.mjs';
import a_dash_off from '../../lib/commercials/ads/dash-off.mjs';
import a_fort_nox from '../../lib/commercials/ads/fort-nox.mjs';
import a_hallucinex from '../../lib/commercials/ads/hallucinex.mjs';
import a_my_first_startup from '../../lib/commercials/ads/my-first-startup.mjs';
import a_nobody from '../../lib/commercials/ads/nobody.mjs';
import a_pivotly from '../../lib/commercials/ads/pivotly.mjs';
import a_please_cover from '../../lib/commercials/ads/please-cover.mjs';
import a_prompt_and_sons from '../../lib/commercials/ads/prompt-and-sons.mjs';
import a_real_human from '../../lib/commercials/ads/real-human.mjs';
import a_select_all_squares from '../../lib/commercials/ads/select-all-squares.mjs';
import a_server_farm_estates from '../../lib/commercials/ads/server-farm-estates.mjs';
import a_singularity_calendar from '../../lib/commercials/ads/singularity-calendar.mjs';
import a_sponsor_a_junior from '../../lib/commercials/ads/sponsor-a-junior.mjs';
import a_stand_in from '../../lib/commercials/ads/stand-in.mjs';
import a_tokens from '../../lib/commercials/ads/tokens.mjs';
import a_vibe_a_code from '../../lib/commercials/ads/vibe-a-code.mjs';
import a_were_you_summarized from '../../lib/commercials/ads/were-you-summarized.mjs';
import a_wingbot from '../../lib/commercials/ads/wingbot.mjs';
import a_wrapper from '../../lib/commercials/ads/wrapper.mjs';
export const ADS = {
  'agent-dave': a_agent_dave,
  'benchmaxx': a_benchmaxx,
  'beta-air': a_beta_air,
  'cash-4-compute': a_cash_4_compute,
  'cloud-ten': a_cloud_ten,
  'context-crunch': a_context_crunch,
  'crumb': a_crumb,
  'dash-off': a_dash_off,
  'fort-nox': a_fort_nox,
  'hallucinex': a_hallucinex,
  'my-first-startup': a_my_first_startup,
  'nobody': a_nobody,
  'pivotly': a_pivotly,
  'please-cover': a_please_cover,
  'prompt-and-sons': a_prompt_and_sons,
  'real-human': a_real_human,
  'select-all-squares': a_select_all_squares,
  'server-farm-estates': a_server_farm_estates,
  'singularity-calendar': a_singularity_calendar,
  'sponsor-a-junior': a_sponsor_a_junior,
  'stand-in': a_stand_in,
  'tokens': a_tokens,
  'vibe-a-code': a_vibe_a_code,
  'were-you-summarized': a_were_you_summarized,
  'wingbot': a_wingbot,
  'wrapper': a_wrapper,
};

const prepared = new Map();
export async function loadAd(id) {
  const ad = ADS[id];
  if (!ad) throw new Error('unknown ad ' + id);
  if (!prepared.has(id)) {
    const episode = castEpisode(ad);
    prepared.set(id, prepareCast(episode).then(({errors}) => { if (errors && errors.length) console.warn('ad rig errors', id, errors); return { ad, episode }; }));
  }
  return prepared.get(id);
}
export function drawAd(ctx, entry, t) {
  const { ad, episode } = entry;
  const canvas = ctx.canvas, scale = canvas.width / 1280;
  const k = entry.k && entry.k.ctx === ctx ? entry.k : (entry.k = makeKit(ctx, ad, episode));
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1280, 720);
  ctx.save();
  k.at(Math.max(0, Math.min(ad.seconds - 1 / 120, t)));
  ad.draw(k);
  ctx.restore();
  chip(k);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}
