// One playback head per page. The episode clock, not the media element, is authoritative.
let player, source, activeLine, attempt;

export function syncAudio(episode, tSeconds, playing) {
  let offset = tSeconds;
  let line;
  if (Number.isFinite(offset) && offset >= 0) {
    for (const item of episode?.lines ?? []) {
      if (offset < item.duration) {
        line = item;
        break;
      }
      offset -= item.duration;
    }
  }
  const clip = line?.audio;
  if (typeof clip !== 'string' || !clip.startsWith('data:audio/wav;base64,')) {
    if (source) {
      player.pause();
      player.removeAttribute('src');
      player.load();
      source = activeLine = attempt = null;
    }
    return;
  }

  player ??= new Audio();
  const changed = activeLine !== line || source !== clip;
  if (source !== clip) {
    player.pause();
    player.src = source = clip;
    attempt = null;
  }
  activeLine = line;
  const pastEnd = Number.isFinite(player.duration) && offset >= player.duration;
  if (!playing || pastEnd) player.pause();
  if (pastEnd || player.error) return;
  if (changed || Math.abs(player.currentTime - offset) > (playing ? 0.12 : 0.001)) {
    player.currentTime = offset;
  }
  if (playing && player.paused && !attempt) {
    // A browser can reject autoplay until the next user gesture.
    const pending = player.play();
    attempt = pending;
    pending?.catch(() => {}).finally(() => { if (attempt === pending) attempt = null; });
  }
}
