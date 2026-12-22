import {pathToFileURL} from 'node:url';

// Resolve PLAYWRIGHT_MODULE as a package name, file URL, or platform path.
export function playwrightUrl(value=process.env.PLAYWRIGHT_MODULE){
  const spec=value||'playwright-core';
  if(spec.startsWith('file:')||!/(^[A-Za-z]:[\\/]|^[\\/])/.test(spec))return spec;
  return pathToFileURL(spec).href;
}
export async function loadPlaywright(value=process.env.PLAYWRIGHT_MODULE){
  return import(playwrightUrl(value));
}
