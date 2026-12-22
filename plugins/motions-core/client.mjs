export default function registerPlugin(api) {
  for (const id of ["idle", "walk", "wave", "speaking", "typing", "apose", "hop", "bounce", "squash", "shake"]) {
    api.registerMotion({ id, kind: "actor", evaluate() { return null; } });
  }
}
