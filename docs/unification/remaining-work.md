# Remaining work / known gaps

Updated continuously. Distinguish verified gaps from work in progress.

## In progress

- Shared shell/context/design system and reference workspace implementation.
- Migration of legacy pages to shell/context deep links.
- Unified network workspace and publish workflow integration.
- Viewer polish and responsive/keyboard verification.

## Known limitations to re-evaluate before release

- Real paid-provider creative inference is not run; deterministic mock writer and
  local fake endpoint remain the automated evidence.
- Legacy pages keep their page-specific visual styling under the shared shell;
  advanced controls are preserved rather than rebuilt inside a single SPA.
- Publish workflow uses existing station/episode/schedule APIs; series metadata
  is supported only through existing fields/station grouping, not a new server
  data model.
- Viewer remains a separate allowlisted surface by design.
