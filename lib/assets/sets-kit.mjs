// Record makers shared by the set modules.
const SLUG = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const record = (slug, description, tags, source) => ({
  id: `set.${slug}`,
  kind: 'set',
  name: slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' '),
  description,
  tags: tags.split(' '),
  source,
});

// A vector-art set. Documents are cached per option set, so the kit normalises each only once.
export function art(name, description, tags, source, make) {
  const cache = new Map();
  return {
    ...record(SLUG(name), description, tags, source),
    make(opts = {}) {
      const key = JSON.stringify(opts);
      if (!cache.has(key)) cache.set(key, make(opts));
      return cache.get(key);
    },
  };
}

// A procedural set. Like the art sets it hangs from its bottom centre, so place(k, id) fills the frame.
export function paint(name, description, tags, source, fn) {
  return {
    ...record(SLUG(name), description, tags, source),
    draw(k, opts = {}) {
      k.layer({ x: -640, y: -720 }, () => fn(k, opts));
    },
  };
}
