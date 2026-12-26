// Music themes and composite sound cues for films and ads (mixAd's `s`).
//   s.music(asset('music.noir-theme').tune,{from:0,to:12,gain:.45})
//   asset('sound.door-arrival').cue(s,3.2,{gain:.8,pan:-.3})
import tunes from './music-tunes.mjs';
import cues from './music-cues.mjs';
export default [...tunes,...cues];
