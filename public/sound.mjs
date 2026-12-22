import { audioLine, estimateTiming, maxLineBytes, validateEpisodeAudio } from "/lib/audio.mjs";

function rzPref(key) {
  let explicit = "";
  try { explicit = new URLSearchParams(location.search).get(key) || ""; } catch {}
  if (explicit) return explicit;
  try { return window.RizzShell?.getContext?.()?.[key] || ""; } catch { return ""; }
}
function rzSet(patch) {
  try { window.RizzShell?.setContext?.(patch); } catch {}
}

async function wavData(blob) {
  if (blob.size > maxLineBytes) throw new Error("WAV exceeds 1 MB per line.");
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve(reader.result);
    reader.readAsDataURL(blob.slice(0, blob.size, "audio/wav"));
  });
}

async function json(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error((await response.json()).error || "Audio unavailable");
  return response.json();
}

async function mount(root) {
  root.innerHTML = `<h3>Voice preview</h3>
    <label>Episode <select name="episode" style="max-width:100%"></select></label>
    <label>Line <select name="line" style="max-width:100%"></select></label>
    <label>Source <select name="source" autocomplete="off">
      <option value="disabled">Off</option><option value="mock">Mock tones</option>
      <option value="import">Local recording</option></select></label>
    <input type="file" accept="audio/*" aria-label="Local audio file" hidden>
    <button type="button" disabled>Prepare clip</button>
    <button type="button" name="save" disabled>Save WAV to line</button>
    <button type="button" name="clear" disabled>Clear saved audio</button>
    <p>Saving publishes the clip with this episode. WAV only · 1 MB per line · 4 MB per episode.</p>
    <p role="status">Loading lines…</p>
    <audio controls hidden style="max-width:100%"></audio>
    <p data-cue></p>
    <hr>
    <div id="proceduralSound">
      <h3>Procedural sound cues</h3>
      <p role="status" data-proc-status>Loading sound library…</p>
      <label>Cue recipe preset <select name="cueRecipe" style="max-width:100%"></select></label>
      <p><button type="button" name="previewRecipe" disabled>Preview recipe WAV</button></p>
      <audio controls hidden style="max-width:100%" data-cue-audio></audio>
      <p>Non-speech procedural cues only · voice synthesis stays off · 48 kHz stereo previews rendered locally. <a href="/docs/sound-integration.md" target="_blank" rel="noopener">Sound integration docs</a></p>
    </div>`;
  const get = selector => root.querySelector(selector);
  const episode = get('[name="episode"]'), line = get('[name="line"]'), source = get('[name="source"]');
  const file = get("input"), prepare = get("button"), audio = get("audio");
  const status = get('[role="status"]'), cue = get("[data-cue]");
  const save = get('[name="save"]'), clear = get('[name="clear"]');
  const controls = [episode, line, file, source, prepare, save, clear];
  let { episodes, revision } = await json("/api/tv");
  const config = await json("/api/voice/status").catch(() => ({}));
  if (config.openrouter) source.add(new Option(`OpenRouter · paid · ${config.model}`, "openrouter"));
  for (const item of episodes) episode.add(new Option(item.title, item.id));
  const wantedEpisode = rzPref("episodeId");
  if (episodes.some(item => item.id === wantedEpisode)) episode.value = wantedEpisode;
  const lines = () => episodes[episode.selectedIndex]?.lines ?? [];
  const originalDurations = new Map();
  let timing, clipURL, prepared;

  function reset() {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
    if (clipURL) URL.revokeObjectURL(clipURL);
    clipURL = timing = prepared = null;
    save.disabled = true;
    const current = lines()[line.selectedIndex];
    clear.disabled = !current?.audio;
    audio.hidden = true;
    cue.textContent = "";
    file.hidden = source.value !== "import";
    prepare.disabled = !line.value || source.value === "disabled" || (!file.hidden && !file.files.length);
    prepare.textContent = source.value === "openrouter" ? "Review paid request" : "Prepare clip";
    status.textContent = !line.value ? "No lines available." : source.value === "disabled" ? "Audio off." :
      file.hidden ? "Preview one line." : "Choose a recording. It stays local until saved.";
    if (current?.audio && source.value === "disabled") {
      audio.src = current.audio;
      audio.hidden = false;
      timing = estimateTiming(current);
      status.textContent = `Saved audio · ${current.duration}s script`;
    }
  }
  function showEpisode() {
    const cast=episodes[episode.selectedIndex]?.cast??[];
    line.replaceChildren(...lines().map((item, i) => new Option(`${i + 1} · ${cast[item.speaker]??'No speaker'} · ${item.text}`, i)));
    reset();
  }
  episode.onchange = () => { showEpisode(); rzSet({episodeId: episode.value}); };
  line.onchange = source.onchange = file.onchange = reset;
  window.addEventListener("rz:urlchange", event => {
    const wanted = event.detail?.context?.episodeId || "";
    if (!wanted || wanted === episode.value) return;
    if (!episodes.some(item => item.id === wanted)) return;
    // Keep an unsaved prepared clip or selected local recording intact.
    if (prepared || file.files?.length) return;
    episode.value = wanted;
    showEpisode();
  });
  showEpisode();

  prepare.onclick = async () => {
    const mode = source.value;
    reset();
    if (prepare.disabled) return;
    try {
      const selected = audioLine(lines()[line.selectedIndex]);
      const paid = mode === "openrouter";
      if (paid && !confirm(`Send this line to OpenRouter (${config.model})? A cache miss may incur charges.\n\n${selected.text}`)) return;
      for (const control of controls) control.disabled = true;
      status.textContent = "Preparing clip…";
      let blob = file.files[0], label = "Local recording";
      if (mode === "import") {
        timing = estimateTiming(selected);
      } else {
        const clip = await json("/api/voice/render", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode, line: selected, confirmPaid: paid, model: config.model }),
        });
        timing = clip.timing;
        label = clip.cached ? "Cached clip" : "New clip";
        blob = new Blob([Uint8Array.from(atob(clip.audio), c => c.charCodeAt(0))], { type: clip.mime });
      }
      clipURL = URL.createObjectURL(blob);
      if (!paid) prepared = blob;
      audio.src = clipURL;
      audio.hidden = false;
      status.textContent = `${label} · ${timing.duration}s script · estimated mouth cues`;
    } catch (err) {
      status.textContent = err.message;
    } finally {
      for (const control of controls) control.disabled = false;
      save.disabled = !prepared || !Number.isFinite(audio.duration);
      clear.disabled = !lines()[line.selectedIndex]?.audio;
    }
  };
  audio.onloadedmetadata = () => {
    if (prepared && Number.isFinite(audio.duration) && audio.duration > 0) save.disabled = false;
  };
  audio.onerror = () => {
    save.disabled = true;
    if (clipURL) status.textContent = "Cannot play this format. Try WAV or MP3.";
  };

  async function update(remove) {
    const index = line.selectedIndex;
    const edit = structuredClone(episodes[episode.selectedIndex]);
    const target = edit.lines[index];
    const key = `${edit.id}:${index}`;
    const original = originalDurations.get(key) ?? target.duration;
    const disabled = controls.map(control => control.disabled);
    for (const control of controls) control.disabled = true;
    try {
      if (remove) {
        delete target.audio;
        target.duration = original;
      } else {
        target.audio = await wavData(prepared);
        validateEpisodeAudio(edit.lines);
        if (audio.duration >= 1 && audio.duration <= 30) target.duration = audio.duration;
      }
      const next = await json("/api/tv", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision, operations: [{ type: "episode.save", episode: edit }] }),
      });
      const saved = next.episodes.find(item => item.id === edit.id)?.lines[index];
      if (!saved || saved.audio !== target.audio) throw new Error("Audio change not retained. Reload before editing.");
      ({ revision, episodes } = next);
      if (remove) originalDurations.delete(key);
      else originalDurations.set(key, original);
    } catch (err) {
      status.textContent = err.message;
      return;
    } finally {
      controls.forEach((control, i) => { control.disabled = disabled[i]; });
    }
    source.value = "disabled";
    reset();
    status.textContent = `${remove ? "Cleared" : "Saved"} audio · ${target.duration}s script`;
  }
  save.onclick = () => update(false);
  clear.onclick = () => update(true);
  audio.ontimeupdate = () => {
    if (!timing || !Number.isFinite(audio.duration) || !audio.duration) return;
    const t = timing.duration * audio.currentTime / audio.duration;
    const word = timing.words.find(w => w.start <= t && w.end > t);
    const mouth = timing.visemes.findLast(v => v.at <= t)?.shape ?? "closed";
    cue.textContent = `${word?.word ?? ""} · ${mouth}`;
  };

  // Procedural non-speech sound library status + recipe preview (voice stays off).
  const proc = get("[data-proc-status]"), cueRecipe = get('[name="cueRecipe"]');
  const previewRecipe = get('[name="previewRecipe"]'), cueAudio = get("[data-cue-audio]");
  try {
    const [status, recipeList] = await Promise.all([json("/api/sound/status"), json("/api/sound/recipes")]);
    const list = recipeList.recipes ?? [];
    cueRecipe.replaceChildren(...list.map(r => new Option(`${r.title} (~${r.defaultDuration}s)`, r.id)));
    proc.textContent = `${status.catalog} procedural recipes · ${status.cueRecipes} cue packs · 48 kHz stereo · voice ${status.voice}`;
    previewRecipe.disabled = !list.length;
  } catch {
    proc.textContent = "Procedural sound library unavailable.";
  }
  previewRecipe.onclick = () => {
    const recipe = cueRecipe.value;
    if (!recipe) return;
    cueAudio.src = `/api/sound/preview/${encodeURIComponent(recipe)}.wav`;
    cueAudio.hidden = false;
    cueAudio.play().catch(() => {});
    proc.textContent = `Previewing ${recipe} · procedural, voice off`;
  };
}

const root = document.querySelector("#sound");
if (root && location.pathname === "/control.html") {
  mount(root).catch(() => { root.textContent = "Could not load episode audio controls."; });
}
