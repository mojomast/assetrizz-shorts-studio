// Durable, atomic per-project storage for the conversational Director.
// Layout (see docs/conversational-release.md):
//   <DATA_DIR>/creative/projects/<id>.json     project state (mode 0600, atomic rename)
//   <DATA_DIR>/creative/projects/<id>/         project artifacts (storyboard, exports, ...)
// A single server process owns a data dir, so all writes are synchronous and
// never interleave. Restart reconciliation marks in-flight jobs interrupted.
import fs from 'node:fs';
import path from 'node:path';
import {
  normalizeProject, appendActivity, makeId, nowMs, projectSummary,
} from '../lib/conversation-contract.mjs';

const PROJECT_ID = /^[A-Za-z0-9_-]{1,96}$/;

function sleepSync(ms) {
  try { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); } catch { /* best effort */ }
}

export function atomicWriteJson(file, value) {
  const tmp = `${file}.${process.pid}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}.tmp`;
  const body = JSON.stringify(value);
  fs.writeFileSync(tmp, body, { mode: 0o600, flush: true });
  try { fs.chmodSync(tmp, 0o600); } catch { /* windows */ }
  for (let attempt = 0; ; attempt++) {
    try { fs.renameSync(tmp, file); return; } catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt >= 6) {
        try { fs.rmSync(tmp, { force: true }); } catch { /* ignore */ }
        throw error;
      }
      sleepSync(10 * 2 ** attempt);
    }
  }
}

export function createConversationStore(dataDir) {
  if (!dataDir || typeof dataDir !== 'string') throw new Error('conversation store requires a data dir');
  const root = path.join(dataDir, 'creative');
  const projectsDir = path.join(root, 'projects');
  fs.mkdirSync(projectsDir, { recursive: true });
  const projects = new Map();

  const fileOf = id => path.join(projectsDir, `${id}.json`);
  const validId = id => typeof id === 'string' && PROJECT_ID.test(id);

  function artifactDir(id, create = true) {
    if (!validId(id)) throw new Error('Invalid project id');
    const dir = path.join(projectsDir, id);
    if (create) fs.mkdirSync(dir, { recursive: true });
    return dir;
  }

  function artifactPath(id, name) {
    const safe = path.basename(String(name || ''));
    if (!safe) throw new Error('Invalid artifact name');
    return path.join(artifactDir(id), safe);
  }

  function saveArtifact(id, name, data) {
    const file = artifactPath(id, name);
    const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmp, data, { mode: 0o600 });
    for (let attempt = 0; ; attempt++) {
      try { fs.renameSync(tmp, file); return file; } catch (error) {
        if (!['EPERM', 'EBUSY', 'EACCES'].includes(error.code) || attempt >= 6) { try { fs.rmSync(tmp, { force: true }); } catch {} throw error; }
        sleepSync(10 * 2 ** attempt);
      }
    }
  }

  function persist(project) {
    project.updatedAt = nowMs();
    atomicWriteJson(fileOf(project.id), project);
    projects.set(project.id, project);
    return project;
  }

  function reconcile(raw) {
    const project = normalizeProject(raw);
    const activeStatuses = ['running', 'queued', 'awaiting_checkpoint'];
    const interrupted = project.status === 'running'
      || (project.job && activeStatuses.includes(project.job.status) && ['running', 'awaiting_checkpoint'].includes(project.status));
    if (interrupted) {
      project.status = 'interrupted';
      if (project.job) {
        project.job.status = 'interrupted';
        project.job.error = 'Interrupted by server restart';
        project.job.updatedAt = nowMs();
      }
      for (const stage of project.stages) {
        if (stage.status === 'running') {
          stage.status = 'pending';
          stage.note = 'Interrupted by restart; will retry on resume';
          stage.error = null;
        }
      }
      appendActivity(project, {
        type: 'project', status: 'interrupted',
        message: 'Production was interrupted by a restart. Resume to continue from the last completed stage.',
      });
      project.updatedAt = nowMs();
      atomicWriteJson(fileOf(project.id), project);
    }
    return project;
  }

  // Load and reconcile on startup.
  for (const name of fs.readdirSync(projectsDir)) {
    if (!name.endsWith('.json')) continue;
    const id = name.slice(0, -5);
    if (!validId(id)) continue;
    try {
      const raw = JSON.parse(fs.readFileSync(path.join(projectsDir, name), 'utf8'));
      if (raw?.id !== id) raw.id = id;
      projects.set(id, reconcile(raw));
    } catch (error) {
      console.warn(`[creative] skipping unreadable project ${name}: ${error.message}`);
    }
  }

  return {
    root, projectsDir, artifactDir, artifactPath, saveArtifact,
    get(id) { return validId(id) ? projects.get(id) ?? null : null; },
    has(id) { return validId(id) && projects.has(id); },
    list() { return [...projects.values()]; },
    count() { return projects.size; },
    summaries() { return [...projects.values()].map(projectSummary).sort((a, b) => b.updatedAt - a.updatedAt); },
    create(project) {
      const normalized = normalizeProject(project);
      if (projects.has(normalized.id)) throw Object.assign(new Error('Project already exists'), { status: 409 });
      return persist(normalized);
    },
    save(project) {
      if (!project || !validId(project.id)) throw new Error('Invalid project');
      return persist(project);
    },
    delete(id) {
      if (!validId(id) || !projects.has(id)) return false;
      projects.delete(id);
      try { fs.rmSync(fileOf(id), { force: true }); } catch { /* ignore */ }
      try { fs.rmSync(artifactDir(id, false), { recursive: true, force: true }); } catch { /* ignore */ }
      return true;
    },
    newId() { return makeId('cp'); },
  };
}
