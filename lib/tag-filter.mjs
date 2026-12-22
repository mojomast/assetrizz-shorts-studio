// Multi-tag streaming filter. Holds back partial XML-like tags across chunk
// boundaries, hides registered blocks from visible chat, and emits each
// completed block as soon as it closes so the stage can update live.

const DEFAULT_TAGS = ["stage_script", "stage_action", "scene_patch", "stage_query", "memory_update"];

function parseAttrs(raw) {
  const attrs = {};
  const re = /([A-Za-z_:][\w:.-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
  let m;
  while ((m = re.exec(raw))) attrs[m[1]] = m[2] ?? m[3] ?? m[4] ?? "";
  return attrs;
}

function longestPartialPrefix(pending, needles) {
  let keep = 0;
  for (const needle of needles) {
    const max = Math.min(needle.length - 1, pending.length);
    for (let n = max; n > keep; n--) {
      if (needle.startsWith(pending.slice(-n))) {
        keep = n;
        break;
      }
    }
  }
  return keep;
}

export function makeTagFilter(tags, emitVisible, onBlock) {
  const names = (tags && tags.length ? tags : DEFAULT_TAGS).map(String);
  const opens = names.map((t) => "<" + t);
  const closeOf = (name) => "</" + name + ">";
  let pending = "";
  let inBlock = null; // { tag, attrs, body }
  const blocks = [];

  function emitBlock(block, unterminated) {
    const rec = {
      tag: block.tag,
      attrs: block.attrs || {},
      body: String(block.body || "").trim(),
      unterminated: !!unterminated,
    };
    blocks.push(rec);
    if (typeof onBlock === "function") onBlock(rec);
  }

  function findOpen(buf) {
    let best = -1;
    let bestTag = null;
    for (const tag of names) {
      const idx = buf.indexOf("<" + tag);
      if (idx < 0) continue;
      const after = buf[idx + 1 + tag.length];
      if (after && !/[\s>]/.test(after)) continue;
      if (best < 0 || idx < best) {
        best = idx;
        bestTag = tag;
      }
    }
    return best < 0 ? null : { index: best, tag: bestTag };
  }

  const api = {
    blocks,
    push(text) {
      pending += String(text || "");
      drain(false);
    },
    finish() {
      drain(true);
      if (inBlock) {
        inBlock.body += pending;
        pending = "";
        emitBlock(inBlock, true);
        inBlock = null;
      } else if (pending) {
        emitVisible(pending);
        pending = "";
      }
      return blocks.slice();
    },
  };

  function drain(flushing) {
    while (pending) {
      if (inBlock) {
        const close = closeOf(inBlock.tag);
        const end = pending.indexOf(close);
        if (end >= 0) {
          inBlock.body += pending.slice(0, end);
          pending = pending.slice(end + close.length);
          emitBlock(inBlock, false);
          inBlock = null;
          continue;
        }
        if (flushing) return;
        const keep = longestPartialPrefix(pending, [close]);
        inBlock.body += pending.slice(0, pending.length - keep);
        pending = pending.slice(pending.length - keep);
        return;
      }

      const hit = findOpen(pending);
      if (hit) {
        const gt = pending.indexOf(">", hit.index);
        if (gt < 0) {
          emitVisible(pending.slice(0, hit.index));
          pending = pending.slice(hit.index);
          return;
        }
        emitVisible(pending.slice(0, hit.index));
        const raw = pending.slice(hit.index + 1 + hit.tag.length, gt);
        inBlock = { tag: hit.tag, attrs: parseAttrs(raw), body: "" };
        pending = pending.slice(gt + 1);
        continue;
      }

      if (flushing) {
        emitVisible(pending);
        pending = "";
        return;
      }
      const keep = longestPartialPrefix(pending, opens);
      emitVisible(pending.slice(0, pending.length - keep));
      pending = pending.slice(pending.length - keep);
      return;
    }
  }

  return api;
}

export { DEFAULT_TAGS };
