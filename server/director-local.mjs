// Optional tie-breaker for Suggest. The model can select an existing ID only.
export function localReviewer(model, fetcher = fetch) {
  let busy = false;
  return async function review({ suggestions, preview }) {
    if (!model) return { status: 'disabled' };
    if (!/^[\w.-]+(?::[\w.-]+)?$/.test(model) || /cloud/i.test(model)) return { status: 'not-local' };
    if (busy) return { status: 'busy' };
    const choices = suggestions.filter(s => s.intentText && s.available !== false && !s.lockedTracks?.length);
    if (!choices.length) return { status: 'no-candidates' };
    const ids = choices.map(s => s.id);
    const { lines, duration, stage, scenes, averageLineSeconds, cameraChangedLines } = preview.stats;
    const facts = { lines, duration, stage, scenes, averageLineSeconds, cameraChangedLines,
      choices: choices.map(({ id, priority }) => ({ id, priority })) };
    const signal = AbortSignal.timeout(30000);
    async function post(route, data) {
      const response = await fetcher(`http://127.0.0.1:11434/api/${route}`, {
        method: 'POST', signal, redirect: 'error', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, ...data }),
      });
      if (!response.ok) throw new Error('Ollama unavailable');
      return response.json();
    }
    busy = true;
    try {
      const info = await post('show', {});
      if (info.remote_model || info.remote_host || info.details?.format !== 'gguf') return { status: 'not-local' };
      const reply = await post('generate', {
        stream: false, think: false, options: { temperature: 0, num_predict: 64 },
        prompt: 'Pick the highest-impact first edit for this TV episode. Consider pacing, stage readiness, camera coverage and priority. Return JSON with one choice id.\n' + JSON.stringify(facts),
        format: { type: 'object', properties: { id: { type: 'string', enum: ids } }, required: ['id'], additionalProperties: false },
      });
      if (!reply.done || reply.done_reason === 'length' || typeof reply.response !== 'string') return { status: 'invalid' };
      let pick;
      try { pick = JSON.parse(reply.response); } catch { return { status: 'invalid' }; }
      if (!ids.includes(pick?.id) || Object.keys(pick).length !== 1) return { status: 'invalid' };
      return { status: 'selected', provider: 'ollama', suggestionId: pick.id };
    } catch {
      return { status: signal.aborted ? 'timeout' : 'unavailable' };
    } finally {
      busy = false;
    }
  };
}
