# RizzTV Studio unification release

Durable working memory for the professional UI / product unification release.
Integration branch: `studio/unification-release` from `main` `fcdfeb5`.
Coordinator owns contracts, integration, task queue and release acceptance.

## Documents

- `architecture.md` - chosen client/server integration architecture and boundaries.
- `design-system.md` - tokens, components, icon/a11y/reduced-motion rules.
- `capabilities.md` - capability preservation matrix and source-of-truth notes.
- `routes.md` - navigation registry, legacy routes and deep-link contract.
- `tasks.json` - machine-readable task queue.
- `decisions.md` - concise architecture/product decisions.
- `verification.md` - baseline and commit-tied verification evidence.
- `remaining-work.md` - honest gaps and next steps.
- `resume.md` - current commit, active assignments and restart instructions.
- `audit-*.md` - Wave 0 independent audits (read-only findings).

## Rules

- Preserve existing features and data; migrate incrementally; do not delete legacy pages.
- One application shell, one token set, one navigation registry, one context resolver.
- All state-changing controls call real existing APIs; no placeholder capabilities.
- Voice synthesis stays disabled; no paid services required for development.
- Viewer-only port must never serve operator/authoring shell or privileged endpoints.
