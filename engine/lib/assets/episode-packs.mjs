// Explicit manifest: no filesystem walks or dynamic execution in browser builds.
import nightMail from './packs/night-mail.mjs';
import lastFry from './packs/last-fry.mjs';
import moonJob from './packs/the-moon-job.mjs';
export default [...nightMail,...lastFry,...moonJob];
