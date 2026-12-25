// Pure helpers for the Create page's live progress readout.
const DONE = new Set(['succeeded', 'skipped', 'completed', 'done']);

// Stage counts only describe a first production: a revision keeps the earlier
// run's finished stages, so it reports time without a misleading full bar.
export function productionSummary(stages, job, now) {
  const list = !job?.kind || job.kind === 'produce' ? (Array.isArray(stages) ? stages : []) : [];
  const running = list.find(s => s?.status === 'running');
  const started = Number(job?.startedAt) || 0;
  return {
    total: list.length,
    done: list.filter(s => DONE.has(s?.status)).length,
    current: running?.title || running?.id || (job?.kind === 'revise' ? 'Applying your revision' : ''),
    elapsed: started ? Math.max(0, (now - started) / 1000) : 0,
  };
}

export function placeholderCopy(project, { error = '', latest = '' } = {}) {
  if (!project) return ['Your preview stage', 'Send a prompt and the episode is drawn here live, frame by frame.'];
  switch (project.status) {
    case 'failed': return ['Production stopped', `${(error || 'Something went wrong').replace(/[.\s]+$/, '')}. Retry, or change the writer, in the progress panel.`];
    case 'cancelled':
    case 'interrupted': return ['Production paused', 'Completed work is kept. Resume it from the progress panel.'];
    case 'awaiting_checkpoint':
    case 'awaiting_input': return ['Waiting for you', 'Answer the Director in the chat to continue.'];
    case 'running':
    case 'queued': return ['Building your episode', latest || 'The live preview is drawn here as soon as the first scene is staged.'];
    default: return ['Your preview stage', 'Send a message to start production.'];
  }
}
