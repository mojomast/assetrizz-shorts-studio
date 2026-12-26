import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, lstatSync, readFileSync, realpathSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {episode} from '../lib/network.mjs';
import {validateProject} from '../lib/schema.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKILL_DIR = join(ROOT, 'skills/create-rizztv-content');
const SKILL_PATH = join(SKILL_DIR, 'SKILL.md');
const DISCOVERY = [
  '.cursor/skills/create-rizztv-content/SKILL.md',
  '.claude/skills/create-rizztv-content/SKILL.md',
  '.agents/skills/create-rizztv-content/SKILL.md',
];
const REQUIRED_SECTIONS = [
  '## When to use this skill',
  '## Choose a format',
  '## Where files belong',
  '## Write the story',
  '## Disclosure labels',
  '## Cast, sets, props, and graphics',
  '## Audio, captions, and quality bars',
  '## Preview and visual check',
  '## Git hygiene',
  '## Tests and pull request',
  '## Upcoming series and commercial kits',
];
const REQUIRED_FILES = [
  'skills/create-rizztv-content/SKILL.md',
  'skills/create-rizztv-content/references/repo-map.md',
  'skills/create-rizztv-content/references/contracts.md',
  'skills/create-rizztv-content/templates/story-bible.md',
  'skills/create-rizztv-content/templates/recipe.json',
  'skills/create-rizztv-content/templates/short-project.json',
  'skills/create-rizztv-content/templates/pr-checklist.md',
  'CONTRIBUTING.md',
  'README.md',
];
const UPCOMING_HEADING = '## Upcoming series and commercial kits';
const REPO_PATH = /(?:^|[\s`'"(])((?:lib|scripts|docs|content|public|tests|skills|server)\/[A-Za-z0-9_./-]+)/g;

function parseFrontmatter(text) {
  assert.equal(text.startsWith('---\n'), true, 'SKILL.md must start with YAML frontmatter');
  const end = text.indexOf('\n---\n', 4);
  assert.ok(end > 0, 'SKILL.md frontmatter must close with ---');
  const yaml = text.slice(4, end);
  const body = text.slice(end + 5);
  const fields = {};
  let current = null;
  for (const line of yaml.split('\n')) {
    if (!line.trim()) continue;
    const nested = line.match(/^  ([A-Za-z0-9_-]+):\s*(.*)$/);
    if (nested && current === 'metadata') {
      fields.metadata ??= {};
      fields.metadata[nested[1]] = nested[2].replace(/^["']|["']$/g, '');
      continue;
    }
    const top = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    assert.ok(top, `unparsed frontmatter line: ${line}`);
    current = top[1];
    fields[current] = top[2] === '' ? {} : top[2];
  }
  return {fields, body};
}

function skillMarkdownFiles() {
  return [
    SKILL_PATH,
    join(SKILL_DIR, 'references/repo-map.md'),
    join(SKILL_DIR, 'references/contracts.md'),
    join(SKILL_DIR, 'templates/pr-checklist.md'),
  ];
}

function upcomingSlice(text) {
  const at = text.indexOf(UPCOMING_HEADING);
  return at === -1 ? '' : text.slice(at);
}

function requiredSlice(text) {
  const at = text.indexOf(UPCOMING_HEADING);
  return at === -1 ? text : text.slice(0, at);
}

function extractRepoPaths(text) {
  const found = new Set();
  for (const match of text.matchAll(REPO_PATH)) {
    const path = match[1].replace(/[.,;:]+$/, '');
    if (path.includes('<') || path.includes('*') || path.endsWith('-')) continue;
    found.add(path);
  }
  return [...found];
}

test('content skill frontmatter has a valid name and description', () => {
  const {fields} = parseFrontmatter(readFileSync(SKILL_PATH, 'utf8'));
  assert.equal(fields.name, 'create-rizztv-content');
  assert.match(fields.name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
  assert.ok(fields.name.length <= 64);
  assert.equal(typeof fields.description, 'string');
  assert.ok(fields.description.length >= 40 && fields.description.length <= 1024);
  assert.match(fields.description, /RizzTV|show|short|commercial/i);
});

test('content skill documents the required contributor workflow sections', () => {
  const text = readFileSync(SKILL_PATH, 'utf8');
  for (const heading of REQUIRED_SECTIONS) {
    assert.ok(text.includes(heading), `missing section ${heading}`);
  }
  for (const needle of [
    'standalone short',
    'episodic series',
    'commercial',
    'FICTION · SYNTHETIC',
    'SATIRE · SYNTHETIC',
    '−16.0 LUFS',
    '0 clipped samples',
    '0 overlapping speech lines',
    '0.0 s subtitle drift',
    'npm test',
  ]) {
    assert.ok(text.includes(needle), `skill is missing required guidance: ${needle}`);
  }
});

test('canonical skill files and discovery copies resolve to the same SKILL.md', () => {
  for (const rel of REQUIRED_FILES) {
    assert.equal(existsSync(join(ROOT, rel)), true, `missing ${rel}`);
  }
  const canonical = realpathSync(SKILL_PATH);
  for (const rel of DISCOVERY) {
    const path = join(ROOT, rel);
    assert.equal(existsSync(path), true, `missing discovery skill ${rel}`);
    assert.equal(realpathSync(path), canonical, `${rel} must resolve to the canonical skill`);
  }
  const skillStat = lstatSync(join(ROOT, '.cursor/skills/create-rizztv-content'));
  assert.equal(skillStat.isSymbolicLink() || skillStat.isDirectory(), true);
});

test('paths referenced by the skill exist on this checkout, except optional upcoming kits', () => {
  const missing = [];
  for (const file of skillMarkdownFiles()) {
    const text = readFileSync(file, 'utf8');
    const required = file === SKILL_PATH ? requiredSlice(text) : text;
    for (const rel of extractRepoPaths(required)) {
      if (!existsSync(join(ROOT, rel))) missing.push(`${file.slice(ROOT.length + 1)} -> ${rel}`);
    }
    if (file === SKILL_PATH) {
      const upcoming = upcomingSlice(text);
      assert.match(upcoming, /only when the files are present/i);
      assert.match(upcoming, /lib\/shows\/GUIDE\.md/);
      assert.match(upcoming, /scripts\/produce-show\.mjs/);
      assert.match(upcoming, /lib\/commercials\/GUIDE\.md/);
      assert.match(upcoming, /scripts\/produce-ad\.mjs/);
    }
  }
  assert.deepEqual(missing, []);
});

test('README and CONTRIBUTING point contributors at the skill', () => {
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
  const contributing = readFileSync(join(ROOT, 'CONTRIBUTING.md'), 'utf8');
  assert.match(readme, /skills\/create-rizztv-content\/SKILL\.md/);
  assert.match(readme, /CONTRIBUTING\.md/);
  assert.match(contributing, /skills\/create-rizztv-content\/SKILL\.md/);
  assert.match(contributing, /npm test/);
});

test('skill templates validate against the live short and episode contracts', () => {
  const recipe = JSON.parse(readFileSync(join(SKILL_DIR, 'templates/recipe.json'), 'utf8'));
  const normalized = episode({
    id: recipe.id,
    title: recipe.title,
    kind: recipe.kind,
    cast: recipe.cast,
    lines: recipe.lines,
    editorial: {mode: 'fiction'},
  });
  assert.equal(normalized.lines.length, recipe.lines.length);
  for (const line of recipe.lines) {
    assert.ok(line.text.length >= 1 && line.text.length <= 90);
    assert.ok(line.duration >= 3 && line.duration <= 8);
  }

  const project = JSON.parse(readFileSync(join(SKILL_DIR, 'templates/short-project.json'), 'utf8'));
  const result = validateProject(project);
  assert.equal(result.ok, true, result.errors?.join('; '));
});

test('gitignore keeps rendered media and local secrets out of content pull requests', () => {
  const ignore = readFileSync(join(ROOT, '.gitignore'), 'utf8');
  for (const rule of ['data/', 'cache/', '.env', '*.mp4', '*.wav', '*.mkv']) {
    assert.ok(ignore.split('\n').includes(rule), `.gitignore must include ${rule}`);
  }
});
