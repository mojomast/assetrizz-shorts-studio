// Contextual coach overlay for guided Director steps. Activated only when the
// URL has ?coach=<guideId>:<step> (or ?coach=<guideId>). It highlights a real
// control without editing it, shows the step text and progress, and links back
// to the Director. Progress is browser-local via guide-progress.mjs.
import { parseCoach, stepHref, getGuide } from '/lib/director-guides.mjs';
import { markStep, guideProgress, setGuideProgress } from './guide-progress.mjs';

const params = new URLSearchParams(location.search);
const coach = parseCoach(params.get('coach'));
if (coach) mountCoach(coach);

function mountCoach({ guide, index, step }) {
  const style = document.createElement('style');
  style.textContent = `
    .coach-focus{outline:3px solid #ffca54 !important;outline-offset:3px !important;box-shadow:0 0 0 6px rgba(255,202,84,.28),0 0 0 9999px rgba(5,8,14,.45) !important;position:relative !important;z-index:20 !important;border-radius:6px}
    .coach-callout{position:fixed;right:16px;bottom:16px;z-index:2147483000;width:min(390px,calc(100vw - 24px));max-height:min(70vh,520px);overflow:auto;background:#141a22;color:#eef4f7;border:1px solid #ffca54;border-radius:14px;box-shadow:0 18px 48px rgba(0,0,0,.55);padding:16px 16px 12px;font:14px/1.5 system-ui,sans-serif;text-align:left}
    .coach-callout *{box-sizing:border-box}
    .coach-callout .coach-top{display:flex;align-items:center;gap:8px;margin-bottom:6px;color:#ffca54;font:700 11px/1.3 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase}
    .coach-callout .coach-top span{flex:1;min-width:0}
    .coach-callout h2{font-size:17px;line-height:1.3;margin:0 0 6px;color:#fff}
    .coach-callout p{margin:0 0 8px;color:#c9d4e0}
    .coach-callout .coach-tip{margin:0 0 8px;padding:8px 10px;border-left:3px solid #58d9c2;background:#1b2530;border-radius:4px;color:#d7e3ee}
    .coach-callout .coach-meta{margin:0 0 10px;color:#9fb0c3;font:12px/1.4 ui-monospace,monospace;overflow-wrap:anywhere}
    .coach-callout .coach-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
    .coach-callout button,.coach-callout a.coach-link{font:600 13px/1.2 system-ui,sans-serif;padding:9px 12px;min-height:36px;border-radius:8px;border:1px solid #3b4756;background:#222c38;color:#eef4f7;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center}
    .coach-callout button:hover,.coach-callout a.coach-link:hover{border-color:#ffca54}
    .coach-callout button.coach-primary{background:#aaf4dd;color:#0e2420;border-color:transparent;font-weight:700}
    .coach-callout button:disabled{opacity:.45;cursor:default}
    .coach-callout a.coach-back{color:#9fe8ff;font-size:12px;font-weight:600;text-decoration:none;margin-left:auto;display:inline-flex;align-items:center;min-height:36px}
    .coach-callout button:focus-visible,.coach-callout a:focus-visible{outline:2px solid #ffca54;outline-offset:2px}
    .coach-callout .coach-close{min-height:32px;padding:4px 9px;background:transparent;border-color:transparent;color:#b7c6d6;font-size:18px;line-height:1}
    @media (max-width:520px){.coach-callout{right:8px;bottom:8px;left:8px;width:auto;padding:12px}}
  `;
  document.head.append(style);

  const callout = document.createElement('aside');
  callout.className = 'coach-callout';
  callout.setAttribute('role', 'dialog');
  callout.setAttribute('aria-modal', 'false');
  callout.setAttribute('aria-label', 'Guided step');
  callout.tabIndex = -1;
  document.body.append(callout);

  let focused = null;
  const clearHighlight = () => { if (focused) { focused.classList.remove('coach-focus'); focused.removeAttribute('data-coach-target'); focused = null; } };
  window.addEventListener('pagehide', clearHighlight);

  function visible(el) {
    if (!el || !el.isConnected) return false;
    const dialog = el.closest('dialog');
    if (dialog && !dialog.open) return false;
    const details = el.closest('details');
    if (details && !details.open && el !== details.querySelector('summary')) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  }
  function findTarget(selector) {
    try {
      for (const el of document.querySelectorAll(selector)) if (visible(el)) return el;
    } catch { /* invalid selector: treat as not found */ }
    return null;
  }
  function episodeQuery() { return params.get('episodeId') || ''; }
  function pageLabel(page) { return { produce: 'Producer', control: 'Control room', stage: 'Stage', timeline: 'Timeline', coverage: 'Coverage', library: 'Library', director: 'Director' }[page] || page; }

  let target = null, usingOpener = false, timer = null, tries = 0;
  function locate() {
    clearHighlight();
    if (timer) { clearTimeout(timer); timer = null; }
    const direct = findTarget(step.selector);
    if (direct) { target = direct; usingOpener = false; }
    else if (step.opener && findTarget(step.opener)) { target = findTarget(step.opener); usingOpener = true; }
    else { target = null; usingOpener = false; }
    if (target) {
      focused = target;
      target.classList.add('coach-focus');
      target.setAttribute('data-coach-target', 'true');
      const rect = target.getBoundingClientRect();
      if (rect.top < 60 || rect.bottom > innerHeight - 80) target.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' });
      render(true);
    } else if (tries < 40) {
      tries++;
      timer = setTimeout(locate, 100);
      if (!callout.dataset.ready) render(false);
    } else {
      render(false);
    }
  }

  function render(found) {
    callout.dataset.ready = '1';
    const progress = guideProgress(guide.id, guide);
    const isLast = index >= guide.steps.length - 1;
    const ep = episodeQuery();
    callout.replaceChildren();
    const top = document.createElement('div'); top.className = 'coach-top';
    const badge = document.createElement('span'); badge.textContent = `Guided step · ${guide.title} · ${index + 1} of ${guide.steps.length}`;
    const close = document.createElement('button'); close.type = 'button'; close.className = 'coach-close'; close.setAttribute('aria-label', 'Dismiss coach overlay'); close.textContent = '×';
    close.onclick = () => { clearHighlight(); if (timer) clearTimeout(timer); callout.remove(); };
    top.append(badge, close);
    const h = document.createElement('h2'); h.textContent = step.title;
    const p = document.createElement('p'); p.textContent = step.text;
    callout.append(top, h, p);
    if (step.tip) { const tip = document.createElement('p'); tip.className = 'coach-tip'; tip.textContent = (usingOpener ? 'Open the control first, then continue: ' : 'Tip: ') + step.tip; callout.append(tip); }
    if (!found && usingOpener) {
      const note = document.createElement('p'); note.className = 'coach-tip';
      note.textContent = `“${step.selector}” is inside a closed dialog or section, so its opener is highlighted instead. Nothing was changed.`;
      callout.append(note);
    } else if (!found) {
      const note = document.createElement('p'); note.className = 'coach-tip';
      note.textContent = `This control (“${step.selector}”) is not visible on this screen right now — it may be hidden for the selected episode or need a different tab. You can still read the step, then continue.`;
      callout.append(note);
    }
    const meta = document.createElement('p'); meta.className = 'coach-meta';
    meta.textContent = `Highlighted: ${found ? (usingOpener ? step.opener : step.selector) : 'none'} · page: ${pageLabel(step.page)} · progress: ${progress.done.length}/${guide.steps.length} done${progress.dismissed ? ' · dismissed on Director' : ''}`;
    callout.append(meta);
    const actions = document.createElement('div'); actions.className = 'coach-actions';
    function go(next) {
      markStep(guide.id, index);
      setGuideProgress(guide.id, { step: next, dismissed: false });
      const href = stepHref(guide.id, next, ep);
      if (!href) return;
      // Each step has its own coach URL, so navigation is a clean reload that
      // re-runs page modules and re-locates the highlighted real control.
      location.href = href;
    }
    if (index > 0) {
      const prev = document.createElement('button'); prev.type = 'button'; prev.textContent = 'Previous'; prev.onclick = () => go(index - 1);
      actions.append(prev);
    }
    const next = document.createElement('button'); next.type = 'button'; next.className = 'coach-primary'; next.textContent = isLast ? 'Finish guide' : 'Next step';
    next.onclick = () => {
      if (isLast) {
        markStep(guide.id, index);
        const done = document.createElement('p'); done.className = 'coach-tip';
        done.textContent = `Guide complete — ${guide.steps.length} of ${guide.steps.length} steps reviewed. No edits were made by the guide.`;
        callout.querySelector('.coach-actions')?.before(done);
        next.disabled = true;
        if (progress) { /* progress already saved */ }
      } else go(index + 1);
    };
    actions.append(next);
    const back = document.createElement('a'); back.className = 'coach-back'; back.href = `/director.html?guide=${encodeURIComponent(guide.id)}&mode=teach${ep ? `&episodeId=${encodeURIComponent(ep)}` : ''}`; back.textContent = 'Open full guide';
    actions.append(back);
    callout.append(actions);
    callout.focus({ preventScroll: true });
  }

  // If the hash changes (Control room tabs), re-locate the highlighted control.
  window.addEventListener('hashchange', () => { tries = 0; locate(); });
  // Observe dynamic renders (Producer lines, Control tab modules).
  const observer = new MutationObserver(() => {
    if (!focused || !focused.isConnected) { tries = 0; locate(); }
  });
  observer.observe(document.body, { childList: true, subtree: true });
  locate();
}
