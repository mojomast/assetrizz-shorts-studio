// Original local inline icon set for RizzTV Studio. No external icon font/CDN.
// 24x24 viewBox, 2px round stroke, currentColor.

const PATH = {
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9h13v-9"/><path d="M10 19v-5h4v5"/>',
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 15.5l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  library: '<path d="M4 5h4v14H4zM10 5h4v14h-4zM16 6l3.5-1 2 13.5-3.5 1z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  broadcast: '<circle cx="12" cy="12" r="2.5"/><path d="M7.5 7.5a6.4 6.4 0 0 0 0 9M16.5 7.5a6.4 6.4 0 0 1 0 9M4.5 4.5a10.6 10.6 0 0 0 0 15M19.5 4.5a10.6 10.6 0 0 1 0 15"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7"/>',
  play: '<path d="M8 5l11 7-11 7z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  stage: '<path d="M3 9l9-5 9 5-9 5z"/><path d="M3 14l9 5 9-5M3 18l9 5 9-5"/>',
  edit: '<path d="M4 20h4l11-11-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  motion: '<path d="M2 14l5-7 4 10 4-9 3 6h4"/>',
  people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.4"/><path d="M3 20c.5-4 2.5-6 6-6s5.5 2 6 6M14 20c.3-2.6 1.6-4 4-4 1.8 0 3 1 3.4 3"/>',
  camera: '<path d="M3 7h11v10H3zM14 10l6-3v10l-6-3z"/>',
  timeline: '<path d="M3 6h18M3 12h18M3 18h18"/><rect x="6" y="4" width="5" height="4" rx="1"/><rect x="12" y="10" width="7" height="4" rx="1"/><rect x="4" y="16" width="8" height="4" rx="1"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  sliders: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5M4 15v5h16v-5"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5M4 19h16"/>',
  activity: '<path d="M2 12h4l3-8 6 16 3-8h4"/>',
  'chevron-down': '<path d="M6 9l6 6 6-6"/>',
  'chevron-right': '<path d="M9 6l6 6-6 6"/>',
  x: '<path d="M5 5l14 14M19 5L5 19"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  bell: '<path d="M6 16h12l-1.5-2V10a4.5 4.5 0 0 0-9 0v4zM10 19h4"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1.9-1.1 1.6M12 17h.01"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M10 6H5v13h13v-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  alert: '<path d="M12 3l9 17H3zM12 9v5M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  volume: '<path d="M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  save: '<path d="M5 4h12l3 3v13H4V5z"/><path d="M8 4v5h8V4M8 20v-6h8v6"/>',
  undo: '<path d="M8 7L4 11l4 4"/><path d="M4 11h10a5 5 0 0 1 0 10h-2"/>',
  redo: '<path d="M16 7l4 4-4 4"/><path d="M20 11H10a5 5 0 0 0 0 10h2"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
  film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M17 9h4M3 15h4M17 15h4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>',
  refresh: '<path d="M20 6v5h-5M4 18v-5h5"/><path d="M6.2 8.2A7 7 0 0 1 18 7l2 4M18 15.8A7 7 0 0 1 6 17l-2-4"/>',
  'arrow-right': '<path d="M4 12h16M14 6l6 6-6 6"/>',
  'arrow-left': '<path d="M20 12H4M10 6l-6 6 6 6"/>',
  folder: '<path d="M3 6h7l2 2h9v11H3z"/>',
  star: '<path d="M12 3l2.7 5.7 6.3.8-4.6 4.4 1.1 6.2L12 17.1 6.5 20.1l1.1-6.2L3 9.5l6.3-.8z"/>',
  cast: '<path d="M4 18h.01M4 14a4 4 0 0 1 4 4M4 10a8 8 0 0 1 8 8M4 6a12 12 0 0 1 12 12"/><rect x="14" y="5" width="7" height="7" rx="1"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
};

export const ICON_NAMES = Object.freeze(Object.keys(PATH));

export function iconSvg(name, { size = 18, className = 'rz-icon', label = '' } = {}) {
  const body = PATH[name] || PATH.info;
  const aria = label ? ` role="img" aria-label="${String(label).replace(/"/g, '&quot;')}"` : ' aria-hidden="true" focusable="false"';
  return `<svg class="${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"${aria}>${body}</svg>`;
}

export function icon(name, options) {
  return iconSvg(name, options);
}

export default { ICON_NAMES, icon, iconSvg };
