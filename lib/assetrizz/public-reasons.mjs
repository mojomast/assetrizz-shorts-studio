// Public availability reasons for HTTP APIs and diagnostics.
// Module-level reasons stay stable for existing catalog tests; the public
// names match the integration contract so a missing manifest is never a miss.

import { AVAILABILITY_REASONS } from './availability.mjs';

export const PUBLIC_AVAILABILITY_REASONS = Object.freeze({
  catalog_not_installed: 'catalog_not_installed',
  catalog_unavailable: 'catalog_unavailable',
  resource_missing_locally: 'resource_missing_locally',
  unsuitable: 'unsuitable',
  no_semantic_match: 'no_semantic_match',
  validation_failed: 'validation_failed',
});

const MODULE_TO_PUBLIC = Object.freeze({
  [AVAILABILITY_REASONS.catalog_not_installed]: PUBLIC_AVAILABILITY_REASONS.catalog_not_installed,
  [AVAILABILITY_REASONS.catalog_unavailable]: PUBLIC_AVAILABILITY_REASONS.catalog_unavailable,
  [AVAILABILITY_REASONS.catalog_installed_resource_missing]: PUBLIC_AVAILABILITY_REASONS.resource_missing_locally,
  [AVAILABILITY_REASONS.matching_resource_unavailable_locally]: PUBLIC_AVAILABILITY_REASONS.resource_missing_locally,
  [AVAILABILITY_REASONS.matching_artwork_unsuitable]: PUBLIC_AVAILABILITY_REASONS.unsuitable,
  [AVAILABILITY_REASONS.no_semantic_match]: PUBLIC_AVAILABILITY_REASONS.no_semantic_match,
  [AVAILABILITY_REASONS.resource_validation_failed]: PUBLIC_AVAILABILITY_REASONS.validation_failed,
  resource_missing_locally: PUBLIC_AVAILABILITY_REASONS.resource_missing_locally,
  unsuitable: PUBLIC_AVAILABILITY_REASONS.unsuitable,
  validation_failed: PUBLIC_AVAILABILITY_REASONS.validation_failed,
});

export function publicAvailabilityReason(reason) {
  if (reason == null || reason === '') return null;
  return MODULE_TO_PUBLIC[reason] || String(reason);
}

export function withPublicReason(payload = {}) {
  const moduleReason = payload.reason || payload.moduleReason || null;
  return {
    ...payload,
    moduleReason: moduleReason,
    reason: publicAvailabilityReason(moduleReason),
  };
}
