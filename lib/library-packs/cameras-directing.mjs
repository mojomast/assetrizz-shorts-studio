import { packItem } from './shared.mjs';

function camera(id, name, description, tags, data) {
  return packItem('camera', id, name, description, `camera framing ${tags}`, data);
}

// 12 framing presets. Each has a distinct (shot, zoom, focus) tuple:
// focus binds actor IDs (`actor-1`… or the character record IDs `marnie`,
// `milo`, `priya`, `theo`) and is filtered by applyItem when absent from the
// target scene, leaving the shot and zoom to act as a fallback.
export const directingCameras = [
  camera('duo-lock-two-shot', 'Duo lock two-shot',
    'Lock a firm medium-close two-shot on the two leads (actor-1 and actor-2) with no auto re-framing.',
    'two-shot duo pair locked focus', { shot: 'auto', zoom: 1.62, focus: ['actor-1', 'actor-2'] }),
  camera('lead-left-medium', 'Lead left medium',
    'A medium single on the left lead with room for a reaction from stage right.',
    'single medium left lead focus', { shot: 'auto', zoom: 2.05, focus: ['actor-1'] }),
  camera('lead-right-medium', 'Lead right medium',
    'A medium single on the right lead that mirrors the left-lead framing.',
    'single medium right lead focus', { shot: 'auto', zoom: 2.05, focus: ['actor-2'] }),
  camera('trio-triangle', 'Trio triangle',
    'Fit three performers in a triangular group shot that keeps outer faces visible.',
    'group trio three-hander focus', { shot: 'auto', zoom: 1.38, focus: ['actor-1', 'actor-2', 'actor-3'] }),
  camera('quartet-lineup', 'Quartet lineup',
    'A wide-ish four-hander lineup for panel shows, huddles and game-show rows.',
    'group quartet lineup panel focus', { shot: 'auto', zoom: 1.15, focus: ['actor-1', 'actor-2', 'actor-3', 'actor-4'] }),
  camera('proscenium-full', 'Full proscenium',
    'Pull back beyond the full stage width so the whole set floats inside a deliberate matte.',
    'wide proscenium matte full-stage', { shot: 'wide', zoom: 0.82, focus: [] }),
  camera('stage-right-tight', 'Stage-right tight single',
    'A tight stage-right single with no focus list, driven purely by side selection.',
    'single tight right reaction', { shot: 'right', zoom: 2.85, focus: [] }),
  camera('stage-left-tight', 'Stage-left tight single',
    'A tight stage-left single with no focus list, driven purely by side selection.',
    'single tight left reaction', { shot: 'left', zoom: 2.75, focus: [] }),
  camera('over-shoulder-left', 'Over-shoulder left',
    'A loose left-biased frame that leaves foreground shoulder room for conversation.',
    'over-shoulder loose left dialogue', { shot: 'left', zoom: 1.32, focus: [] }),
  camera('over-shoulder-right', 'Over-shoulder right',
    'A loose right-biased frame that leaves foreground shoulder room for conversation.',
    'over-shoulder loose right dialogue', { shot: 'right', zoom: 1.28, focus: [] }),
  camera('kitchen-banter-duo', 'Kitchen banter duo',
    'A close two-shot pre-bound to the Marnie and Milo character records for kitchen banter and flagship stages.',
    'two-shot kitchen marnie milo duo focus character', { shot: 'auto', zoom: 1.7, focus: ['marnie', 'milo'] }),
  camera('vows-intimate-duo', 'Vows intimate duo',
    'An intimate close two-shot pre-bound to the Priya and Theo character records for wedding and banquet beats.',
    'two-shot wedding priya theo intimate focus character', { shot: 'auto', zoom: 2.1, focus: ['priya', 'theo'] })
];
