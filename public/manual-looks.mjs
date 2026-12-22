export async function customLooksDefault() {
  try {
    const response = await fetch('/api/settings');
    return response.ok && (await response.json()).allowCustomLooks === true;
  } catch {
    return false;
  }
}

export function hasMods(rig) {
  return ['parts', 'clothing', 'accessories'].some(key => Object.values(rig?.[key] ?? {}).some(Boolean));
}

// Retain presentation settings (scale, flip, standing) when returning to stock.
export function stockRig({ parts, clothing, accessories, ...rig }) {
  return rig;
}

export function selectBase(rig, base, custom) {
  const next = { ...rig, base };
  return custom || base === rig?.base ? next : stockRig(next);
}
